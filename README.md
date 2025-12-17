# PerfectGift Order Generator Service

Production-grade NestJS REST API for PerfectGift order management system.

## Tech Stack

- **Framework**: NestJS (TypeScript)
- **Database**: Supabase Postgres
- **Authentication**: Supabase Auth JWT
- **API Documentation**: Swagger/OpenAPI
- **Validation**: class-validator/class-transformer
- **Logging**: Winston with structured logging

## Features

- ✅ Supabase JWT authentication with profile management
- ✅ Modular architecture (domain-driven design)
- ✅ Strict state machine validation for orders and returns
- ✅ Return eligibility computation based on delivery date
- ✅ Cancellation rules with ops task creation
- ✅ Append-only audit events
- ✅ Correlation ID middleware for request tracking
- ✅ Structured logging
- ✅ Swagger/OpenAPI documentation for all endpoints
- ✅ Unit tests for critical business logic

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account with Postgres database
- Supabase project with Auth enabled

## Setup

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Get your Supabase credentials:
   - Go to your Supabase project: https://app.supabase.com/project/YOUR_PROJECT_ID
   - Navigate to **Settings** → **API** to get:
     - `SUPABASE_URL` (Project URL)
     - `SUPABASE_ANON_KEY` (anon/public key)
     - `SUPABASE_SERVICE_KEY` (service_role key - keep secret!)
   - Navigate to **Settings** → **Auth** → **JWT Settings** to get:
     - `SUPABASE_JWT_SECRET`

3. Update `.env` with your actual credentials

4. Generate a secure OPS_API_KEY:
   ```bash
   openssl rand -hex 32
   ```
   Add the output to `OPS_API_KEY` in your `.env` file.

### 3. Database Setup

**Quick Setup (Recommended):**

1. Open `src/database/schema.sql` in this project
2. Copy **all contents** of the file
3. Go to your Supabase project dashboard
4. Navigate to **SQL Editor** (left sidebar)
5. Click **New Query**
6. Paste the SQL schema
7. Click **Run** (or press `Cmd/Ctrl + Enter`)
8. Wait for success message

**Alternative: Using Setup Script:**

```bash
./scripts/setup-supabase.sh
```

**For detailed instructions, see [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)**

### 4. Seed Data

Run the seed script to populate merchant sources:

```bash
npm run db:seed
```

This will insert: Amazon, Flipkart, Myntra, and Nykaa into the `merchant_sources` table.

### 5. Start Development Server

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`
Swagger documentation: `http://localhost:3000/api`

## API Endpoints

### Authentication

All endpoints (except ops and portal endpoints) require Bearer token authentication.

**Get Supabase JWT token:**
- Use Supabase Auth SDK or Supabase Dashboard to authenticate users
- Include token in `Authorization: Bearer <token>` header

### Endpoints Overview

#### Auth
- `GET /auth/me` - Get current user profile

#### Products
- `POST /products/resolve` - Resolve product URL and create/get snapshot
- `GET /products/snapshots/:id` - Get product snapshot by ID

#### Orders
- `POST /orders` - Create a new gift order
- `GET /orders` - Get all orders for current user
- `GET /orders/:id` - Get order by ID
- `POST /orders/:id/payments` - Create payment record
- `POST /orders/:id/confirm` - Confirm order and create ops task
- `POST /orders/:id/cancel` - Cancel order (applies cancellation rules)
- `POST /orders/:id/status` - Update order status (ops-only, requires X-OPS-KEY)

#### Ops (requires X-OPS-KEY header)
- `GET /ops/tasks?status=open` - Get ops tasks
- `POST /ops/tasks/:id/claim` - Claim an ops task
- `POST /ops/tasks/:id/complete` - Complete an ops task
- `POST /ops/merchant-orders` - Create merchant order record

#### Recipient Portal
- `POST /recipient-invites` - Create recipient invite (sets order to return_portal_ready)
- `POST /portal/auth` - Authenticate with magic token
- `GET /portal/orders/:orderCode` - Get limited order view by order code

