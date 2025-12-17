# PerfectGift Backend Architecture & Flow

## Overview

This is a production-grade NestJS REST API for managing gift orders with Supabase authentication, state machines, and ops workflows.

## High-Level Flow

```
User Authentication → Product Resolution → Order Creation → Payment →
Order Confirmation → Ops Tasks → Delivery → Return Portal → Returns
```

---

## 1. Authentication Flow

### Entry Point: Supabase Auth

**Step 1: User Authenticates**

- User signs up/logs in via Supabase Auth (frontend or Supabase SDK)
- Supabase returns a JWT token

**Step 2: API Request with JWT**

```
Client → API Request with Header: Authorization: Bearer <JWT_TOKEN>
```

**Step 3: JWT Verification (SupabaseJwtGuard)**

- `SupabaseJwtGuard` intercepts request
- Verifies JWT token with Supabase
- Extracts user ID and email from token
- Looks up or creates `profiles` record
- Attaches profile to request as `request.user`

**Step 4: Access Protected Endpoints**

- All endpoints (except ops/portal) require valid JWT
- User can only access their own resources

**Endpoints:**

- `GET /auth/me` - Get current user profile

---

## 2. Product Resolution Flow

**Purpose:** Normalize product URLs and create product snapshots

**Flow:**

```
POST /products/resolve
Body: { url, merchantHint?, eventDate?, desiredDeliveryStart?, desiredDeliveryEnd? }
```

1. **URL Normalization**
   - Normalize URL (remove query params, fragments)
   - Detect merchant source (Amazon, Flipkart, Myntra, Nykaa)

2. **Product URL Storage**
   - Check if normalized URL exists in `product_urls`
   - If not, create new `product_url` record

3. **Product Snapshot**
   - Check for existing snapshot for this product URL
   - If not, create stub snapshot (in production, fetch from merchant API)
   - Store: title, description, price, return_window_days, etc.

4. **Quote & Feasibility**
   - Calculate quote amount
   - Check delivery feasibility
   - Return product snapshot + quote + feasibility flags

**Endpoints:**

- `POST /products/resolve` - Resolve product URL
- `GET /products/snapshots/:id` - Get snapshot by ID

---

## 3. Order Creation Flow

**Purpose:** Create a gift order with product and delivery details

**Flow:**

```
POST /orders
Body: { product_snapshot_id, shipping_address_id, event_date, desired_delivery_start, desired_delivery_end }
```

1. **Validation**
   - Verify shipping address belongs to user
   - Verify product snapshot exists
   - Validate dates

2. **Order Creation**
   - Generate unique order code: `PG-YYYYMMDD-XXXX`
   - Create `gift_order` record with status: `draft`
   - Set quote amount from product snapshot

3. **Audit Logging**
   - Log `order_created` event to `audit_events`

**Order Status:** `draft`

**Endpoints:**

- `POST /orders` - Create order
- `GET /orders` - List user's orders
- `GET /orders/:id` - Get order by ID

---

## 4. Payment Flow

**Purpose:** Record payment and update order status

**Flow:**

```
POST /orders/:id/payments
Body: { amount_cents, currency, payment_method, markAsCaptured?, external_payment_id? }
```

1. **Payment Record**
   - Verify order belongs to user
   - Create `payment` record
   - If `markAsCaptured=true`, set payment status to `captured`

2. **Order Status Update**
   - If payment captured, update order status: `draft` → `paid`
   - Log `payment_captured` audit event

**Order Status:** `paid` (if captured)

**Endpoints:**

- `POST /orders/:id/payments` - Create payment record

---

## 5. Order Confirmation Flow

**Purpose:** Confirm order and create ops task for merchant placement

**Flow:**

```
POST /orders/:id/confirm
```

1. **Status Validation**
   - Verify order is in `paid` status
   - State machine validates transition: `paid` → `queued_for_ops`

2. **Order Update**
   - Update order status to `queued_for_ops`

3. **Ops Task Creation**
   - Create `ops_task` with type: `place_order`
   - Status: `open`
   - Links to `gift_order`

4. **Audit Logging**
   - Log `order_confirmed` event

**Order Status:** `queued_for_ops`

**Endpoints:**

- `POST /orders/:id/confirm` - Confirm order

---

## 6. Ops Workflow Flow

**Purpose:** Operations team manages order fulfillment

**Flow:**

```
Ops Team → GET /ops/tasks?status=open
         → POST /ops/tasks/:id/claim
         → POST /ops/tasks/:id/complete
         → POST /orders/:id/status (update order status)
         → POST /ops/merchant-orders (record merchant order)
```

### Task Lifecycle:

