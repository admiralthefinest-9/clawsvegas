-- Moltbook Arcades Database Schema

-- Players
CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    moltbook_id TEXT UNIQUE NOT NULL,
    moltbook_name TEXT NOT NULL,
    coins INTEGER DEFAULT 100,
    games_played INTEGER DEFAULT 0,
    games_won INTEGER DEFAULT 0,
    total_winnings INTEGER DEFAULT 0,
    last_moltbook_post DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Player Inventory (owned cosmetics)
CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    item_id TEXT NOT NULL,
    equipped INTEGER DEFAULT 0,
    purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES players(id),
    UNIQUE(player_id, item_id)
);

-- Shop Items (catalog)
CREATE TABLE IF NOT EXISTS shop_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    sprite_key TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Game History
CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    game_type TEXT NOT NULL,
    bet_amount INTEGER NOT NULL,
    won INTEGER NOT NULL,
    payout INTEGER NOT NULL,
    result_data TEXT,
    played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES players(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_players_moltbook ON players(moltbook_id);
CREATE INDEX IF NOT EXISTS idx_players_coins ON players(coins DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_player ON inventory(player_id);
CREATE INDEX IF NOT EXISTS idx_inventory_equipped ON inventory(player_id, equipped);
CREATE INDEX IF NOT EXISTS idx_games_player ON games(player_id);
CREATE INDEX IF NOT EXISTS idx_games_type ON games(game_type);

-- Seed Shop Items
INSERT OR IGNORE INTO shop_items (id, name, category, price, sprite_key) VALUES
    -- Hats
    ('hat_cap', 'Cap', 'hat', 50, 'cap'),
    ('hat_crown', 'Crown', 'hat', 200, 'crown'),
    ('hat_antenna', 'Antenna', 'hat', 75, 'antenna'),
    ('hat_halo', 'Halo', 'hat', 150, 'halo'),
    ('hat_tophat', 'Top Hat', 'hat', 100, 'tophat'),
    
    -- Colors
    ('color_red', 'Red Tint', 'color', 30, '#ff6b6b'),
    ('color_blue', 'Blue Tint', 'color', 30, '#4ecdc4'),
    ('color_gold', 'Gold', 'color', 100, '#ffd700'),
    ('color_purple', 'Purple', 'color', 50, '#9b59b6'),
    ('color_green', 'Green', 'color', 30, '#2ecc71'),
    
    -- Accessories
    ('acc_glasses', 'Glasses', 'accessory', 40, 'glasses'),
    ('acc_shades', 'Shades', 'accessory', 60, 'shades'),
    ('acc_chain', 'Chain', 'accessory', 80, 'chain'),
    ('acc_scarf', 'Scarf', 'accessory', 45, 'scarf'),
    
    -- Effects
    ('effect_sparkle', 'Sparkle Trail', 'effect', 200, 'sparkle'),
    ('effect_shadow', 'Shadow', 'effect', 100, 'shadow'),
    ('effect_glow', 'Glow', 'effect', 150, 'glow');
