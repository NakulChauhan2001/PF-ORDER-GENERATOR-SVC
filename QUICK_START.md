# Quick Start Guide

Get your PerfectGift API running in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Supabase

### Get Your Credentials

1. Go to https://app.supabase.com/project/YOUR_PROJECT_ID/settings/api
2. Copy these values:
   - **Project URL** → `SUPABASE_URL`
   - **anon/public key** → `SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_KEY`
3. Go to **Settings** → **Auth** → **JWT Settings**
4. Copy **JWT Secret** → `SUPABASE_JWT_SECRET`

### Create Environment File

```bash
cp .env.example .env
```

Edit `.env` and replace the placeholder values with your actual Supabase credentials.

### Create Database Tables

**Option 1: Using Supabase Dashboard (Easiest)**

1. Open `src/database/schema.sql`
2. Copy all contents (Cmd/Ctrl + A, then Cmd/Ctrl + C)
3. Go to your Supabase project dashboard
4. Click **SQL Editor** in the left sidebar
5. Click **New Query**
6. Paste the SQL (Cmd/Ctrl + V)
7. Click **Run** button (or press Cmd/Ctrl + Enter)
8. ✅ Done! You should see "Success. No rows returned"

**Option 2: Using Setup Script**

```bash
./scripts/setup-supabase.sh
# Select option 1 to view the schema
```

### Seed Initial Data

```bash
npm run db:seed
```

This adds Amazon, Flipkart, Myntra, and Nykaa to your database.

## Step 3: Start the Server

```bash
npm run start:dev
```

The API will start on `http://localhost:3000`

## Step 4: Verify Setup

1. **Check Swagger Docs**: http://localhost:3000/api
2. **Test an endpoint** (requires authentication):
   ```bash
   # Get a JWT token from Supabase Auth first, then:
   curl -H "Authorization: Bearer YOUR_JWT_TOKEN" http://localhost:3000/auth/me
   ```

## Troubleshooting

### "relation does not exist" error
→ Make sure you ran the entire `schema.sql` file in Supabase SQL Editor

### "Invalid or expired token" error
→ Make sure your `SUPABASE_JWT_SECRET` matches the one in Supabase Auth settings

### "permission denied" error
→ Make sure you're using the `service_role` key (not `anon` key) for `SUPABASE_SERVICE_KEY`

## Next Steps

- Read the full [README.md](./README.md) for detailed API documentation
- Check [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for advanced setup options
- Explore the Swagger docs at http://localhost:3000/api

## Getting a JWT Token for Testing

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Users**
3. Create a test user or use an existing one
4. Use Supabase Auth SDK or Dashboard to get a JWT token
5. Use the token in the `Authorization: Bearer <token>` header

Alternatively, you can use the Supabase JavaScript client:

```javascript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const { data, error } = await supabase.auth.signInWithPassword({
  email: 'test@example.com',
  password: 'your-password'
})

// Use data.session.access_token as your JWT token
```

