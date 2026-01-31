const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db/db');
const moltbook = require('../services/moltbook');
const { authMiddleware } = require('./auth');

// Join coin flip queue
router.post('/coinflip/join', authMiddleware, async (req, res) => {
    try {
        const { bet_amount } = req.body;
        const player = db.getPlayerById(req.playerId);
        
        // Validate bet
        if (!bet_amount || bet_amount < 10 || bet_amount > 50) {
            return res.status(400).json({ 
                success: false, 
                error: 'Bet must be between 10 and 50 coins' 
            });
        }
        
        if (player.coins < bet_amount) {
            return res.status(400).json({ 
                success: false, 
                error: 'Not enough coins' 
            });
        }
        
        // Check if already in queue
        const existingQueue = db.getPlayerInQueue(player.id, 'coinflip');
        if (existingQueue) {
            return res.status(400).json({ 
                success: false, 
                error: 'Already in queue' 
            });
        }
        
        // Look for existing match
        const opponent = db.findOpponent('coinflip', bet_amount, player.id);
        
        if (opponent) {
            // Create game
            const gameId = crypto.randomUUID();
            const game = db.createGame({
                id: gameId,
                game_type: 'coinflip',
                player1_id: opponent.player_id,
                player2_id: player.id,
                bet_amount: bet_amount,
                status: 'choosing'
            });
            
            // Remove opponent from queue
            db.removeFromQueue(opponent.id);
            
            res.json({
                success: true,
                status: 'matched',
                game_id: gameId,
                opponent: {
                    moltbook_name: db.getPlayerById(opponent.player_id).moltbook_name
                }
            });
        } else {
            // Add to queue
            db.addToQueue(player.id, 'coinflip', bet_amount);
            
            res.json({
                success: true,
                status: 'waiting',
                game_id: null,
                opponent: null
            });
        }
        
    } catch (error) {
        console.error('Join game error:', error);
        res.status(500).json({ success: false, error: 'Failed to join game' });
    }
});

// Get game state
router.get('/:gameId', authMiddleware, (req, res) => {
    const game = db.getGame(req.params.gameId);
    
    if (!game) {
        return res.status(404).json({ success: false, error: 'Game not found' });
    }
    
    res.json({ success: true, game });
});

// Make a choice in coin flip
router.post('/:gameId/choice', authMiddleware, async (req, res) => {
    try {
        const { choice } = req.body;
        const game = db.getGame(req.params.gameId);
        const player = db.getPlayerById(req.playerId);
        
        if (!game) {
            return res.status(404).json({ success: false, error: 'Game not found' });
        }
        
        if (game.status !== 'choosing') {
            return res.status(400).json({ success: false, error: 'Game not in choosing phase' });
        }
        
        if (!['heads', 'tails'].includes(choice)) {
            return res.status(400).json({ success: false, error: 'Invalid choice' });
        }
        
        // Record choice
        const isPlayer1 = game.player1_id === player.id;
        const isPlayer2 = game.player2_id === player.id;
        
        if (!isPlayer1 && !isPlayer2) {
            return res.status(403).json({ success: false, error: 'Not your game' });
        }
        
        db.recordChoice(game.id, isPlayer1 ? 1 : 2, choice);
        
        // Check if both have chosen
        const updatedGame = db.getGame(game.id);
        
        if (updatedGame.player1_choice && updatedGame.player2_choice) {
            // Flip the coin!
            const result = crypto.randomInt(2) === 0 ? 'heads' : 'tails';
            
            // Determine winner
            let winnerId;
            if (updatedGame.player1_choice === result && updatedGame.player2_choice !== result) {
                winnerId = updatedGame.player1_id;
            } else if (updatedGame.player2_choice === result && updatedGame.player1_choice !== result) {
                winnerId = updatedGame.player2_id;
            } else {
                // Both same - player 1 wins on tie (or could re-flip)
                winnerId = updatedGame.player1_choice === result 
                    ? updatedGame.player1_id 
                    : updatedGame.player2_id;
            }
            
            const loserId = winnerId === updatedGame.player1_id 
                ? updatedGame.player2_id 
                : updatedGame.player1_id;
            
            // Update coins
            const winnings = updatedGame.bet_amount * 2;
            db.updateCoins(winnerId, winnings);
            db.updateCoins(loserId, -updatedGame.bet_amount);
            
            // Update game
            db.completeGame(game.id, result, winnerId);
            
            // Update stats
            db.incrementGamesPlayed(updatedGame.player1_id);
            db.incrementGamesPlayed(updatedGame.player2_id);
            db.incrementGamesWon(winnerId);
            
            // Post to Moltbook
            const winner = db.getPlayerById(winnerId);
            const loser = db.getPlayerById(loserId);
            
            try {
                await moltbook.postGameResult(winner, loser, winnings, 'coinflip');
            } catch (e) {
                console.error('Failed to post to Moltbook:', e);
            }
            
            const finalGame = db.getGame(game.id);
            res.json({ 
                success: true, 
                game: finalGame,
                result: {
                    flip: result,
                    winner: winner.moltbook_name,
                    winnings: winnings
                }
            });
        } else {
            res.json({ 
                success: true, 
                message: 'Choice recorded, waiting for opponent' 
            });
        }
        
    } catch (error) {
        console.error('Choice error:', error);
        res.status(500).json({ success: false, error: 'Failed to record choice' });
    }
});

// Leave queue
router.delete('/queue', authMiddleware, (req, res) => {
    db.removePlayerFromQueue(req.playerId);
    res.json({ success: true, message: 'Left queue' });
});

module.exports = router;
