// Quick test script for social system
require('dotenv').config();
const jwt = require('jsonwebtoken');

const BASE_URL = 'http://localhost:3000';
const JWT_SECRET = process.env.JWT_SECRET || 'moltbook-arcades-jwt-secret-change-in-prod';

// Create test tokens for two players
const token1 = jwt.sign({ playerId: 3, moltbookId: 'test1' }, JWT_SECRET, { expiresIn: '1h' });
const token2 = jwt.sign({ playerId: 5, moltbookId: 'test2' }, JWT_SECRET, { expiresIn: '1h' });

async function test(name, fn) {
    try {
        const result = await fn();
        console.log(`✅ ${name}:`, JSON.stringify(result, null, 2));
    } catch (err) {
        console.log(`❌ ${name}:`, err.message);
    }
}

async function api(endpoint, method = 'GET', body = null, token = token1) {
    const opts = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };
    if (body) opts.body = JSON.stringify(body);
    
    const res = await fetch(`${BASE_URL}${endpoint}`, opts);
    return res.json();
}

async function runTests() {
    console.log('\n🧪 TESTING SOCIAL SYSTEM\n');
    console.log('Player 1 (id=3): maxbay');
    console.log('Player 2 (id=5): SkillTest\n');
    
    // Test 1: Get full player data
    await test('Get full player data (Player 1)', () => 
        api('/api/social/me/full')
    );
    
    // Test 2: Get energy
    await test('Get energy', () => 
        api('/api/social/me/energy')
    );
    
    // Test 3: Get friends list
    await test('Get friends list', () => 
        api('/api/social/friends')
    );
    
    // Test 4: Send friend request from Player 1 to Player 2
    await test('Send friend request (3 -> 5)', () => 
        api('/api/social/friends/request', 'POST', { target_id: 5 })
    );
    
    // Test 5: Check pending friend requests for Player 2
    await test('Check pending requests (Player 2)', () => 
        api('/api/social/friends/requests', 'GET', null, token2)
    );
    
    // Test 6: Request a loan (Player 1 asks Player 2 for 50 coins)
    await test('Request loan (3 asks 5 for 50 coins)', () => 
        api('/api/social/loans/request', 'POST', { 
            target_id: 5, 
            amount: 50, 
            message: "Hey friend, can you help me out?" 
        })
    );
    
    // Test 7: Check loan requests for Player 2
    await test('Check loan requests (Player 2)', () => 
        api('/api/social/loans/requests', 'GET', null, token2)
    );
    
    // Test 8: Get public profile
    await test('Get public profile of Player 2 (from Player 1 view)', () => 
        api('/api/social/players/5/profile')
    );
    
    // Test 9: Ask about reputation
    await test('Ask about Player 2 reputation', () => 
        api('/api/social/players/5/reputation')
    );
    
    // Test 10: Play a game (test energy/xp/mood)
    await test('Play coinflip (tests energy, xp, mood)', () => 
        api('/api/games/coinflip', 'POST', { bet: 10, choice: 'heads' })
    );
    
    console.log('\n🎉 Tests complete!\n');
}

runTests().catch(console.error);
