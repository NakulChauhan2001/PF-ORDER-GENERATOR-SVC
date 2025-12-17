#!/bin/bash

# Supabase Setup Script for PerfectGift
# This script helps you set up your Supabase database schema

set -e

echo "🚀 PerfectGift Supabase Setup"
echo "=============================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo "📝 Creating .env from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file"
    echo ""
    echo "⚠️  Please update .env with your Supabase credentials before continuing!"
    echo "   Get them from: https://app.supabase.com/project/YOUR_PROJECT_ID/settings/api"
    echo ""
    read -p "Press Enter after you've updated .env with your credentials..."
fi

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Check if required env vars are set
if [ -z "$SUPABASE_URL" ] || [ "$SUPABASE_URL" = "https://your-project-id.supabase.co" ]; then
    echo "❌ Error: SUPABASE_URL is not set or is still the default value"
    echo "   Please update .env with your actual Supabase credentials"
    exit 1
fi

echo "📋 Setup Options:"
echo "1. Show SQL schema (copy to Supabase SQL Editor)"
echo "2. Run seed script (requires tables to be created first)"
echo "3. Check Supabase connection"
echo ""
read -p "Select an option (1-3): " option

case $option in
    1)
        echo ""
        echo "📄 SQL Schema Location:"
        echo "   File: src/database/schema.sql"
        echo ""
        echo "📝 Instructions:"
        echo "   1. Open src/database/schema.sql"
        echo "   2. Copy all contents"
        echo "   3. Go to your Supabase project: $SUPABASE_URL"
        echo "   4. Navigate to SQL Editor"
        echo "   5. Paste and Run"
        echo ""
        read -p "Press Enter to open the schema file..."
        if command -v code &> /dev/null; then
            code src/database/schema.sql
        elif command -v nano &> /dev/null; then
            nano src/database/schema.sql
        else
            cat src/database/schema.sql
        fi
        ;;
    2)
        echo ""
        echo "🌱 Running seed script..."
        if [ -f "node_modules/.bin/ts-node" ]; then
            npx ts-node src/database/seeds/seed.ts
        else
            echo "⚠️  Dependencies not installed. Running npm install first..."
            npm install
            npx ts-node src/database/seeds/seed.ts
        fi
        echo "✅ Seed completed!"
        ;;
    3)
        echo ""
        echo "🔍 Checking Supabase connection..."
        if [ -f "node_modules/.bin/ts-node" ]; then
            npx ts-node -e "
            import { createClient } from '@supabase/supabase-js';
            const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
            supabase.from('merchant_sources').select('count').then(() => {
                console.log('✅ Connection successful!');
                process.exit(0);
            }).catch((err) => {
                console.error('❌ Connection failed:', err.message);
                process.exit(1);
            });
            "
        else
            echo "⚠️  Dependencies not installed. Install them first: npm install"
        fi
        ;;
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "✅ Done!"

