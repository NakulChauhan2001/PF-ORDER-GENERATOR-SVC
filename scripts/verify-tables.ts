import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env file
config({ path: resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const requiredTables = [
  'profiles',
  'merchant_sources',
  'product_urls',
  'product_snapshots',
  'addresses',
  'gift_orders',
  'payments',
  'recipient_invites',
  'return_requests',
  'ops_tasks',
  'merchant_orders',
  'notification_logs',
  'audit_events',
];

async function verifyTables() {
  console.log('🔍 Verifying database tables...\n');

  let allTablesExist = true;

  for (const tableName of requiredTables) {
    try {
      const { error } = await supabase.from(tableName).select('id').limit(1);
      
      if (error) {
        console.log(`❌ ${tableName}: ${error.message}`);
        allTablesExist = false;
      } else {
        console.log(`✅ ${tableName}`);
      }
    } catch (err: any) {
      console.log(`❌ ${tableName}: ${err.message}`);
      allTablesExist = false;
    }
  }

  console.log('\n' + '='.repeat(50));
  
  if (allTablesExist) {
    console.log('✅ All tables exist! Database setup complete.');
    console.log('\n📝 Next step: Run seed script');
    console.log('   npm run db:seed');
  } else {
    console.log('❌ Some tables are missing. Please run schema.sql in Supabase SQL Editor.');
  }
  
  process.exit(allTablesExist ? 0 : 1);
}

verifyTables();

