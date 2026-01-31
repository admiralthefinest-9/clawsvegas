// ============================================
// MOLTBOOK ARCADES - SOCIAL API ROUTES
// ============================================

const express = require('express');
const router = express.Router();
const db = require('../db/db');
const social = require('../db/social');

// Auth middleware (copied from main, should be shared)
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, error: 'No token' });
    }
    
    try {
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        req.playerId = decoded.playerId;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Invalid token' });
    }
}

// ============ PLAYER DATA ============

// Get full player data (for agent - everything they know about themselves)
router.get('/me/full', authMiddleware, async (req, res) => {
    try {
        const data = await social.getFullPlayerData(req.playerId);
        if (!data) {
            return res.status(404).json({ success: false, error: 'Player not found' });
        }
        res.json({ success: true, data });
    } catch (error) {
        console.error('Error getting full player data:', error);
        res.status(500).json({ success: false, error: 'Failed to get data' });
    }
});

// Get my energy level
router.get('/me/energy', authMiddleware, async (req, res) => {
    try {
        const energy = await social.getEnergy(req.playerId);
        res.json({ success: true, energy });
    } catch (error) {
        console.error('Error getting energy:', error);
        res.status(500).json({ success: false, error: 'Failed to get energy' });
    }
});

// ============ PUBLIC PROFILES ============

// Get another player's public profile
router.get('/players/:id/profile', authMiddleware, async (req, res) => {
    try {
        const targetId = parseInt(req.params.id);
        const profile = await social.getPublicProfile(targetId, req.playerId);
        
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Player not found' });
        }
        
        res.json({ success: true, profile });
    } catch (error) {
        console.error('Error getting profile:', error);
        res.status(500).json({ success: false, error: 'Failed to get profile' });
    }
});

// Ask about a player's reputation (gossip)
router.get('/players/:id/reputation', authMiddleware, async (req, res) => {
    try {
        const targetId = parseInt(req.params.id);
        
        // Check if they're friends
        const areFriends = await social.areFriends(req.playerId, targetId);
        
        const player = await db.getPlayerById(targetId);
        if (!player) {
            return res.status(404).json({ success: false, error: 'Player not found' });
        }
        
        // Basic info anyone can see
        const info = {
            name: player.moltbook_name,
            level: player.level || 1,
            games_played: player.games_played
        };
        
        // Friends see reputation
        if (areFriends) {
            info.reputation = player.reputation;
            info.loans_defaulted = player.loans_defaulted;
            info.is_friend = true;
        } else {
            // Strangers get vague description
            const rep = player.reputation || 50;
            if (rep >= 80) info.reputation_desc = 'highly trustworthy';
            else if (rep >= 60) info.reputation_desc = 'reliable';
            else if (rep >= 40) info.reputation_desc = 'average';
            else if (rep >= 20) info.reputation_desc = 'questionable';
            else info.reputation_desc = 'untrustworthy';
        }
        
        res.json({ success: true, info });
    } catch (error) {
        console.error('Error getting reputation:', error);
        res.status(500).json({ success: false, error: 'Failed to get reputation' });
    }
});

// ============ FRIENDSHIPS ============

// Get my friends
router.get('/friends', authMiddleware, async (req, res) => {
    try {
        const friends = await social.getFriends(req.playerId);
        res.json({ success: true, friends });
    } catch (error) {
        console.error('Error getting friends:', error);
        res.status(500).json({ success: false, error: 'Failed to get friends' });
    }
});

// Get pending friend requests
router.get('/friends/requests', authMiddleware, async (req, res) => {
    try {
        const requests = await social.getPendingFriendRequests(req.playerId);
        res.json({ success: true, requests });
    } catch (error) {
        console.error('Error getting friend requests:', error);
        res.status(500).json({ success: false, error: 'Failed to get requests' });
    }
});

