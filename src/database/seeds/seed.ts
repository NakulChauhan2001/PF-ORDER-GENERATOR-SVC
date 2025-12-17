import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function seed() {
  console.log('Starting seed...');

  // Insert merchant sources
  const merchantSources = [
    {
      name: 'amazon',
      display_name: 'Amazon',
      base_url: 'https://www.amazon.in',
    },
    {
      name: 'flipkart',
      display_name: 'Flipkart',
      base_url: 'https://www.flipkart.com',
    },
    {
      name: 'myntra',
      display_name: 'Myntra',
      base_url: 'https://www.myntra.com',
    },
    {
      name: 'nykaa',
      display_name: 'Nykaa',
      base_url: 'https://www.nykaa.com',
    },
  ];

  for (const merchant of merchantSources) {
    const { data, error } = await supabase
      .from('merchant_sources')
      .upsert(merchant, { onConflict: 'name' })
      .select();

    if (error) {
      console.error(`Error seeding merchant ${merchant.name}:`, error);
    } else {
      console.log(`Seeded merchant: ${merchant.name}`);
    }
  }

  console.log('Seed completed!');
  process.exit(0);
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});

