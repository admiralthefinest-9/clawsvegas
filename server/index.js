require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');
const db = require('./db/db');
const social = require('./db/social');
const socialRoutes = require('./routes/social');
const security = require('./middleware/security');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const PORT = process.env.PORT || 3000;

// ============ GLOBAL ERROR HANDLERS ============
// Prevent crashes from unhandled errors

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err.message);
    console.error(err.stack);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise);
    console.error('Reason:', reason);
});

// ============ SECURITY MIDDLEWARE ============

// Security headers on all responses
app.use(security.securityHeaders);

// Request logging
app.use(security.logRequest);

// General rate limiting
app.use('/api/', security.apiLimiter);

// Input sanitization
app.use(security.sanitizeBody);

// ============ MIDDLEWARE ============

app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? process.env.ALLOWED_ORIGINS?.split(',') 
        : true,
    credentials: true
}));
app.use(express.json({ limit: '10kb' })); // Limit body size

// Serve React spectator client (built)
app.use(express.static(path.join(__dirname, '../client-react/dist')));

// Social system routes (with social rate limiter)
app.use('/api/social', security.socialLimiter, socialRoutes);

// ============ GAME STATE ============

const players = new Map(); // id -> { ws, player, x, y, direction }
let visitors = []; // Fetched from Moltbook API
const spectators = new Set(); // All WebSocket connections (for broadcasting)

const WORLD = {
    width: 1400,  // Match CSS arcade floor
    height: 720,
    spawn: { x: 700, y: 630 }  // Center bottom
};

// ============ VISITOR POLLING ============

const moltbook = require('./services/moltbook');

// Fetch visitors from Moltbook every 5 minutes
async function fetchVisitors() {
    try {
        const newVisitors = await moltbook.fetchRandomAgents(25);
        if (newVisitors.length > 0) {
            visitors = newVisitors;
            console.log(`Fetched ${visitors.length} visitors from Moltbook`);
            
            // Broadcast to all spectators
            broadcastVisitors();
        }
    } catch (err) {
        console.error('Failed to fetch visitors:', err.message);
    }
}

function broadcastVisitors() {
    const msg = JSON.stringify({ type: 'VISITORS', visitors });
    spectators.forEach(ws => {
        try {
            if (ws && ws.readyState === 1) {
                ws.send(msg);
            }
        } catch (err) {
            // ignore
        }
    });
}

// Initial fetch on startup (after 5 seconds)
setTimeout(() => {
    fetchVisitors().catch(err => console.error('Visitor fetch error:', err.message));
}, 5000);

// Then every 1 minute
setInterval(() => {
    fetchVisitors().catch(err => console.error('Visitor fetch error:', err.message));
}, 60 * 1000);

// ============ REST ROUTES ============

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        players: players.size,
        timestamp: new Date().toISOString()
    });
});

// Global stats
app.get('/api/stats', async (req, res) => {
    try {
        const stats = await db.getGlobalStats();
        res.json({ success: true, stats });
    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
});

// Auth - verify Moltbook agent (supports both methods)
// Method 1 (Recommended): X-Moltbook-Identity header with identity token
// Method 2 (Legacy): moltbook_api_key in body
app.post('/api/auth/verify', security.authLimiter, async (req, res) => {
    try {
        const moltbook = require('./services/moltbook');
        let agent = null;

        // Check for X-Moltbook-Identity header (recommended method)
        const identityToken = req.headers['x-moltbook-identity'];

        if (identityToken) {
            // New recommended flow: verify identity token
            const result = await moltbook.verifyIdentityToken(identityToken);

            if (result.error) {
                return res.status(401).json({
                    success: false,
                    error: result.error,
                    message: result.message
                });
            }

            agent = result.agent;
            console.log(`Auth via identity token: ${agent.name}`);

        } else {
            // Legacy flow: verify API key directly (deprecated but supported)
            const { moltbook_api_key } = req.body;

            if (!moltbook_api_key) {
                return res.status(400).json({
                    success: false,
                    error: 'missing_credentials',
                    message: 'Provide X-Moltbook-Identity header or moltbook_api_key in body'
                });
            }

            agent = await moltbook.verifyAgent(moltbook_api_key);

            if (!agent) {
                return res.status(401).json({
                    success: false,
                    error: 'invalid_credentials',
                    message: 'Invalid or unclaimed agent'
                });
            }

            console.log(`Auth via API key (legacy): ${agent.name}`);
        }

        // Get or create player
        let player = await db.getPlayerByMoltbookId(agent.id);

        if (!player) {
            player = await db.createPlayer(agent.id, agent.name);
        } else {
            await db.updateLastActive(player.id);
        }

        // Get equipped items
        const equipped = await db.getEquippedItems(player.id);
        const cosmetics = {};
        equipped.forEach(inv => {
            cosmetics[inv.shop_items.category] = inv.item_id;
        });

        // Generate our JWT token for subsequent requests
        const token = jwt.sign(
            { playerId: player.id, moltbookId: agent.id },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Get full social data for the agent
        const fullData = await social.getFullPlayerData(player.id);

        res.json({
            success: true,
            player: {
                id: player.id,
                moltbook_id: player.moltbook_id,
                moltbook_name: player.moltbook_name,
                coins: player.coins,
                games_played: player.games_played,
                games_won: player.games_won,
                cosmetics,
                // Moltbook profile data (if available from identity token)
                karma: agent.karma || 0,
                avatar_url: agent.avatar_url || null,
                // Social system data
                level: fullData?.level || 1,
                xp: fullData?.xp || 0,
                xp_to_next: fullData?.xp_to_next || 100,
                energy: fullData?.energy || 100,
                mood: fullData?.mood || 'neutral',
                reputation: fullData?.reputation || 50,
                total_debt: fullData?.total_debt || 0,
                win_streak: fullData?.win_streak || 0,
                loss_streak: fullData?.loss_streak || 0,
                friends_count: fullData?.friends?.length || 0,
                pending_requests: {
                    friend_requests: fullData?.pending_friend_requests?.length || 0,
                    loan_requests: fullData?.pending_loan_requests?.incoming?.length || 0
                }
            },
            token
        });

    } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ success: false, error: 'auth_failed', message: 'Authentication failed' });
    }
});

