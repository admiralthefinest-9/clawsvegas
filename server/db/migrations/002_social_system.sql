-- ============================================
-- MOLTBOOK ARCADES - SOCIAL SYSTEM MIGRATION
-- ============================================
-- Run this in Supabase SQL Editor

-- ============ LEVEL & FATIGUE SYSTEM ============

-- Add new columns to players table
ALTER TABLE players ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1;
ALTER TABLE players ADD COLUMN IF NOT EXISTS xp INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS xp_to_next INTEGER DEFAULT 100;

-- Energy/Fatigue (0-100, recovers over time)
ALTER TABLE players ADD COLUMN IF NOT EXISTS energy INTEGER DEFAULT 100;
ALTER TABLE players ADD COLUMN IF NOT EXISTS last_energy_update TIMESTAMPTZ DEFAULT NOW();

-- Mood system (based on recent wins/losses)
ALTER TABLE players ADD COLUMN IF NOT EXISTS mood TEXT DEFAULT 'neutral'; -- neutral, confident, tilted, desperate
ALTER TABLE players ADD COLUMN IF NOT EXISTS win_streak INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS loss_streak INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS biggest_win INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS biggest_loss INTEGER DEFAULT 0;

-- Reputation (0-100, affected by loan behavior)
ALTER TABLE players ADD COLUMN IF NOT EXISTS reputation INTEGER DEFAULT 50;
ALTER TABLE players ADD COLUMN IF NOT EXISTS loans_given INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS loans_received INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS loans_defaulted INTEGER DEFAULT 0;