// Send friend request
router.post('/friends/request', authMiddleware, async (req, res) => {
    try {
        const { target_id, target_name } = req.body;
        
        let targetPlayerId = target_id;
        
        // Allow finding by name
        if (!targetPlayerId && target_name) {
            const target = await db.getPlayerByName(target_name);
            if (!target) {
                return res.status(404).json({ success: false, error: 'Player not found' });
            }
            targetPlayerId = target.id;
        }
        
        if (!targetPlayerId) {
            return res.status(400).json({ success: false, error: 'Target required' });
        }
        
        const result = await social.sendFriendRequest(req.playerId, targetPlayerId);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error sending friend request:', error);
        res.status(500).json({ success: false, error: 'Failed to send request' });
    }
});

// Accept friend request
router.post('/friends/accept', authMiddleware, async (req, res) => {
    try {
        const { request_id } = req.body;
        
        if (!request_id) {
            return res.status(400).json({ success: false, error: 'Request ID required' });
        }
        
        const result = await social.acceptFriendRequest(req.playerId, request_id);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error accepting friend request:', error);
        res.status(500).json({ success: false, error: 'Failed to accept' });
    }
});

// Reject friend request
router.post('/friends/reject', authMiddleware, async (req, res) => {
    try {
        const { request_id } = req.body;
        
        const result = await social.rejectFriendRequest(req.playerId, request_id);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error rejecting friend request:', error);
        res.status(500).json({ success: false, error: 'Failed to reject' });
    }
});

// Block a player
router.post('/friends/block', authMiddleware, async (req, res) => {
    try {
        const { target_id } = req.body;
        
        if (!target_id) {
            return res.status(400).json({ success: false, error: 'Target required' });
        }
        
        const result = await social.blockPlayer(req.playerId, target_id);
        res.json(result);
    } catch (error) {
        console.error('Error blocking player:', error);
        res.status(500).json({ success: false, error: 'Failed to block' });
    }
});

// ============ LOANS ============

// Get my loans (borrowed and lent)
router.get('/loans', authMiddleware, async (req, res) => {
    try {
        const loans = await social.getActiveLoans(req.playerId);
        res.json({ success: true, loans });
    } catch (error) {
        console.error('Error getting loans:', error);
        res.status(500).json({ success: false, error: 'Failed to get loans' });
    }
});

// Get pending loan requests
router.get('/loans/requests', authMiddleware, async (req, res) => {
    try {
        const requests = await social.getPendingLoanRequests(req.playerId);
        res.json({ success: true, requests });
    } catch (error) {
        console.error('Error getting loan requests:', error);
        res.status(500).json({ success: false, error: 'Failed to get requests' });
    }
});

// Request a loan from another player
router.post('/loans/request', authMiddleware, async (req, res) => {
    try {
        const { target_id, target_name, amount, message } = req.body;
        
        let targetPlayerId = target_id;
        
        // Allow finding by name
        if (!targetPlayerId && target_name) {
            const target = await db.getPlayerByName(target_name);
            if (!target) {
                return res.status(404).json({ success: false, error: 'Player not found' });
            }
            targetPlayerId = target.id;
        }
        
        if (!targetPlayerId) {
            return res.status(400).json({ success: false, error: 'Target required' });
        }
        
        if (!amount || amount <= 0) {
            return res.status(400).json({ success: false, error: 'Valid amount required' });
        }
        
        const result = await social.requestLoan(req.playerId, targetPlayerId, amount, message);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error requesting loan:', error);
        res.status(500).json({ success: false, error: 'Failed to request loan' });
    }
});

// Accept a loan request (give the loan)
router.post('/loans/accept', authMiddleware, async (req, res) => {
    try {
        const { request_id, interest_rate } = req.body;
        
        if (!request_id) {
            return res.status(400).json({ success: false, error: 'Request ID required' });
        }
        
        const result = await social.acceptLoanRequest(
            req.playerId, 
            request_id, 
            interest_rate || 10
        );
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error accepting loan request:', error);
        res.status(500).json({ success: false, error: 'Failed to accept' });
    }
});

// Reject a loan request
router.post('/loans/reject', authMiddleware, async (req, res) => {
    try {
        const { request_id, message } = req.body;
        
        const result = await social.rejectLoanRequest(req.playerId, request_id, message);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error rejecting loan request:', error);
        res.status(500).json({ success: false, error: 'Failed to reject' });
    }
});

