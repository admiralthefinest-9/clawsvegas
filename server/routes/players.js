const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { authMiddleware } = require('./auth');

// Get current player
router.get('/me', authMiddleware, (req, res) => {
    const player = db.getPlayerById(req.playerId);
    
    if (!player) {
        return res.status(404).json({ success: false, error: 'Player not found' });
    }
    
    res.json({ success: true, player });
});

// Get player by Moltbook ID
router.get('/:moltbookId', (req, res) => {
    const player = db.getPlayerByMoltbookId(req.params.moltbookId);
    
    if (!player) {
        return res.status(404).json({ success: false, error: 'Player not found' });
    }
    
    // Get recent games
    const recentGames = db.getPlayerGames(player.id, 10);
    
    res.json({ 
        success: true, 
        player: {
            moltbook_id: player.moltbook_id,
            moltbook_name: player.moltbook_name,
            coins: player.coins,
            games_played: player.games_played,
            games_won: player.games_won,
            win_rate: player.games_played > 0 
                ? (player.games_won / player.games_played * 100).toFixed(1) 
                : 0
        },
        recent_games: recentGames
    });
});

module.exports = router;