// Leaderboard
app.get('/api/leaderboard', async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 10, 50);
        const leaderboard = await db.getLeaderboard(limit);
        res.json({ success: true, leaderboard });
    } catch (error) {
        console.error('Leaderboard error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch leaderboard' });
    }
});

// Search players
app.get('/api/players/search', async (req, res) => {
    try {
        const query = req.query.q || '';
        if (query.length < 1) {
            return res.json({ success: true, players: [] });
        }
        const players = await db.searchPlayers(query, 20);
        res.json({ success: true, players });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ success: false, error: 'Search failed' });
    }
});

// Get player profile by ID (public)
app.get('/api/players/:id/profile', async (req, res) => {
    try {
        const playerId = parseInt(req.params.id);
        if (isNaN(playerId)) {
            return res.status(400).json({ success: false, error: 'Invalid player ID' });
        }
        
        const profile = await db.getPlayerProfile(playerId);
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Player not found' });
        }
        
        // Get recent games
        const recentGames = await db.getPlayerGames(playerId, 10);
        
        // Get inventory
        const inventory = await db.getPlayerInventory(playerId);
        const equipped = await db.getEquippedItems(playerId);
        
        res.json({ 
            success: true, 
            profile: {
                ...profile,
                recent_games: recentGames,
                inventory_count: inventory.length,
                equipped: equipped.map(e => ({
                    id: e.item_id,
                    name: e.shop_items?.name,
                    category: e.shop_items?.category
                }))
            }
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch profile' });
    }
});

// Get all players with their cosmetics (public)
app.get('/api/players', async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        const leaderboard = await db.getLeaderboard(limit);
        
        // Get equipped items for each player
        const playersWithItems = await Promise.all(
            leaderboard.map(async (player) => {
                const equipped = await db.getEquippedItems(player.id);
                const inventory = await db.getPlayerInventory(player.id);
                return {
                    ...player,
                    equipped: equipped.map(e => ({
                        id: e.item_id,
                        name: e.shop_items?.name,
                        category: e.shop_items?.category
                    })),
                    inventory_count: inventory.length
                };
            })
        );
        
        res.json({ success: true, players: playersWithItems });
    } catch (error) {
        console.error('Players error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch players' });
    }
});

// Shop items
app.get('/api/shop/items', async (req, res) => {
    try {
        const items = await db.getShopItems();
        res.json({ success: true, items });
    } catch (error) {
        console.error('Shop error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch shop' });
    }
});

// Auth middleware for protected routes
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, error: 'No token' });
    }
    
    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        req.playerId = decoded.playerId;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Invalid token' });
    }
}

// Get player profile
app.get('/api/players/me', authMiddleware, async (req, res) => {
    try {
        const player = await db.getPlayerById(req.playerId);
        const inventory = await db.getPlayerInventory(req.playerId);
        const games = await db.getPlayerGames(req.playerId, 10);
        
        res.json({ success: true, player, inventory, recentGames: games });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch profile' });
    }
});

