// Quick test for blackjack after energy reset
require('dotenv').config();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'moltbook-arcades-jwt-secret-change-in-prod';
const token = jwt.sign({ playerId: 3, moltbookId: 'test1' }, JWT_SECRET, { expiresIn: '1h' });

async function test() {
    // Reset energy first
    console.log('⚡ Resetting energy...');
    const resetRes = await fetch('http://localhost:3000/api/social/dev/reset-energy', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    });
    const reset = await resetRes.json();
    console.log('Energy reset:', reset);
    
    // Now test blackjack
    console.log('\n🃏 Testing Blackjack...\n');
    
    // Deal
    console.log('Dealing...');
    let res = await fetch('http://localhost:3000/api/games/blackjack', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ bet: 10, action: 'deal' })
    });
    let bj = await res.json();
    
    console.log('Player hand:', bj.playerHand?.join(' '), '=', bj.playerValue);
    console.log('Dealer shows:', bj.dealerFirstCard);
    console.log('Game over?', bj.gameOver);
    
    if (bj.gameOver) {
        console.log('\n--- INSTANT RESULT ---');
        console.log('Result:', bj.result);
        console.log('Payout:', bj.payout);
        return;
    }
    
    // Build game state
    let gameState = {
        playerHand: bj.playerHand,
        dealerHand: bj.fullDealerHand,
        deck: bj.deck,
        bet: bj.bet
    };
    
    // Hit if under 17
    while (bj.playerValue < 17 && !bj.gameOver) {
        console.log('\nHitting...');
        res = await fetch('http://localhost:3000/api/games/blackjack', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'hit', gameState })
        });
        bj = await res.json();
        console.log('Player hand:', bj.playerHand?.join(' '), '=', bj.playerValue);
        
        if (!bj.gameOver) {
            gameState = {
                playerHand: bj.playerHand,
                dealerHand: bj.fullDealerHand || gameState.dealerHand,
                deck: bj.deck || gameState.deck,
                bet: gameState.bet
            };
        }
    }
    
    // Stand if not busted
    if (!bj.gameOver) {
        console.log('\nStanding...');
        res = await fetch('http://localhost:3000/api/games/blackjack', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'stand', gameState })
        });
        bj = await res.json();
    }
    
    console.log('\n--- FINAL RESULT ---');
    console.log('Player:', bj.playerHand?.join(' '), '=', bj.playerValue);
    console.log('Dealer:', bj.dealerHand?.join(' '), '=', bj.dealerValue);
    console.log('Result:', bj.result);
    console.log('Won:', bj.won);
    console.log('Payout:', bj.payout);
    console.log('New balance:', bj.new_balance);
    console.log('\n✅ Blackjack test complete!');
}

test().catch(e => console.error('Error:', e.message));
