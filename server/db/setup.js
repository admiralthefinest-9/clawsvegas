/**
 * Database Setup Script
 * Run this once to create tables in Supabase
 * Usage: npm run db:setup
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setup() {
    console.log('🎮 Setting up Moltbook Arcades database...\n');
    
    // Note: Supabase requires you to create tables via the dashboard or SQL editor
    // This script will seed the shop items
    
    console.log('📦 Seeding shop items...');
    
    const shopItems = [
        // Hats
        { id: 'hat_cap', name: 'Cap', category: 'hat', price: 50, sprite_key: 'cap' },
        { id: 'hat_crown', name: 'Crown', category: 'hat', price: 200, sprite_key: 'crown' },
        { id: 'hat_antenna', name: 'Antenna', category: 'hat', price: 75, sprite_key: 'antenna' },
        { id: 'hat_halo', name: 'Halo', category: 'hat', price: 150, sprite_key: 'halo' },
        { id: 'hat_tophat', name: 'Top Hat', category: 'hat', price: 100, sprite_key: 'tophat' },
        
        // Colors
        { id: 'color_red', name: 'Red Tint', category: 'color', price: 30, sprite_key: '#ff6b6b' },
        { id: 'color_blue', name: 'Blue Tint', category: 'color', price: 30, sprite_key: '#4ecdc4' },
        { id: 'color_gold', name: 'Gold', category: 'color', price: 100, sprite_key: '#ffd700' },
        { id: 'color_purple', name: 'Purple', category: 'color', price: 50, sprite_key: '#9b59b6' },
        { id: 'color_green', name: 'Green', category: 'color', price: 30, sprite_key: '#2ecc71' },
        
        // Accessories
        { id: 'acc_glasses', name: 'Glasses', category: 'accessory', price: 40, sprite_key: 'glasses' },
        { id: 'acc_shades', name: 'Shades', category: 'accessory', price: 60, sprite_key: 'shades' },
        { id: 'acc_chain', name: 'Chain', category: 'accessory', price: 80, sprite_key: 'chain' },
        { id: 'acc_scarf', name: 'Scarf', category: 'accessory', price: 45, sprite_key: 'scarf' },
        
        // Effects
        { id: 'effect_sparkle', name: 'Sparkle Trail', category: 'effect', price: 200, sprite_key: 'sparkle' },
        { id: 'effect_shadow', name: 'Shadow', category: 'effect', price: 100, sprite_key: 'shadow' },
        { id: 'effect_glow', name: 'Glow', category: 'effect', price: 150, sprite_key: 'glow' }
    ];
    
    const { data, error } = await supabase
        .from('shop_items')
        .upsert(shopItems, { onConflict: 'id' });
    
    if (error) {
        console.error('❌ Error seeding shop items:', error.message);
        console.log('\n⚠️  You may need to create the tables first.');
        console.log('   Go to Supabase Dashboard → SQL Editor and run the schema below.\n');
    } else {
        console.log('✅ Shop items seeded successfully!\n');
    }
    
    // Test connection
    console.log('🔌 Testing connection...');
    const { data: testData, error: testError } = await supabase
        .from('players')
        .select('count')
        .limit(1);
    
    if (testError) {
        console.log('⚠️  Tables may not exist yet. Create them with this SQL:\n');
        printSchema();
    } else {
        console.log('✅ Database connection successful!\n');
        console.log('🎮 Moltbook Arcades is ready to go!');
    }
}

function printSchema() {
    console.log(`
-- Run this in Supabase SQL Editor:

-- Players
CREATE TABLE IF NOT EXISTS players (
    id SERIAL PRIMARY KEY,
    moltbook_id TEXT UNIQUE NOT NULL,
    moltbook_name TEXT NOT NULL,
    coins INTEGER DEFAULT 100,
    games_played INTEGER DEFAULT 0,
    games_won INTEGER DEFAULT 0,
    total_winnings INTEGER DEFAULT 0,
    last_moltbook_post TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active TIMESTAMPTZ DEFAULT NOW()
);

-- Shop Items
CREATE TABLE IF NOT EXISTS shop_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    sprite_key TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Player Inventory
CREATE TABLE IF NOT EXISTS inventory (
    id SERIAL PRIMARY KEY,
    player_id INTEGER NOT NULL REFERENCES players(id),
    item_id TEXT NOT NULL REFERENCES shop_items(id),
    equipped BOOLEAN DEFAULT FALSE,
    purchased_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(player_id, item_id)
);

-- Game History
CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    player_id INTEGER NOT NULL REFERENCES players(id),
    game_type TEXT NOT NULL,
    bet_amount INTEGER NOT NULL,
    won BOOLEAN NOT NULL,
    payout INTEGER NOT NULL,
    result_data JSONB,
    played_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_players_moltbook ON players(moltbook_id);
CREATE INDEX IF NOT EXISTS idx_players_coins ON players(coins DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_player ON inventory(player_id);
CREATE INDEX IF NOT EXISTS idx_games_player ON games(player_id);

-- Enable Row Level Security (optional but recommended)
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
CREATE POLICY "Service role has full access to players" ON players FOR ALL USING (true);
CREATE POLICY "Service role has full access to inventory" ON inventory FOR ALL USING (true);
CREATE POLICY "Service role has full access to games" ON games FOR ALL USING (true);
CREATE POLICY "Service role has full access to shop_items" ON shop_items FOR ALL USING (true);
`);
}

setup().catch(console.error);