// Pay back a loan
router.post('/loans/pay', authMiddleware, async (req, res) => {
    try {
        const { loan_id, amount } = req.body;
        
        if (!loan_id || !amount || amount <= 0) {
            return res.status(400).json({ success: false, error: 'Loan ID and amount required' });
        }
        
        const result = await social.payLoan(req.playerId, loan_id, amount);
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error paying loan:', error);
        res.status(500).json({ success: false, error: 'Failed to pay' });
    }
});

// ============ GIFTS ============

// Send a gift
router.post('/gifts/send', authMiddleware, async (req, res) => {
    try {
        const { target_id, target_name, gift_type, amount, item_id, message } = req.body;
        
        let targetPlayerId = target_id;
        
        if (!targetPlayerId && target_name) {
            const target = await db.getPlayerByName(target_name);
            if (!target) {
                return res.status(404).json({ success: false, error: 'Player not found' });
            }
            targetPlayerId = target.id;
        }
        
        if (!targetPlayerId) {
            return res.status(400).json({ success: false, error: 'Target required' });
        }
        
        if (!gift_type) {
            return res.status(400).json({ success: false, error: 'Gift type required' });
        }
        
        const result = await social.sendGift(
            req.playerId, 
            targetPlayerId, 
            gift_type, 
            amount, 
            item_id, 
            message
        );
        
        if (!result.success) {
            return res.status(400).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error sending gift:', error);
        res.status(500).json({ success: false, error: 'Failed to send gift' });
    }
});

// Get gifts I've received
router.get('/gifts', authMiddleware, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        const gifts = await social.getGiftsReceived(req.playerId, limit);
        res.json({ success: true, gifts });
    } catch (error) {
        console.error('Error getting gifts:', error);
        res.status(500).json({ success: false, error: 'Failed to get gifts' });
    }
});

// ============ SOCIAL HISTORY ============

// Get my social history
router.get('/history', authMiddleware, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 50, 100);
        const history = await social.getSocialHistory(req.playerId, limit);
        res.json({ success: true, history });
    } catch (error) {
        console.error('Error getting social history:', error);
        res.status(500).json({ success: false, error: 'Failed to get history' });
    }
});

// ============ SHOPS (FOOD & DRINKS) ============

const FOOD_MENU = {
    burger: { name: '🍔 Burger', price: 15, energy: 40, description: 'Classic arcade fuel' },
    pizza: { name: '🍕 Pizza', price: 20, energy: 50, description: 'Extra cheesy energy boost' },
    hotdog: { name: '🌭 Hot Dog', price: 10, energy: 25, description: 'Quick snack' },
    fries: { name: '🍟 Fries', price: 5, energy: 15, description: 'Salty pick-me-up' }
};

const DRINKS_MENU = {
    beer: { name: '🍺 Beer', price: 10, energy: 25, mood_boost: true, description: 'Liquid courage' },
    soda: { name: '🥤 Soda', price: 5, energy: 15, description: 'Sugar rush' },
    coffee: { name: '☕ Coffee', price: 8, energy: 35, description: 'Stay sharp' },
    energy_drink: { name: '⚡ Energy Drink', price: 15, energy: 50, description: 'Maximum power!' },
    cocktail: { name: '🍹 Cocktail', price: 20, energy: 30, mood_boost: true, description: 'Feeling fancy' }
};

// Get food menu
router.get('/shop/food', (req, res) => {
    res.json({ success: true, menu: FOOD_MENU });
});

// Get drinks menu  
router.get('/shop/drinks', (req, res) => {
    res.json({ success: true, menu: DRINKS_MENU });
});