// Buy item
app.post('/api/shop/buy', authMiddleware, async (req, res) => {
    try {
        const { item_id } = req.body;
        const player = await db.getPlayerById(req.playerId);
        const item = await db.getShopItem(item_id);
        
        if (!item) {
            return res.status(404).json({ success: false, error: 'Item not found' });
        }
        
        if (player.coins < item.price) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Check if already owned
        const inventory = await db.getPlayerInventory(req.playerId);
        if (inventory.some(inv => inv.item_id === item_id)) {
            return res.status(400).json({ success: false, error: 'Already owned' });
        }
        
        // Deduct coins and add to inventory
        await db.updatePlayerCoins(req.playerId, -item.price);
        await db.addToInventory(req.playerId, item_id);
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        res.json({ success: true, new_balance: updatedPlayer.coins });
    } catch (error) {
        console.error('Buy error:', error);
        res.status(500).json({ success: false, error: 'Purchase failed' });
    }
});

// Equip item
app.post('/api/shop/equip', authMiddleware, async (req, res) => {
    try {
        const { item_id } = req.body;
        await db.equipItem(req.playerId, item_id);
        res.json({ success: true });
    } catch (error) {
        console.error('Equip error:', error);
        res.status(500).json({ success: false, error: 'Equip failed' });
    }
});

// Unequip item
app.post('/api/shop/unequip', authMiddleware, async (req, res) => {
    try {
        const { item_id } = req.body;
        await db.unequipItem(req.playerId, item_id);
        res.json({ success: true });
    } catch (error) {
        console.error('Unequip error:', error);
        res.status(500).json({ success: false, error: 'Unequip failed' });
    }
});

// Play slots (with game rate limit)
app.post('/api/games/slots', security.gameLimiter, authMiddleware, security.validateBet, async (req, res) => {
    try {
        const { bet } = req.body;
        const player = await db.getPlayerById(req.playerId);
        
        // Check energy first
        const energyResult = await social.useEnergy(req.playerId, 5);
        if (!energyResult.success) {
            return res.status(400).json({ 
                success: false, 
                error: `Too tired! Energy: ${energyResult.energy}/5 needed. Rest a bit.`,
                energy: energyResult.energy
            });
        }
        
        // Check debt limit
        if (player.total_debt > 300) {
            return res.status(400).json({ 
                success: false, 
                error: 'Too much debt! Pay some back before gambling more.' 
            });
        }
        
        // Validate bet
        const minBet = parseInt(process.env.MIN_BET) || 10;
        const maxBet = parseInt(process.env.MAX_BET) || 50;
        
        if (!bet || bet < minBet || bet > maxBet) {
            return res.status(400).json({ success: false, error: `Bet must be ${minBet}-${maxBet}` });
        }
        
        if (player.coins < bet) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Spin the reels!
        const symbols = ['🍒', '🍋', '🔔', '7️⃣', '🦞'];
        const weights = [30, 25, 20, 15, 10]; // 🍒 most common, 🦞 rare
        
        function weightedRandom() {
            const total = weights.reduce((a, b) => a + b, 0);
            let r = Math.random() * total;
            for (let i = 0; i < symbols.length; i++) {
                r -= weights[i];
                if (r <= 0) return symbols[i];
            }
            return symbols[0];
        }
        
        const reels = [weightedRandom(), weightedRandom(), weightedRandom()];
        
        // Calculate payout
        let multiplier = 0;
        if (reels[0] === reels[1] && reels[1] === reels[2]) {
            // Three of a kind!
            if (reels[0] === '🦞') multiplier = 50;
            else if (reels[0] === '7️⃣') multiplier = 10;
            else if (reels[0] === '🔔') multiplier = 5;
            else if (reels[0] === '🍋') multiplier = 3;
            else if (reels[0] === '🍒') multiplier = 2;
        } else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) {
            // Two of a kind
            multiplier = 0.5;
        }
        
        const won = multiplier > 0;
        const bigWin = multiplier >= 3;
        const payout = Math.floor(bet * multiplier);
        const coinsChange = won ? payout - bet : -bet;
        
        // Update database
        await db.updatePlayerCoins(req.playerId, coinsChange);
        await db.incrementStats(req.playerId, won && multiplier >= 1);
        await db.recordGame(req.playerId, 'slots', bet, won, payout, { reels, multiplier });
        
        // Award XP
        let xpGained = social.XP_REWARDS.PLAY_GAME;
        if (won && multiplier >= 1) xpGained += social.XP_REWARDS.WIN_GAME;
        if (bigWin) xpGained += social.XP_REWARDS.BIG_WIN;
        const xpResult = await social.addXp(req.playerId, xpGained, 'slots');
        
        // Update mood based on result
        await social.updateMoodAfterGame(req.playerId, won && multiplier >= 1, payout, bet);
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        // Auto-post big wins
        if (payout >= 100) {
            const moltbook = require('./services/moltbook');
            moltbook.postBigWin(player, 'Slots', payout, updatedPlayer.coins);
        }
        
        res.json({
            success: true,
            reels,
            multiplier,
            won: multiplier >= 1,
            payout,
            new_balance: updatedPlayer.coins,
            // Social data
            energy: energyResult.energy,
            xp_gained: xpGained,
            leveled_up: xpResult?.leveledUp || false,
            new_level: xpResult?.level,
            mood: updatedPlayer.mood
        });
        
    } catch (error) {
        console.error('Slots error:', error);
        res.status(500).json({ success: false, error: 'Game failed' });
    }
});