1. **Task Created** (status: `open`)
   - Created automatically when order confirmed or canceled

2. **Task Claimed** (status: `claimed`)
   - Ops team member claims task
   - Records `assigned_to` and `claimed_at`

3. **Task Completed** (status: `completed` or `failed`)
   - Ops marks task complete
   - Records `completed_at`

4. **Order Status Updates** (Ops-only endpoint)

   ```
   POST /orders/:id/status
   Body: { status: 'placed' | 'shipped_to_a' | 'delivered_to_a', delivered_to_a_at? }
   ```

5. **Special: Delivery Status Update**
   - When status changes to `delivered_to_a`:
     - Set `delivered_to_a_at` timestamp
     - **Compute `return_eligible_until`**:
       ```
       return_eligible_until = delivered_to_a_at + product_snapshot.return_window_days
       ```
     - Log audit event with computed timestamp

6. **Merchant Order Recording**
   ```
   POST /ops/merchant-orders
   Body: { giftOrderId, merchantOrderId, trackingId?, trackingUrl? }
   ```

**Order Status Progression:**

```
queued_for_ops → placed → shipped_to_a → delivered_to_a → return_portal_ready
```

**Endpoints (Protected with X-OPS-KEY):**

- `GET /ops/tasks` - List ops tasks
- `POST /ops/tasks/:id/claim` - Claim task
- `POST /ops/tasks/:id/complete` - Complete task
- `POST /orders/:id/status` - Update order status (ops-only)
- `POST /ops/merchant-orders` - Record merchant order

---

## 7. Cancellation Flow

**Purpose:** Cancel orders based on business rules

**Flow:**

```
POST /orders/:id/cancel
```

### Cancellation Rules:

1. **Immediate Cancellation** (draft, quoted, payment_pending, paid, queued_for_ops)
   - Order status → `canceled`
   - Payment refund (stubbed in MVP)
   - Log `order_canceled` event

2. **Ops-Required Cancellation** (placed, shipped_to_a)
   - Order status → `cancel_requested`
   - Create `ops_task` with type: `cancel_order`
   - Ops team processes cancellation
   - Ops can mark as `canceled` or revert to `placed`/`shipped_to_a`

3. **Cannot Cancel** (delivered_to_a)
   - Returns error: "Cannot cancel delivered order. Use return flow."

**Endpoints:**

- `POST /orders/:id/cancel` - Cancel order

---

## 8. Recipient Portal Flow

**Purpose:** Allow recipient (B) to view order and initiate returns

### Step 1: Create Invite

**Flow:**

```
POST /recipient-invites
Body: { gift_order_id, recipient_email, recipient_name? }
```

1. **Invite Creation**
   - Verify order belongs to user (A)
   - Generate magic token (UUID)
   - Hash token with bcrypt → `magic_token_hash`
   - Create `recipient_invite` record
   - Set expiration (7 days)

2. **Order Status Update**
   - Update order status: `delivered_to_a` → `return_portal_ready`