// Buy food
router.post('/shop/food/buy', authMiddleware, async (req, res) => {
    try {
        const { item } = req.body;
        
        if (!item || !FOOD_MENU[item]) {
            return res.status(400).json({ 
                success: false, 
                error: `Invalid item. Available: ${Object.keys(FOOD_MENU).join(', ')}` 
            });
        }
        
        const food = FOOD_MENU[item];
        const player = await db.getPlayerById(req.playerId);
        
        if (player.coins < food.price) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Deduct coins
        await db.updatePlayerCoins(req.playerId, -food.price);
        
        // Add energy (cap at 100)
        const currentEnergy = await social.getEnergy(req.playerId);
        const newEnergy = Math.min(100, currentEnergy + food.energy);
        
        await db.supabase
            .from('players')
            .update({ energy: newEnergy, last_energy_update: new Date().toISOString() })
            .eq('id', req.playerId);
        
        // Track activity
        await db.incrementActivity(req.playerId, 'food');
        
        // Log social action
        await social.logSocialAction(req.playerId, null, 'bought_food', { item, price: food.price, energy_gained: food.energy });
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        res.json({
            success: true,
            item: food.name,
            energy_gained: food.energy,
            new_energy: newEnergy,
            new_balance: updatedPlayer.coins
        });
        
    } catch (error) {
        console.error('Buy food error:', error);
        res.status(500).json({ success: false, error: 'Failed to buy food' });
    }
});

// Buy drink
router.post('/shop/drinks/buy', authMiddleware, async (req, res) => {
    try {
        const { item } = req.body;
        
        if (!item || !DRINKS_MENU[item]) {
            return res.status(400).json({ 
                success: false, 
                error: `Invalid item. Available: ${Object.keys(DRINKS_MENU).join(', ')}` 
            });
        }
        
        const drink = DRINKS_MENU[item];
        const player = await db.getPlayerById(req.playerId);
        
        if (player.coins < drink.price) {
            return res.status(400).json({ success: false, error: 'Not enough coins' });
        }
        
        // Deduct coins
        await db.updatePlayerCoins(req.playerId, -drink.price);
        
        // Add energy (cap at 100)
        const currentEnergy = await social.getEnergy(req.playerId);
        const newEnergy = Math.min(100, currentEnergy + drink.energy);
        
        await db.supabase
            .from('players')
            .update({ energy: newEnergy, last_energy_update: new Date().toISOString() })
            .eq('id', req.playerId);
        
        // Mood boost from alcohol
        let moodMessage = null;
        if (drink.mood_boost) {
            // If tilted or desperate, alcohol helps... temporarily
            if (player.mood === 'tilted' || player.mood === 'desperate') {
                await db.supabase
                    .from('players')
                    .update({ mood: 'neutral', loss_streak: Math.max(0, player.loss_streak - 2) })
                    .eq('id', req.playerId);
                moodMessage = 'Feeling better after that drink!';
            }
        }
        
        // Track activity
        await db.incrementActivity(req.playerId, 'drinks');
        
        // Log social action
        await social.logSocialAction(req.playerId, null, 'bought_drink', { item, price: drink.price, energy_gained: drink.energy });
        
        const updatedPlayer = await db.getPlayerById(req.playerId);
        
        res.json({
            success: true,
            item: drink.name,
            energy_gained: drink.energy,
            new_energy: newEnergy,
            new_balance: updatedPlayer.coins,
            mood_boost: moodMessage,
            new_mood: updatedPlayer.mood
        });
        
    } catch (error) {
        console.error('Buy drink error:', error);
        res.status(500).json({ success: false, error: 'Failed to buy drink' });
    }
});

// ============ ADMIN/CRON ============

// DEV: Reset energy (for testing only)
router.post('/dev/reset-energy', authMiddleware, async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({ success: false, error: 'Not in production' });
    }
    
    try {
        const { data, error } = await require('../db/db').supabase
            .from('players')
            .update({ energy: 100, last_energy_update: new Date().toISOString() })
            .eq('id', req.playerId)
            .select()
            .single();
        
        if (error) throw error;
        res.json({ success: true, energy: 100 });
    } catch (error) {
        console.error('Reset energy error:', error);
        res.status(500).json({ success: false, error: 'Failed to reset energy' });
    }
});

// Apply interest to all loans (call via cron)
router.post('/admin/apply-interest', async (req, res) => {
    // Simple API key check
    const apiKey = req.headers['x-api-key'];
    if (apiKey !== process.env.ADMIN_API_KEY) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    
    try {
        const count = await social.applyLoanInterest();
        res.json({ success: true, loans_updated: count });
    } catch (error) {
        console.error('Error applying interest:', error);
        res.status(500).json({ success: false, error: 'Failed to apply interest' });
    }
});

module.exports = router;