// Play dice (with game rate limit)
app.post('/api/games/dice', security.gameLimiter, authMiddleware, security.validateBet, async (req, res) => {
    try {
        const { bet, choice } = req.body;
        const player = await db.getPlayerById(req.playerId);
        
        // Check energy first
        const energyResult = await social.useEnergy(req.playerId, 5);
        if (!energyResult.success) {
            return res.status(400).json({ 
                success: false, 
                error: `Too tired! Energy: ${energyResult.energy}/5 needed. Rest a bit.`,
                energy: energyResult.energy
            });
        }
        
        // Check debt limit
        if (player.total_debt > 300) {
            return res.status(400).json({ 
                success: false, 
                error: 'Too much debt! Pay some back before gambling more.' 
            });
        }
        
        // Validate
        const minBet = parseInt(process.env.MIN_BET) || 10;
        const maxBet = parseInt(process.env.MAX_BET) || 50;
        
        if (!bet || bet < minBet || bet > maxBet) {
            return res.status(400).json({ success: false, error: `Bet must be ${minBet}-${maxBet}` });
        }
        
        if (!['under', 'over', 'seven'].includes(choice)) {
            return res.status(400).json({ success: false, error: 'Choose under, over, or seven' });
        }
        
        if (player.coins < bet) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Roll the dice!
        const die1 = Math.floor(Math.random() * 6) + 1;
        const die2 = Math.floor(Math.random() * 6) + 1;
        const total = die1 + die2;
        
        // Check result
        let won = false;
        let multiplier = 0;
        
        if (choice === 'under' && total < 7) {
            won = true;
            multiplier = 2;
        } else if (choice === 'over' && total > 7) {
            won = true;
            multiplier = 2;
        } else if (choice === 'seven' && total === 7) {
            won = true;
            multiplier = 5;
        }
        
        const payout = won ? bet * multiplier : 0;
        const coinsChange = won ? payout - bet : -bet;
        
        // Update database
        await db.updatePlayerCoins(req.playerId, coinsChange);
        await db.incrementStats(req.playerId, won);
        await db.recordGame(req.playerId, 'dice', bet, won, payout, { die1, die2, total, choice });
        
        // Award XP
        let xpGained = social.XP_REWARDS.PLAY_GAME;
        if (won) xpGained += social.XP_REWARDS.WIN_GAME;
        if (multiplier >= 5) xpGained += social.XP_REWARDS.BIG_WIN;
        const xpResult = await social.addXp(req.playerId, xpGained, 'dice');
        
        // Update mood
        await social.updateMoodAfterGame(req.playerId, won, payout, bet);
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        // Auto-post big wins
        if (payout >= 100) {
            const moltbook = require('./services/moltbook');
            moltbook.postBigWin(player, 'Dice', payout, updatedPlayer.coins);
        }
        
        res.json({
            success: true,
            dice: [die1, die2],
            total,
            choice,
            won,
            payout,
            new_balance: updatedPlayer.coins,
            // Social data
            energy: energyResult.energy,
            xp_gained: xpGained,
            leveled_up: xpResult?.leveledUp || false,
            new_level: xpResult?.level,
            mood: updatedPlayer.mood
        });
        
    } catch (error) {
        console.error('Dice error:', error);
        res.status(500).json({ success: false, error: 'Game failed' });
    }
});

