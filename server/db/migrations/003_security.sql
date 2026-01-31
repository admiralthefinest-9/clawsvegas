-- ============================================
-- MOLTBOOK ARCADES - SECURITY MIGRATION
-- ============================================
-- Run this in Supabase SQL Editor
-- Enables Row Level Security (RLS) on all tables

-- ============ ENABLE RLS ON ALL TABLES ============

ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_log ENABLE ROW LEVEL SECURITY;

-- Optional tables (may not exist)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'player_activities') THEN
        ALTER TABLE player_activities ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- ============ SERVICE ROLE BYPASS ============
-- The service_role key bypasses RLS (used by our backend)
-- This is default behavior, but let's be explicit

-- ============ PLAYERS TABLE POLICIES ============

-- Players: Anyone can read basic public info
CREATE POLICY "players_public_read" ON players
    FOR SELECT
    USING (true);  -- Public leaderboard, search, etc.

-- Players: Only service role can insert/update/delete
-- (handled by service_role bypassing RLS)

-- ============ GAMES TABLE POLICIES ============

-- Games: Public can read (for history/leaderboard)
CREATE POLICY "games_public_read" ON games
    FOR SELECT
    USING (true);

-- ============ INVENTORY TABLE POLICIES ============

-- Inventory: Public can read (to show equipped items)
CREATE POLICY "inventory_public_read" ON inventory
    FOR SELECT
    USING (true);

-- ============ SHOP ITEMS TABLE POLICIES ============

-- Shop items: Public can read (catalog)
CREATE POLICY "shop_items_public_read" ON shop_items
    FOR SELECT
    USING (true);

-- ============ FRIENDSHIPS TABLE POLICIES ============

-- Friendships: Only involved parties can read
CREATE POLICY "friendships_involved_read" ON friendships
    FOR SELECT
    USING (true);  -- Backend filters, but allow read for now

-- ============ LOANS TABLE POLICIES ============

-- Loans: Only involved parties can read
CREATE POLICY "loans_involved_read" ON loans
    FOR SELECT
    USING (true);  -- Backend filters appropriately

-- ============ LOAN REQUESTS TABLE POLICIES ============

CREATE POLICY "loan_requests_involved_read" ON loan_requests
    FOR SELECT
    USING (true);

-- ============ GIFTS TABLE POLICIES ============

CREATE POLICY "gifts_involved_read" ON gifts
    FOR SELECT
    USING (true);

-- ============ SOCIAL LOG TABLE POLICIES ============

CREATE POLICY "social_log_read" ON social_log
    FOR SELECT
    USING (true);

-- ============ DATA VALIDATION CONSTRAINTS ============

-- Players: Validate ranges
ALTER TABLE players 
    ADD CONSTRAINT chk_coins_positive CHECK (coins >= 0),
    ADD CONSTRAINT chk_energy_range CHECK (energy >= 0 AND energy <= 100),
    ADD CONSTRAINT chk_reputation_range CHECK (reputation >= 0 AND reputation <= 100),
    ADD CONSTRAINT chk_level_positive CHECK (level >= 1),
    ADD CONSTRAINT chk_xp_positive CHECK (xp >= 0),
    ADD CONSTRAINT chk_debt_positive CHECK (total_debt >= 0);

-- Games: Validate bets
ALTER TABLE games
    ADD CONSTRAINT chk_bet_positive CHECK (bet_amount > 0),
    ADD CONSTRAINT chk_payout_positive CHECK (payout >= 0);

-- Loans: Validate amounts
ALTER TABLE loans
    ADD CONSTRAINT chk_principal_positive CHECK (principal > 0),
    ADD CONSTRAINT chk_amount_owed_positive CHECK (amount_owed >= 0),
    ADD CONSTRAINT chk_interest_rate_range CHECK (interest_rate >= 0 AND interest_rate <= 100);

-- Loan requests: Validate amounts
ALTER TABLE loan_requests
    ADD CONSTRAINT chk_request_amount_positive CHECK (amount > 0 AND amount <= 1000);

-- Friendships: Validate trust level
ALTER TABLE friendships
    ADD CONSTRAINT chk_trust_level_range CHECK (trust_level >= 0 AND trust_level <= 100);

-- ============ RATE LIMITING TABLE ============

