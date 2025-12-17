# Setup Checklist

Use this checklist to ensure everything is set up correctly.

## ✅ Prerequisites

- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Supabase account created
- [ ] Supabase project created

## ✅ Environment Setup

- [ ] Copied `.env.example` to `.env`
- [ ] Updated `SUPABASE_URL` in `.env`
- [ ] Updated `SUPABASE_SERVICE_KEY` in `.env` (from Settings → API → service_role key)
- [ ] Updated `SUPABASE_ANON_KEY` in `.env` (from Settings → API → anon/public key)
- [ ] Updated `SUPABASE_JWT_SECRET` in `.env` (from Settings → Auth → JWT Settings)
- [ ] Generated and set `OPS_API_KEY` in `.env` (run: `openssl rand -hex 32`)

## ✅ Database Setup

- [ ] Opened `src/database/schema.sql`
- [ ] Copied entire contents of schema.sql
- [ ] Opened Supabase SQL Editor (in dashboard)
- [ ] Pasted schema.sql into SQL Editor
- [ ] Clicked "Run" and saw success message
- [ ] Verified tables exist in Table Editor:
  - [ ] profiles
  - [ ] merchant_sources
  - [ ] product_urls
  - [ ] product_snapshots
  - [ ] addresses
  - [ ] gift_orders
  - [ ] payments
  - [ ] recipient_invites
  - [ ] return_requests
  - [ ] ops_tasks
  - [ ] merchant_orders
  - [ ] notification_logs
  - [ ] audit_events

## ✅ Seed Data

- [ ] Ran `npm install`
- [ ] Ran `npm run db:seed`
- [ ] Verified merchant_sources table has 4 rows (Amazon, Flipkart, Myntra, Nykaa)

## ✅ Application Setup

- [ ] Ran `npm install` (if not already done)
- [ ] Started dev server: `npm run start:dev`
- [ ] Server started on http://localhost:3000
- [ ] Swagger docs accessible at http://localhost:3000/api

## ✅ Testing

- [ ] Created a test user in Supabase Auth
- [ ] Got JWT token for the test user
- [ ] Tested `/auth/me` endpoint with JWT token
- [ ] Received successful response with user profile

## 🎉 You're All Set!

If all checkboxes are checked, your PerfectGift API is ready to use!

## Common Issues

### Can't find Supabase credentials?
→ Go to: https://app.supabase.com/project/YOUR_PROJECT_ID/settings/api

### Tables not created?
→ Make sure you copied the ENTIRE schema.sql file (all 300+ lines)
→ Check SQL Editor for error messages
→ Verify you're in the correct Supabase project

### Seed script fails?
→ Make sure tables are created first
→ Check that SUPABASE_SERVICE_KEY is correct (not anon key)
→ Verify SUPABASE_URL is correct

### API returns 401 Unauthorized?
→ Check that JWT token is valid
→ Verify SUPABASE_JWT_SECRET matches Supabase Auth settings
→ Make sure token is in format: `Authorization: Bearer <token>`

### Ops endpoints return 401?
→ Check that X-OPS-KEY header is set
→ Verify OPS_API_KEY in .env matches the header value