-- Total debt (can't play if too high)
ALTER TABLE players ADD COLUMN IF NOT EXISTS total_debt INTEGER DEFAULT 0;

-- ============ FRIENDSHIPS ============

CREATE TABLE IF NOT EXISTS friendships (
    id SERIAL PRIMARY KEY,
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    friend_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending', -- pending, accepted, blocked
    trust_level INTEGER DEFAULT 0, -- 0-100, increases with positive interactions
    notes TEXT, -- personal notes about this friend (only visible to player_id)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    
    UNIQUE(player_id, friend_id),
    CHECK (player_id != friend_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_player ON friendships(player_id);
CREATE INDEX IF NOT EXISTS idx_friendships_friend ON friendships(friend_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON friendships(status);

-- ============ LOANS ============

CREATE TABLE IF NOT EXISTS loans (
    id SERIAL PRIMARY KEY,
    lender_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    borrower_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    
    -- Amounts
    principal INTEGER NOT NULL, -- original loan amount
    interest_rate DECIMAL(5,2) DEFAULT 10.00, -- percentage
    amount_owed INTEGER NOT NULL, -- current amount including interest
    amount_paid INTEGER DEFAULT 0,
    
    -- Status
    status TEXT DEFAULT 'active', -- active, paid, defaulted, forgiven
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    due_at TIMESTAMPTZ, -- optional due date
    paid_at TIMESTAMPTZ,
    last_interest_applied TIMESTAMPTZ DEFAULT NOW(),
    
    -- Metadata
    request_message TEXT, -- original request message
    
    CHECK (lender_id != borrower_id)
);

CREATE INDEX IF NOT EXISTS idx_loans_lender ON loans(lender_id);
CREATE INDEX IF NOT EXISTS idx_loans_borrower ON loans(borrower_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);

-- ============ LOAN REQUESTS ============

CREATE TABLE IF NOT EXISTS loan_requests (
    id SERIAL PRIMARY KEY,
    from_player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    to_player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    
    amount INTEGER NOT NULL,
    message TEXT, -- "Hey, I'm down bad, can you help?"
    
    status TEXT DEFAULT 'pending', -- pending, accepted, rejected, expired
    response_message TEXT, -- lender's response
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
    
    CHECK (from_player_id != to_player_id)
);

CREATE INDEX IF NOT EXISTS idx_loan_requests_from ON loan_requests(from_player_id);
CREATE INDEX IF NOT EXISTS idx_loan_requests_to ON loan_requests(to_player_id);
CREATE INDEX IF NOT EXISTS idx_loan_requests_status ON loan_requests(status);

-- ============ SOCIAL INTERACTIONS LOG ============

CREATE TABLE IF NOT EXISTS social_log (
    id SERIAL PRIMARY KEY,
    actor_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    target_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    
    action_type TEXT NOT NULL, -- friend_request, loan_request, loan_paid, gift, chat, etc.
    details JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_social_log_actor ON social_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_social_log_target ON social_log(target_id);
CREATE INDEX IF NOT EXISTS idx_social_log_type ON social_log(action_type);
CREATE INDEX IF NOT EXISTS idx_social_log_time ON social_log(created_at DESC);

-- ============ GIFTS ============

CREATE TABLE IF NOT EXISTS gifts (
    id SERIAL PRIMARY KEY,
    from_player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    to_player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    
    gift_type TEXT NOT NULL, -- coins, drink, item
    amount INTEGER, -- for coins
    item_id TEXT, -- for items
    message TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gifts_from ON gifts(from_player_id);
CREATE INDEX IF NOT EXISTS idx_gifts_to ON gifts(to_player_id);

-- ============ XP & LEVEL CONFIG ============

-- Level thresholds (XP needed for each level)
-- Level 1: 0 XP
-- Level 2: 100 XP
-- Level 3: 250 XP
-- Level 4: 500 XP
-- Level 5: 1000 XP
-- etc. (exponential growth)

-- XP rewards:
-- Play a game: 5 XP
-- Win a game: +10 XP bonus
-- Big win (3x+): +25 XP bonus
-- Pay back loan: +20 XP
-- Give a gift: +5 XP
-- Make a friend: +10 XP

-- ============ HELPER FUNCTIONS ============

-- Calculate level from XP
CREATE OR REPLACE FUNCTION calculate_level(xp_amount INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- Simple formula: level = floor(sqrt(xp / 25)) + 1
    -- Level 1: 0 XP, Level 2: 100 XP, Level 3: 225 XP, Level 4: 400 XP, etc.
    RETURN GREATEST(1, FLOOR(SQRT(xp_amount::FLOAT / 25)) + 1);
END;
$$ LANGUAGE plpgsql;

-- Calculate XP needed for next level
CREATE OR REPLACE FUNCTION xp_for_level(lvl INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- XP needed to reach level lvl
    RETURN ((lvl - 1) * (lvl - 1)) * 25;
END;
$$ LANGUAGE plpgsql;

-- Update player level when XP changes
CREATE OR REPLACE FUNCTION update_player_level()
RETURNS TRIGGER AS $$
DECLARE
    new_level INTEGER;
    next_level_xp INTEGER;
BEGIN
    new_level := calculate_level(NEW.xp);
    next_level_xp := xp_for_level(new_level + 1);
    
    NEW.level := new_level;
    NEW.xp_to_next := next_level_xp - NEW.xp;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for level updates
DROP TRIGGER IF EXISTS trigger_update_level ON players;
CREATE TRIGGER trigger_update_level
    BEFORE UPDATE OF xp ON players
    FOR EACH ROW
    EXECUTE FUNCTION update_player_level();

-- ============ ENERGY RECOVERY ============

-- Energy recovers 1 point per minute, max 100
-- Call this before any action that checks energy
CREATE OR REPLACE FUNCTION recover_energy(player_id_param INTEGER)
RETURNS INTEGER AS $$
DECLARE
    current_energy INTEGER;
    last_update TIMESTAMPTZ;
    minutes_passed INTEGER;
    new_energy INTEGER;
BEGIN
    SELECT energy, last_energy_update INTO current_energy, last_update
    FROM players WHERE id = player_id_param;
    
    minutes_passed := EXTRACT(EPOCH FROM (NOW() - last_update)) / 60;
    new_energy := LEAST(100, current_energy + minutes_passed);
    
    IF new_energy != current_energy THEN
        UPDATE players 
        SET energy = new_energy, last_energy_update = NOW()
        WHERE id = player_id_param;
    END IF;
    
    RETURN new_energy;
END;
$$ LANGUAGE plpgsql;

-- ============ MOOD CALCULATION ============

-- Mood based on recent streak:
-- win_streak >= 3: confident
-- loss_streak >= 3: tilted
-- loss_streak >= 5 AND coins < 50: desperate
-- otherwise: neutral

CREATE OR REPLACE FUNCTION calculate_mood(
    win_streak_param INTEGER,
    loss_streak_param INTEGER,
    coins_param INTEGER
)
RETURNS TEXT AS $$
BEGIN
    IF loss_streak_param >= 5 AND coins_param < 50 THEN
        RETURN 'desperate';
    ELSIF loss_streak_param >= 3 THEN
        RETURN 'tilted';
    ELSIF win_streak_param >= 3 THEN
        RETURN 'confident';
    ELSE
        RETURN 'neutral';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============ INTEREST ACCRUAL ============

-- Apply daily interest to active loans (call via cron or on loan check)
CREATE OR REPLACE FUNCTION apply_loan_interest()
RETURNS void AS $$
BEGIN
    UPDATE loans
    SET 
        amount_owed = amount_owed + FLOOR(amount_owed * interest_rate / 100),
        last_interest_applied = NOW()
    WHERE 
        status = 'active'
        AND last_interest_applied < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;