#### Returns
- `POST /portal/orders/:orderCode/returns` - Create return request
- `GET /returns/:id` - Get return request by ID (ops-only)
- `POST /returns/:id/status` - Update return status (ops-only)

#### Notifications (dev/internal)
- `POST /notifications/test` - Send test notification

## State Machines

### Gift Order Status Transitions

```
draft → quoted → payment_pending → paid → queued_for_ops → placed → shipped_to_a → delivered_to_a → return_portal_ready → closed

Cancellation:
- draft|quoted|payment_pending|paid|queued_for_ops → canceled (immediate)
- placed|shipped_to_a → cancel_requested (ops required)
- cancel_requested → canceled (ops completes) OR → placed|shipped_to_a (if cancel failed)
- delivered_to_a cannot be canceled (use return flow)
```

### Return Request Status Transitions

```
initiated → pickup_scheduled → picked_up → refunded_to_pg → payout_sent → completed
                                                          → replacement_ordered → completed

Also: initiated → rejected
```

## Business Rules

### Return Eligibility

- Return eligibility is computed when order status changes to `delivered_to_a`
- `return_eligible_until = delivered_to_a_at + product_snapshot.return_window_days`
- Portal can create return request only if `now <= return_eligible_until`
- If expired, only "keep" choice is allowed (no return request created)

### Cancellation Rules

1. **Immediate cancellation** (draft, quoted, payment_pending, paid, queued_for_ops):
   - Order is canceled immediately
   - Status set to `canceled`
   - Payment refund can be stubbed (MVP)

2. **Ops-required cancellation** (placed, shipped_to_a):
   - Status set to `cancel_requested`
   - Ops task `cancel_order` is created
   - Order is not automatically canceled

3. **Cannot cancel** (delivered_to_a):
   - Cancellation is rejected
   - Use return flow instead

## Testing

Run unit tests:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:cov
```

## Project Structure

```
src/
├── auth/                    # Authentication module
├── audit/                    # Audit logging module
├── common/                   # Shared utilities
│   ├── dto/                 # Common DTOs
│   ├── filters/              # Exception filters
│   ├── interceptors/         # Response interceptors
│   ├── logger/               # Logger service
│   ├── middleware/           # Request middleware
│   └── services/             # Shared services (state machine)
├── database/                 # Database setup and migrations
│   ├── schema.sql            # Database schema
│   └── seeds/                # Seed scripts
├── modules/                  # Domain modules
│   ├── orders/               # Gift orders management
│   ├── products/             # Product resolution and snapshots
│   ├── ops/                  # Operations tasks and merchant orders
│   ├── payments/             # Payment records (stub)
│   ├── recipient-portal/     # Recipient portal with magic links
│   ├── returns/              # Return requests management
│   └── notifications/        # Notification logging (stub)
└── main.ts                   # Application entry point
```

## Database Schema

Key tables:
- `profiles` - User profiles linked to Supabase Auth
- `gift_orders` - Gift orders with status tracking
- `product_snapshots` - Product information snapshots
- `return_requests` - Return request tracking
- `ops_tasks` - Operations task queue
- `audit_events` - Append-only audit log

See `src/database/schema.sql` for complete schema.

## Security

- **Authentication**: Supabase JWT tokens verified on every request
- **Authorization**: Users can only access their own orders
- **Ops Endpoints**: Protected with `X-OPS-KEY` header
- **Portal Endpoints**: Magic token authentication (no Supabase user required)
- **Input Validation**: All DTOs validated with class-validator
- **SQL Injection**: Protected via Supabase client (parameterized queries)

## Error Handling

All errors follow consistent format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional details
  }
}
```

Success responses:

```json
{
  "data": {},
  "meta": {} // Optional metadata
}
```

## Development

### Code Style

- ESLint + Prettier configured
- Run `npm run lint` to check code style
- Run `npm run format` to auto-format code

### Building

```bash
npm run build
```

### Production

```bash
npm run start:prod
```

## License

UNLICENSED

