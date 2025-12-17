#!/usr/bin/env node

/**
 * Test Authentication Script
 *
 * This script helps you get a JWT token and test the /auth/me endpoint
 *
 * Usage:
 *   node scripts/test-auth.js
 *
 * Make sure your .env file has SUPABASE_URL and SUPABASE_ANON_KEY set
 */

const { createClient } = require('@supabase/supabase-js');
const { config } = require('dotenv');
const { resolve } = require('path');

// Load .env file
config({ path: resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const apiUrl = process.env.PORT
  ? `http://localhost:${process.env.PORT}`
  : 'http://localhost:3000';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_ANON_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testAuth() {
  console.log('🔐 Testing Authentication\n');
  console.log('='.repeat(50));

  // Get credentials from command line or use defaults
  const email = process.argv[2] || 'test@example.com';
  const password = process.argv[3] || 'TestPassword123!';

  console.log(`Email: ${email}`);
  console.log(`API URL: ${apiUrl}\n`);

  try {
    // Step 1: Sign in (or sign up if user doesn't exist)
    console.log('1️⃣ Attempting to sign in...');
    let authData, authError;

    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError) {
      // Try to sign up if sign in fails
      console.log('   User not found, attempting to sign up...');
      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: 'Test User',
            },
          },
        });

      if (signUpError) {
        console.error(`❌ Sign up error: ${signUpError.message}`);
        process.exit(1);
      }

      authData = signUpData;
      console.log('   ✅ User created successfully');
    } else {
      authData = signInData;
      console.log('   ✅ Signed in successfully');
    }

    if (!authData.session) {
      console.error(
        '❌ No session created. Check your email for confirmation link if this is a new user.',
      );
      process.exit(1);
    }

    const token = authData.session.access_token;
    console.log(`\n2️⃣ JWT Token obtained:`);
    console.log(`   ${token.substring(0, 50)}...`);

    // Step 2: Test /auth/me endpoint
    console.log(`\n3️⃣ Testing /auth/me endpoint...`);
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (response.ok) {
      console.log('   ✅ Success!');
      console.log('\n📋 User Profile:');
      console.log(JSON.stringify(result, null, 2));

      console.log('\n' + '='.repeat(50));
      console.log('\n✅ Authentication test passed!');
      console.log('\n💡 To use this token in Swagger UI:');
      console.log('   1. Click the 🔒 padlock icon in Swagger UI');
      console.log('   2. Enter: Bearer ' + token);
      console.log('   3. Click Authorize');
      console.log('   4. Test endpoints!\n');
    } else {
      console.error('   ❌ Error:', result);
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.message.includes('fetch')) {
      console.error('\n💡 Make sure the API server is running:');
      console.error('   npm run start:dev');
    }
    process.exit(1);
  }
}

// Check if fetch is available (Node 18+)
if (typeof fetch === 'undefined') {
  console.error('❌ This script requires Node.js 18+ (for fetch API)');
  console.error('   Or install node-fetch: npm install node-fetch');
  process.exit(1);
}

testAuth();