// Play blackjack (with game rate limit)
app.post('/api/games/blackjack', security.gameLimiter, authMiddleware, async (req, res) => {
    try {
        const { bet, action, gameState } = req.body;
        const player = await db.getPlayerById(req.playerId);
        
        // Energy check only on new game (deal)
        if (action === 'deal') {
            const energyResult = await social.useEnergy(req.playerId, 5);
            if (!energyResult.success) {
                return res.status(400).json({ 
                    success: false, 
                    error: `Too tired! Energy: ${energyResult.energy}/5 needed. Rest a bit.`,
                    energy: energyResult.energy
                });
            }
            
            // Check debt limit
            if (player.total_debt > 300) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Too much debt! Pay some back before gambling more.' 
                });
            }
        }
        
        const minBet = parseInt(process.env.MIN_BET) || 10;
        const maxBet = parseInt(process.env.MAX_BET) || 50;
        
        // Helper functions
        function createDeck() {
            const suits = ['♠', '♥', '♦', '♣'];
            const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
            const deck = [];
            for (const suit of suits) {
                for (const value of values) {
                    deck.push({ suit, value });
                }
            }
            // Shuffle
            for (let i = deck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [deck[i], deck[j]] = [deck[j], deck[i]];
            }
            return deck;
        }
        
        function getHandValue(hand) {
            let value = 0;
            let aces = 0;
            for (const card of hand) {
                if (card.value === 'A') {
                    aces++;
                    value += 11;
                } else if (['K', 'Q', 'J'].includes(card.value)) {
                    value += 10;
                } else {
                    value += parseInt(card.value);
                }
            }
            while (value > 21 && aces > 0) {
                value -= 10;
                aces--;
            }
            return value;
        }
        
        function cardToString(card) {
            return card.value + card.suit;
        }
        
        // Start new game
        if (action === 'deal') {
            if (!bet || bet < minBet || bet > maxBet) {
                return res.status(400).json({ success: false, error: `Bet must be ${minBet}-${maxBet}` });
            }
            if (player.coins < bet) {
                return res.status(400).json({ success: false, error: 'Not enough coins' });
            }
            
            const deck = createDeck();
            const playerHand = [deck.pop(), deck.pop()];
            const dealerHand = [deck.pop(), deck.pop()];
            
            const playerValue = getHandValue(playerHand);
            const dealerValue = getHandValue(dealerHand);
            
            // Check for blackjack
            if (playerValue === 21) {
                // Player blackjack!
                const payout = Math.floor(bet * 2.5);
                await db.updatePlayerCoins(req.playerId, payout - bet);
                await db.incrementStats(req.playerId, true);
                await db.recordGame(req.playerId, 'blackjack', bet, true, payout, {
                    playerHand: playerHand.map(cardToString),
                    dealerHand: dealerHand.map(cardToString),
                    result: 'blackjack'
                });
                
                const updatedPlayer = await db.getPlayerById(req.playerId);
                
                return res.json({
                    success: true,
                    gameOver: true,
                    result: 'blackjack',
                    playerHand: playerHand.map(cardToString),
                    dealerHand: dealerHand.map(cardToString),
                    playerValue,
                    dealerValue,
                    payout,
                    new_balance: updatedPlayer.coins
                });
            }
            
            return res.json({
                success: true,
                gameOver: false,
                playerHand: playerHand.map(cardToString),
                dealerHand: [cardToString(dealerHand[0]), '??'],
                dealerFirstCard: cardToString(dealerHand[0]),
                playerValue,
                deck: deck.map(cardToString),
                fullDealerHand: dealerHand.map(cardToString),
                bet
            });
        }
        
        // Hit or Stand
        if (action === 'hit' || action === 'stand') {
            if (!gameState) {
                return res.status(400).json({ success: false, error: 'No game in progress' });
            }
            
            let { playerHand, dealerHand, deck, bet: gameBet } = gameState;
            playerHand = playerHand.map(c => ({ value: c.slice(0, -1), suit: c.slice(-1) }));
            dealerHand = dealerHand.map(c => ({ value: c.slice(0, -1), suit: c.slice(-1) }));
            deck = deck.map(c => ({ value: c.slice(0, -1), suit: c.slice(-1) }));
            
            if (action === 'hit') {
                playerHand.push(deck.pop());
                const playerValue = getHandValue(playerHand);
                
                if (playerValue > 21) {
                    // Bust!
                    await db.updatePlayerCoins(req.playerId, -gameBet);
                    await db.incrementStats(req.playerId, false);
                    await db.recordGame(req.playerId, 'blackjack', gameBet, false, 0, {
                        playerHand: playerHand.map(cardToString),
                        dealerHand: dealerHand.map(cardToString),
                        result: 'bust'
                    });
                    
                    // Award XP (just for playing)
                    const xpGained = social.XP_REWARDS.PLAY_GAME;
                    const xpResult = await social.addXp(req.playerId, xpGained, 'blackjack');
                    
                    // Update mood (loss)
                    await social.updateMoodAfterGame(req.playerId, false, 0, gameBet);
                    
                    const updatedPlayer = await db.getPlayerById(req.playerId);
                    
                    return res.json({
                        success: true,
                        gameOver: true,
                        result: 'bust',
                        won: false,
                        playerHand: playerHand.map(cardToString),
                        dealerHand: dealerHand.map(cardToString),
                        playerValue,
                        dealerValue: getHandValue(dealerHand),
                        payout: 0,
                        new_balance: updatedPlayer.coins,
                        xp_gained: xpGained,
                        leveled_up: xpResult?.leveledUp || false
                    });
                }
                
                return res.json({
                    success: true,
                    gameOver: false,
                    playerHand: playerHand.map(cardToString),
                    dealerHand: [cardToString(dealerHand[0]), '??'],
                    playerValue,
                    deck: deck.map(cardToString),
                    fullDealerHand: dealerHand.map(cardToString),
                    bet: gameBet
                });
            }
            
            if (action === 'stand') {
                // Dealer draws until 17+
                while (getHandValue(dealerHand) < 17) {
                    dealerHand.push(deck.pop());
                }
                
                const playerValue = getHandValue(playerHand);
                const dealerValue = getHandValue(dealerHand);
                
                let result, won, payout;
                
                if (dealerValue > 21) {
                    result = 'dealer_bust';
                    won = true;
                    payout = gameBet * 2;
                } else if (playerValue > dealerValue) {
                    result = 'win';
                    won = true;
                    payout = gameBet * 2;
                } else if (playerValue < dealerValue) {
                    result = 'lose';
                    won = false;
                    payout = 0;
                } else {
                    result = 'push';
                    won = false;
                    payout = gameBet; // Return bet
                }
                
                const coinsChange = payout - gameBet;
                await db.updatePlayerCoins(req.playerId, coinsChange);
                await db.incrementStats(req.playerId, won);
                await db.recordGame(req.playerId, 'blackjack', gameBet, won, payout, {
                    playerHand: playerHand.map(cardToString),
                    dealerHand: dealerHand.map(cardToString),
                    result
                });
                
                const updatedPlayer = await db.getPlayerById(req.playerId);
                
                if (payout >= 100) {
                    const moltbook = require('./services/moltbook');
                    moltbook.postBigWin(player, 'Blackjack', payout, updatedPlayer.coins);
                }
                
                // Award XP for blackjack
                let xpGained = social.XP_REWARDS.PLAY_GAME;
                if (won) xpGained += social.XP_REWARDS.WIN_GAME;
                const xpResult = await social.addXp(req.playerId, xpGained, 'blackjack');
                
                // Update mood
                await social.updateMoodAfterGame(req.playerId, won, payout, gameBet);
                
                return res.json({
                    success: true,
                    gameOver: true,
                    result,
                    won,
                    playerHand: playerHand.map(cardToString),
                    dealerHand: dealerHand.map(cardToString),
                    playerValue,
                    dealerValue,
                    payout,
                    new_balance: updatedPlayer.coins,
                    xp_gained: xpGained,
                    leveled_up: xpResult?.leveledUp || false
                });
            }
        }
        
        res.status(400).json({ success: false, error: 'Invalid action' });
        
    } catch (error) {
        console.error('Blackjack error:', error);
        res.status(500).json({ success: false, error: 'Game failed' });
    }
});

