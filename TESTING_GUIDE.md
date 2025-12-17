# Testing Guide - How to Authenticate and Test Endpoints

## Current Status

You're seeing a `401 Unauthorized` error when testing `/auth/me` - this is **expected**! The endpoint requires a valid JWT token.

## Step 1: Get a JWT Token from Supabase

You have several options to get a JWT token:

### Option A: Using Supabase Dashboard (Easiest)

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Users**
3. If you don't have a user, click **Add User** → **Create new user**
   - Enter email and password
   - Click **Create user**
4. Click on the user you want to test with
5. In the user details, you'll see **Access Token (JWT)** - copy this token

### Option B: Using Supabase JavaScript Client (Recommended for Testing)

Create a simple test script:

```javascript
// test-auth.js
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function getToken() {
  // Sign in (or sign up first)
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'test@example.com',
    password: 'your-password',
  });

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log('Access Token:', data.session.access_token);
  console.log('\nUse this token in the Authorization header:');
  console.log('Bearer ' + data.session.access_token);
}

getToken();
```

Run it:

```bash
node test-auth.js
```

### Option C: Using curl with Supabase Auth API

```bash
curl -X POST 'https://YOUR_PROJECT.supabase.co/auth/v1/token?grant_type=password' \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "your-password"
  }'
```

The response will contain an `access_token` field.

## Step 2: Use Token in Swagger UI

1. **Click the padlock icon** 🔒 in the top right of Swagger UI
2. You'll see an **Authorize** dialog
3. In the **Value** field, enter: `Bearer YOUR_JWT_TOKEN_HERE`
   - Example: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
4. Click **Authorize**
5. Click **Close**
6. Now try the `/auth/me` endpoint again - it should work!

## Step 3: Test the Endpoint

After authorizing:

1. Click on `GET /auth/me`
2. Click **Execute**
3. You should now see:
   - **Code:** `200`
   - **Response body:** Your user profile JSON

## Step 4: Create a Test User (If Needed)

If you don't have a test user yet, you can create one via Supabase Dashboard or use this script:

```javascript
// create-test-user.js
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function createUser() {
  const { data, error } = await supabase.auth.signUp({
    email: 'test@example.com',
    password: 'TestPassword123!',
    options: {
      data: {
        full_name: 'Test User',
      },
    },
  });

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log('User created:', data.user.email);
  console.log('Access Token:', data.session?.access_token);
}

createUser();
```

## Quick Test Script

Here's a complete script to test the `/auth/me` endpoint:

```javascript
// test-api.js
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const apiUrl = 'http://localhost:3000';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testAuth() {
  try {
    // 1. Sign in
    console.log('Signing in...');
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: 'test@example.com', // Change this
        password: 'TestPassword123!', // Change this
      });

    if (authError) {
      console.error('Auth error:', authError.message);
      return;
    }

    const token = authData.session.access_token;
    console.log('✅ Got JWT token');

    // 2. Test /auth/me endpoint
    console.log('\nTesting /auth/me endpoint...');
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (response.ok) {
      console.log('✅ Success!');
      console.log('Profile:', JSON.stringify(result, null, 2));
    } else {
      console.error('❌ Error:', result);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAuth();
```

Run it:

```bash
node test-api.js
```

## Testing Other Endpoints

Once you have a token:

1. **Authorize in Swagger** (padlock icon) with your token
2. All protected endpoints will now use this token automatically
3. Test endpoints like:
   - `POST /products/resolve` - Resolve a product URL
   - `POST /orders` - Create an order
   - `GET /orders` - List your orders

## Troubleshooting

### "Invalid or expired token"

- Token may have expired (Supabase tokens expire after 1 hour by default)
- Get a new token and re-authorize in Swagger

### "Missing or invalid authorization header"

- Make sure you clicked "Authorize" in Swagger UI
- Check that the token format is: `Bearer <token>` (with space after Bearer)

### "User not found" or Profile creation issues

- The system auto-creates profiles on first login
- Check that your Supabase user exists in Authentication → Users
- Verify the `profiles` table was created (run schema.sql if not)

## Next Steps

After successfully testing `/auth/me`:

1. ✅ Test product resolution: `POST /products/resolve`
2. ✅ Create an address (you'll need this for orders)
3. ✅ Create an order: `POST /orders`
4. ✅ Create a payment: `POST /orders/:id/payments`
5. ✅ Confirm order: `POST /orders/:id/confirm`

Happy testing! 🚀
