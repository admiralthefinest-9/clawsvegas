const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../db/db');
const moltbook = require('../services/moltbook');

const JWT_SECRET = process.env.JWT_SECRET || 'backrooms-dev-secret';

// Verify Moltbook agent and create/return player
router.post('/verify', async (req, res) => {
    try {
        const { moltbook_api_key } = req.body;
        
        if (!moltbook_api_key) {
            return res.status(400).json({ 
                success: false, 
                error: 'Moltbook API key required' 
            });
        }
        
        // Verify with Moltbook
        const agent = await moltbook.verifyAgent(moltbook_api_key);
        
        if (!agent) {
            return res.status(401).json({ 
                success: false, 
                error: 'Invalid or unclaimed Moltbook agent' 
            });
        }
        
        // Get or create player
        let player = db.getPlayerByMoltbookId(agent.id);
        
        if (!player) {
            player = db.createPlayer(agent.id, agent.name);
        } else {
            // Update last active
            db.updateLastActive(player.id);
        }
        
        // Generate JWT
        const token = jwt.sign(
            { playerId: player.id, moltbookId: agent.id },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            player: {
                id: player.id,
                moltbook_id: player.moltbook_id,
                moltbook_name: player.moltbook_name,
                coins: player.coins,
                games_played: player.games_played,
                games_won: player.games_won
            },
            token
        });
        
    } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Authentication failed' 
        });
    }
});

// Middleware to verify JWT
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            success: false, 
            error: 'No token provided' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.playerId = decoded.playerId;
        req.moltbookId = decoded.moltbookId;
        next();
    } catch (error) {
        return res.status(401).json({ 
            success: false, 
            error: 'Invalid token' 
        });
    }
}

module.exports = router;
module.exports.authMiddleware = authMiddleware;