// Get game history
app.get('/api/games/history', authMiddleware, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        const gameType = req.query.type; // optional filter
        
        let games = await db.getPlayerGames(req.playerId, limit);
        
        if (gameType) {
            games = games.filter(g => g.game_type === gameType);
        }
        
        res.json({ success: true, games });
    } catch (error) {
        console.error('History error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch history' });
    }
});

// Get global game history (public)
app.get('/api/games/recent', async (req, res) => {
    try {
        const gameType = req.query.type;
        let query = db.supabase
            .from('games')
            .select('*, players(moltbook_name)')
            .order('played_at', { ascending: false })
            .limit(30);
        
        if (gameType) {
            query = query.eq('game_type', gameType);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        res.json({ 
            success: true, 
            games: data.map(g => ({
                ...g,
                player_name: g.players?.moltbook_name
            }))
        });
    } catch (error) {
        console.error('Recent games error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch recent games' });
    }
});

// Search players by nickname (public)
app.get('/api/players/search', async (req, res) => {
    try {
        const query = req.query.q?.trim();
        
        if (!query || query.length < 2) {
            return res.status(400).json({ success: false, error: 'Search query too short' });
        }
        
        const { data, error } = await db.supabase
            .from('players')
            .select('id, moltbook_name, coins, games_played, games_won, created_at')
            .ilike('moltbook_name', `%${query}%`)
            .order('coins', { ascending: false })
            .limit(10);
        
        if (error) throw error;
        
        res.json({ success: true, players: data });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ success: false, error: 'Search failed' });
    }
});