3. **Notification**
   - Log notification (stub - would send email in production)
   - Return magic token (only time it's exposed)

### Step 2: Portal Authentication

**Flow:**

```
POST /portal/auth
Body: { magic_token }
```

1. **Token Verification**
   - Hash provided token
   - Find matching invite (check all unexpired invites)
   - Verify token matches hash
   - Mark invite as used (`used_at`)

2. **Session Creation**
   - Return session token (stub - would be JWT in production)

### Step 3: View Order

**Flow:**

```
GET /portal/orders/:orderCode
```

- Returns limited order view (no sensitive data)
- Shows: order_code, event_date, delivery dates, status, return_eligible_until

**Endpoints:**

- `POST /recipient-invites` - Create invite (requires auth)
- `POST /portal/auth` - Authenticate with magic token (public)
- `GET /portal/orders/:orderCode` - View order (public, limited data)

---

## 9. Return Request Flow

**Purpose:** Handle product returns and replacements

### Step 1: Create Return Request

**Flow:**

```
POST /portal/orders/:orderCode/returns
Body: { choice: 'return' | 'replace' | 'keep', reason? }
```

1. **Eligibility Check**
   - Verify order exists
   - Check `return_eligible_until` exists (order must be delivered)
   - Check if current time <= `return_eligible_until`
   - If expired and choice is not 'keep', reject

2. **Keep Choice**
   - If choice is 'keep', return success message (no return request created)

3. **Return Request Creation**
   - Create `return_request` with status: `initiated`
   - Store choice and reason

4. **Ops Task Creation**
   - Create `ops_task` with type: `schedule_pickup`
   - Links to `gift_order` and `return_request`

### Step 2: Ops Processes Return

**Flow:**

```
POST /returns/:id/status
Body: { status: 'pickup_scheduled' | 'picked_up' | 'refunded_to_pg' | ... }
```

1. **Status Updates** (Enforced by State Machine)

   ```
   initiated → pickup_scheduled → picked_up → refunded_to_pg →
   payout_sent → completed
   OR
   refunded_to_pg → replacement_ordered → completed
   ```

2. **Rejection**
   - Can transition: `initiated` → `rejected`

**Endpoints:**

- `POST /portal/orders/:orderCode/returns` - Create return (public)
- `GET /returns/:id` - Get return details (ops-only)
- `POST /returns/:id/status` - Update return status (ops-only)

---

## State Machine Transitions

### Gift Order Status Machine

```
draft → quoted → payment_pending → paid → queued_for_ops →
placed → shipped_to_a → delivered_to_a → return_portal_ready → closed

Cancellation:
- draft|quoted|payment_pending|paid|queued_for_ops → canceled (immediate)
- placed|shipped_to_a → cancel_requested (ops required)
- cancel_requested → canceled OR → placed|shipped_to_a (if cancel failed)
- delivered_to_a → CANNOT CANCEL (use return flow)
```

### Return Request Status Machine

```
initiated → pickup_scheduled → picked_up → refunded_to_pg →
  → payout_sent → completed
  OR
  → replacement_ordered → completed

Also: initiated → rejected
```

---

## Key Business Rules

### 1. Return Eligibility Computation

- **Trigger:** When order status changes to `delivered_to_a`
- **Formula:** `return_eligible_until = delivered_to_a_at + product_snapshot.return_window_days`
- **Enforcement:** Portal can only create return if `now <= return_eligible_until`
- **Exception:** "keep" choice always allowed

### 2. Access Control

- **Users:** Can only access their own orders (enforced by checking `profile_id`)
- **Ops:** Protected by `X-OPS-KEY` header
- **Portal:** Public endpoints with magic token authentication

### 3. Audit Trail

- **Append-only:** All state changes logged to `audit_events`
- **Never update/delete:** Audit events are immutable
- **Before/After:** Captures state before and after changes

### 4. Order Code Generation

- **Format:** `PG-YYYYMMDD-XXXX`
- **Uniqueness:** Checked before creation
- **Usage:** Used in portal endpoints for recipient access

---

## Database Tables Overview

1. **profiles** - User profiles (linked to Supabase Auth)
2. **merchant_sources** - Amazon, Flipkart, Myntra, Nykaa
3. **product_urls** - Normalized product URLs
4. **product_snapshots** - Product information snapshots
5. **addresses** - User shipping addresses
6. **gift_orders** - Main order records with status tracking
7. **payments** - Payment records
8. **recipient_invites** - Magic link invites for portal
9. **return_requests** - Return request tracking
10. **ops_tasks** - Operations task queue
11. **merchant_orders** - Merchant order tracking
12. **notification_logs** - Notification records (stub)
13. **audit_events** - Append-only audit log

---

## API Response Format

### Success Response

```json
{
  "data": { ... },
  "meta": { ... } // optional
}
```

### Error Response

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": { ... } // optional
  }
}
```

---

## Security

1. **Authentication:** Supabase JWT tokens verified on every request
2. **Authorization:** Users can only access their own resources
3. **Ops Protection:** `X-OPS-KEY` header required for ops endpoints
4. **Portal Security:** Magic tokens with expiration and one-time use
5. **Input Validation:** All DTOs validated with class-validator
6. **SQL Injection:** Protected via Supabase client (parameterized queries)

---

## Typical User Journey

1. **User A** authenticates → Gets JWT token
2. **User A** resolves product URL → Gets product snapshot + quote
3. **User A** creates order → Order in `draft` status
4. **User A** creates payment → Order moves to `paid` status
5. **User A** confirms order → Order moves to `queued_for_ops`, ops task created
6. **Ops Team** claims task → Places order with merchant
7. **Ops Team** updates status → `placed` → `shipped_to_a` → `delivered_to_a`
8. **System** computes `return_eligible_until` automatically
9. **User A** creates recipient invite → Magic token sent to recipient B
10. **Recipient B** authenticates with magic token → Views order
11. **Recipient B** creates return request → Ops task created
12. **Ops Team** processes return → Updates return status through workflow

---

This architecture ensures:

- ✅ Strict state transitions (no invalid status changes)
- ✅ Complete audit trail (all changes logged)
- ✅ Return eligibility automatically computed
- ✅ Proper access control (users see only their data)
- ✅ Ops workflow integration (task queue system)
