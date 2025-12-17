# Supabase Database Setup Guide

This guide will help you set up the PerfectGift database schema in your Supabase project.

## Prerequisites

- A Supabase project created at [supabase.com](https://supabase.com)
- Access to your Supabase project dashboard

## Step 1: Get Your Supabase Credentials

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Copy the following values:
   - **Project URL** → `SUPABASE_URL`
   - **anon/public key** → `SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_KEY` (keep this secret!)
4. Navigate to **Settings** → **Auth** → **JWT Settings**
5. Copy the **JWT Secret** → `SUPABASE_JWT_SECRET`

## Step 2: Update Environment Variables

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your actual Supabase credentials:

   ```env
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_KEY=your-actual-service-role-key
   SUPABASE_ANON_KEY=your-actual-anon-key
   SUPABASE_JWT_SECRET=your-actual-jwt-secret
   ```

3. Generate a secure OPS_API_KEY:
   ```bash
   openssl rand -hex 32
   ```
   Add the output to `OPS_API_KEY` in your `.env` file.

## Step 3: Create Database Tables

You have **three options** to create the tables:

### Option A: Using Supabase SQL Editor (Recommended for Quick Setup)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** (left sidebar)
3. Click **New Query**
4. Open the file `src/database/schema.sql` from this project
5. Copy the **entire contents** of `schema.sql`
6. Paste it into the SQL Editor
7. Click **Run** (or press `Cmd/Ctrl + Enter`)
8. Wait for the query to complete - you should see "Success. No rows returned"

### Option B: Using Supabase CLI (Recommended for Production)

1. Install Supabase CLI:

   ```bash
   npm install -g supabase
   ```

2. Login to Supabase:

   ```bash
   supabase login
   ```

3. Link your project:

   ```bash
   supabase link --project-ref your-project-ref
   ```

   (Find your project ref in the project URL or settings)

4. Create a migration:

   ```bash
   supabase migration new initial_schema
   ```

5. Copy the contents of `src/database/schema.sql` into the newly created migration file:

   ```bash
   cat src/database/schema.sql > supabase/migrations/[timestamp]_initial_schema.sql
   ```

6. Apply the migration:
   ```bash
   supabase db push
   ```

### Option C: Using psql (Advanced)

1. Get your database connection string from Supabase:
   - Go to **Settings** → **Database**
   - Copy the **Connection string** (use the "URI" format)

2. Run the schema file:
   ```bash
   psql "your-connection-string" -f src/database/schema.sql
   ```

## Step 4: Verify Tables Were Created

1. Go to **Table Editor** in your Supabase dashboard
2. You should see the following tables:
   - `profiles`
   - `merchant_sources`
   - `product_urls`
   - `product_snapshots`
   - `addresses`
   - `gift_orders`
   - `payments`
   - `recipient_invites`
   - `return_requests`
   - `ops_tasks`
   - `merchant_orders`
   - `notification_logs`
   - `audit_events`

## Step 5: Seed Initial Data

Run the seed script to populate merchant sources:

```bash
npm install
npm run db:seed
```

This will insert:

- Amazon
- Flipkart
- Myntra
- Nykaa

## Step 6: Verify Setup

1. Check that merchant sources were seeded:
   - Go to **Table Editor** → `merchant_sources`
   - You should see 4 rows

2. Test the API:

   ```bash
   npm run start:dev
   ```

3. Visit Swagger docs:
   - Open `http://localhost:3000/api`
   - You should see all API endpoints documented

## Troubleshooting

### Error: "relation does not exist"

- Make sure you ran the entire `schema.sql` file
- Check that all tables were created in the Table Editor

### Error: "permission denied"

- Make sure you're using the `service_role` key (not `anon` key) for `SUPABASE_SERVICE_KEY`
- The service_role key has admin privileges

### Error: "JWT secret mismatch"

- Double-check your `SUPABASE_JWT_SECRET` matches the one in Supabase Auth settings
- Make sure there are no extra spaces or quotes in your `.env` file

### Tables not showing in Table Editor

- Refresh the Supabase dashboard
- Check the SQL Editor for any error messages
- Verify you're looking at the correct project

## Security Notes

⚠️ **Important Security Reminders:**

1. **Never commit `.env` file** - it's already in `.gitignore`
2. **Never expose `SUPABASE_SERVICE_KEY`** - it has admin access to your database
3. **Use `SUPABASE_ANON_KEY`** for client-side code (if you build a frontend)
4. **Keep `OPS_API_KEY` secret** - it protects your ops endpoints
5. **Rotate keys** if they're ever exposed

## Next Steps

After setup is complete:

1. Create your first user via Supabase Auth
2. Test creating an order via the API
3. Set up Row Level Security (RLS) policies if needed (optional for MVP)

For RLS policies, you can add them later based on your security requirements.