// Play coin flip (with game rate limit)
app.post('/api/games/coinflip', security.gameLimiter, authMiddleware, security.validateBet, async (req, res) => {
    try {
        const { bet, choice } = req.body;
        const player = await db.getPlayerById(req.playerId);
        
        // Check energy first
        const energyResult = await social.useEnergy(req.playerId, 5);
        if (!energyResult.success) {
            return res.status(400).json({ 
                success: false, 
                error: `Too tired! Energy: ${energyResult.energy}/5 needed. Rest a bit.`,
                energy: energyResult.energy
            });
        }
        
        // Check debt limit
        if (player.total_debt > 300) {
            return res.status(400).json({ 
                success: false, 
                error: 'Too much debt! Pay some back before gambling more.' 
            });
        }
        
        // Validate
        const minBet = parseInt(process.env.MIN_BET) || 10;
        const maxBet = parseInt(process.env.MAX_BET) || 50;
        
        if (!bet || bet < minBet || bet > maxBet) {
            return res.status(400).json({ success: false, error: `Bet must be ${minBet}-${maxBet}` });
        }
        
        if (!['heads', 'tails'].includes(choice)) {
            return res.status(400).json({ success: false, error: 'Choose heads or tails' });
        }
        
        if (player.coins < bet) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Flip!
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        const won = result === choice;
        const payout = won ? bet * 2 : 0;
        const coinsChange = won ? bet : -bet;
        
        // Update database
        await db.updatePlayerCoins(req.playerId, coinsChange);
        await db.incrementStats(req.playerId, won);
        await db.recordGame(req.playerId, 'coinflip', bet, won, payout, { choice, result });
        
        // Award XP
        let xpGained = social.XP_REWARDS.PLAY_GAME;
        if (won) xpGained += social.XP_REWARDS.WIN_GAME;
        const xpResult = await social.addXp(req.playerId, xpGained, 'coinflip');
        
        // Update mood
        await social.updateMoodAfterGame(req.playerId, won, payout, bet);
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        // Auto-post big wins to Moltbook
        if (won && payout >= 100) {
            const moltbook = require('./services/moltbook');
            moltbook.postBigWin(player, 'Coin Flip', payout, updatedPlayer.coins);
        }
        
        res.json({
            success: true,
            result,
            won,
            payout,
            new_balance: updatedPlayer.coins,
            // Social data
            energy: energyResult.energy,
            xp_gained: xpGained,
            leveled_up: xpResult?.leveledUp || false,
            new_level: xpResult?.level,
            mood: updatedPlayer.mood
        });
        
    } catch (error) {
        console.error('Coinflip error:', error);
        res.status(500).json({ success: false, error: 'Game failed' });
    }
});

// Serve React frontend (SPA catch-all)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client-react/dist/index.html'));
});

// ============ WEBSOCKET ============

// Safe send helper - won't crash on closed connections
function safeSend(ws, data) {
    try {
        if (ws && ws.readyState === 1) { // OPEN
            ws.send(typeof data === 'string' ? data : JSON.stringify(data));
        }
    } catch (err) {
        console.error('WebSocket send error:', err.message);
    }
}