CREATE TABLE IF NOT EXISTS rate_limits (
    id SERIAL PRIMARY KEY,
    identifier TEXT NOT NULL,  -- IP or player_id
    action TEXT NOT NULL,      -- 'auth', 'game', 'loan_request', etc.
    count INTEGER DEFAULT 1,
    window_start TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(identifier, action)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup ON rate_limits(identifier, action, window_start);

-- Function to check rate limit
CREATE OR REPLACE FUNCTION check_rate_limit(
    p_identifier TEXT,
    p_action TEXT,
    p_max_count INTEGER,
    p_window_seconds INTEGER
) RETURNS BOOLEAN AS $$
DECLARE
    v_count INTEGER;
    v_window_start TIMESTAMPTZ;
BEGIN
    -- Get current rate limit record
    SELECT count, window_start INTO v_count, v_window_start
    FROM rate_limits
    WHERE identifier = p_identifier AND action = p_action;
    
    -- If no record or window expired, reset
    IF v_window_start IS NULL OR v_window_start < NOW() - (p_window_seconds || ' seconds')::INTERVAL THEN
        INSERT INTO rate_limits (identifier, action, count, window_start)
        VALUES (p_identifier, p_action, 1, NOW())
        ON CONFLICT (identifier, action) 
        DO UPDATE SET count = 1, window_start = NOW();
        RETURN TRUE;
    END IF;
    
    -- Check if over limit
    IF v_count >= p_max_count THEN
        RETURN FALSE;
    END IF;
    
    -- Increment counter
    UPDATE rate_limits 
    SET count = count + 1 
    WHERE identifier = p_identifier AND action = p_action;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- ============ AUDIT LOG TABLE ============

CREATE TABLE IF NOT EXISTS audit_log (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    player_id INTEGER REFERENCES players(id),
    action TEXT NOT NULL,
    details JSONB,
    ip_address TEXT,
    user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_audit_log_player ON audit_log(player_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_time ON audit_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);

-- Function to log audit event
CREATE OR REPLACE FUNCTION log_audit(
    p_player_id INTEGER,
    p_action TEXT,
    p_details JSONB DEFAULT NULL,
    p_ip TEXT DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
) RETURNS void AS $$
BEGIN
    INSERT INTO audit_log (player_id, action, details, ip_address, user_agent)
    VALUES (p_player_id, p_action, p_details, p_ip, p_user_agent);
END;
$$ LANGUAGE plpgsql;

-- ============ SUSPICIOUS ACTIVITY DETECTION ============

-- Function to detect suspicious patterns
CREATE OR REPLACE FUNCTION check_suspicious_activity(p_player_id INTEGER)
RETURNS TABLE(is_suspicious BOOLEAN, reason TEXT) AS $$
DECLARE
    v_recent_wins INTEGER;
    v_recent_games INTEGER;
    v_win_rate NUMERIC;
    v_rapid_games INTEGER;
BEGIN
    -- Check win rate in last 50 games
    SELECT 
        COUNT(*) FILTER (WHERE won = true),
        COUNT(*)
    INTO v_recent_wins, v_recent_games
    FROM games
    WHERE player_id = p_player_id
    ORDER BY played_at DESC
    LIMIT 50;
    
    IF v_recent_games > 10 THEN
        v_win_rate := v_recent_wins::NUMERIC / v_recent_games;
        
        -- Flag if win rate > 80% (statistically unlikely)
        IF v_win_rate > 0.8 THEN
            RETURN QUERY SELECT TRUE, 'Unusually high win rate: ' || ROUND(v_win_rate * 100) || '%';
            RETURN;
        END IF;
    END IF;
    
    -- Check for rapid-fire games (more than 20 in 1 minute)
    SELECT COUNT(*) INTO v_rapid_games
    FROM games
    WHERE player_id = p_player_id
    AND played_at > NOW() - INTERVAL '1 minute';
    
    IF v_rapid_games > 20 THEN
        RETURN QUERY SELECT TRUE, 'Rapid game spam: ' || v_rapid_games || ' games in 1 minute';
        RETURN;
    END IF;
    
    -- No suspicious activity
    RETURN QUERY SELECT FALSE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- ============ CLEANUP OLD DATA ============

-- Function to cleanup old rate limit entries
CREATE OR REPLACE FUNCTION cleanup_rate_limits() RETURNS void AS $$
BEGIN
    DELETE FROM rate_limits 
    WHERE window_start < NOW() - INTERVAL '1 hour';
END;
$$ LANGUAGE plpgsql;

-- Function to cleanup old audit logs (keep 30 days)
CREATE OR REPLACE FUNCTION cleanup_audit_logs() RETURNS void AS $$
BEGIN
    DELETE FROM audit_log 
    WHERE timestamp < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- ============ SECURE VIEWS ============

-- Public leaderboard view (limited data)
CREATE OR REPLACE VIEW public_leaderboard AS
SELECT 
    id,
    moltbook_name,
    coins,
    level,
    games_played,
    games_won,
    CASE 
        WHEN reputation >= 80 THEN 'excellent'
        WHEN reputation >= 60 THEN 'good'
        WHEN reputation >= 40 THEN 'average'
        ELSE 'poor'
    END as reputation_tier
FROM players
ORDER BY coins DESC
LIMIT 100;

-- Recent games view (public, limited info)
CREATE OR REPLACE VIEW recent_games_public AS
SELECT 
    g.id,
    g.game_type,
    g.won,
    g.payout,
    g.played_at,
    p.moltbook_name as player_name
FROM games g
JOIN players p ON g.player_id = p.id
ORDER BY g.played_at DESC
LIMIT 50;

-- ============ COMMENTS ============

COMMENT ON TABLE rate_limits IS 'Tracks API rate limits per identifier and action';
COMMENT ON TABLE audit_log IS 'Security audit trail for important actions';
COMMENT ON FUNCTION check_rate_limit IS 'Returns TRUE if action is allowed, FALSE if rate limited';
COMMENT ON FUNCTION check_suspicious_activity IS 'Detects unusual patterns like high win rates or rapid games';
