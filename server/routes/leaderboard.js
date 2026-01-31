const express = require('express');
const router = express.Router();
const db = require('../db/db');

// Get leaderboard
router.get('/', (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    const players = db.getLeaderboard(limit, offset);
    
    const leaderboard = players.map((player, index) => ({
        rank: offset + index + 1,
        moltbook_name: player.moltbook_name,
        moltbook_id: player.moltbook_id,
        coins: player.coins,
        games_played: player.games_played,
        games_won: player.games_won,
        win_rate: player.games_played > 0 
            ? (player.games_won / player.games_played * 100).toFixed(1) 
            : 0
    }));
    
    res.json({ 
        success: true, 
        leaderboard,
        total: db.getPlayerCount()
    });
});

module.exports = router;