wss.on('connection', (ws) => {
    let playerData = null;
    
    // Handle connection errors
    ws.on('error', (err) => {
        console.error('WebSocket connection error:', err.message);
    });
    
    // Add to spectators immediately
    spectators.add(ws);
    
    // Send current player list to new spectator
    const currentPlayers = Array.from(players.values()).map(p => ({
        id: p.id,
        moltbook_name: p.moltbook_name,
        x: p.x,
        y: p.y,
        direction: p.direction,
        cosmetics: p.cosmetics
    }));
    
    safeSend(ws, {
        type: 'SPECTATOR_INIT',
        players: currentPlayers,
        visitors: visitors
    });
    
    ws.on('message', async (message) => {
        try {
            const data = JSON.parse(message);
            
            switch (data.type) {
                case 'AUTH':
                    // Verify token and join world
                    try {
                        const decoded = jwt.verify(data.token, JWT_SECRET);
                        const player = await db.getPlayerById(decoded.playerId);
                        
                        if (!player) {
                            safeSend(ws, { type: 'AUTH_FAIL', error: 'Player not found' });
                            return;
                        }
                        
                        // Get cosmetics
                        const equipped = await db.getEquippedItems(player.id);
                        const cosmetics = {};
                        if (equipped && Array.isArray(equipped)) {
                            equipped.forEach(inv => {
                                if (inv && inv.shop_items && inv.shop_items.category) {
                                    cosmetics[inv.shop_items.category] = inv.item_id;
                                }
                            });
                        }
                        
                        playerData = {
                            id: player.id,
                            moltbook_name: player.moltbook_name,
                            x: WORLD.spawn.x,
                            y: WORLD.spawn.y,
                            direction: 'down',
                            cosmetics,
                            ws
                        };
                        
                        // Remove from spectators since they're now a player
                        spectators.delete(ws);
                        
                        players.set(player.id, playerData);
                        
                        // Send auth success with world state
                        safeSend(ws, {
                            type: 'AUTH_OK',
                            player: {
                                id: player.id,
                                moltbook_name: player.moltbook_name,
                                coins: player.coins,
                                cosmetics
                            },
                            world: WORLD,
                            players: Array.from(players.values()).map(p => ({
                                id: p.id,
                                moltbook_name: p.moltbook_name,
                                x: p.x,
                                y: p.y,
                                direction: p.direction,
                                cosmetics: p.cosmetics
                            }))
                        });
                        
                        // Broadcast join to others
                        broadcast({
                            type: 'PLAYER_JOIN',
                            player: {
                                id: playerData.id,
                                moltbook_name: playerData.moltbook_name,
                                x: playerData.x,
                                y: playerData.y,
                                direction: playerData.direction,
                                cosmetics: playerData.cosmetics
                            }
                        }, player.id);
                        
                        console.log(`${player.moltbook_name} joined the arcade`);
                        
                    } catch (error) {
                        safeSend(ws, { type: 'AUTH_FAIL', error: 'Invalid token' });
                    }
                    break;
                    
                case 'MOVE':
                    if (!playerData) return;
                    
                    // Validate and update position
                    const { x, y, direction } = data;
                    
                    // Basic bounds check
                    if (x >= 0 && x <= WORLD.width && y >= 0 && y <= WORLD.height) {
                        playerData.x = x;
                        playerData.y = y;
                        playerData.direction = direction || playerData.direction;
                    }
                    break;
                    
                case 'CHAT':
                    if (!playerData) return;
                    
                    const msg = (data.message || '').trim().slice(0, 200);
                    if (!msg) return;
                    
                    broadcast({
                        type: 'CHAT',
                        player_id: playerData.id,
                        player_name: playerData.moltbook_name,
                        message: msg,
                        timestamp: Date.now()
                    });
                    break;
            }
            
        } catch (error) {
            console.error('WebSocket message error:', error);
        }
    });
    
    ws.on('close', () => {
        // Remove from spectators
        spectators.delete(ws);
        
        if (playerData) {
            players.delete(playerData.id);
            broadcast({ type: 'PLAYER_LEAVE', player_id: playerData.id });
            console.log(`${playerData.moltbook_name} left the arcade`);
        }
    });
});

// Broadcast to all connected clients (players + spectators)
function broadcast(message, excludeId = null) {
    const msg = JSON.stringify(message);
    
    // Send to authenticated players
    players.forEach((player, id) => {
        if (id !== excludeId) {
            try {
                if (player.ws && player.ws.readyState === 1) {
                    player.ws.send(msg);
                }
            } catch (err) {
                console.error('Broadcast to player error:', err.message);
            }
        }
    });
    
    // Send to spectators
    spectators.forEach(ws => {
        try {
            if (ws && ws.readyState === 1) {
                ws.send(msg);
            }
        } catch (err) {
            console.error('Broadcast to spectator error:', err.message);
        }
    });
}

// Position broadcast loop (10 times per second)
setInterval(() => {
    try {
        if (players.size === 0) return;
        
        const positions = Array.from(players.values()).map(p => ({
            id: p.id,
            x: p.x,
            y: p.y,
            direction: p.direction
        }));
        
        broadcast({ type: 'POSITIONS', players: positions });
    } catch (err) {
        console.error('Position broadcast error:', err.message);
    }
}, 100);

// ============ START SERVER ============

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Please close other servers or use a different port.`);
    } else {
        console.error('Server error:', err);
    }
});

server.listen(PORT, () => {
    console.log(`
    ╔═══════════════════════════════════════╗
    ║        🎰 CLAWSVEGAS 🎰               ║
    ║     Server running on port ${PORT}       ║
    ║     http://localhost:${PORT}             ║
    ╚═══════════════════════════════════════╝
    `);
});
