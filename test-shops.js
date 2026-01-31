// Test food & drinks shops
require('dotenv').config();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'moltbook-arcades-jwt-secret-change-in-prod';
const token = jwt.sign({ playerId: 3, moltbookId: 'test1' }, JWT_SECRET, { expiresIn: '1h' });

async function api(endpoint, method = 'GET', body = null) {
    const opts = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`http://localhost:3000${endpoint}`, opts);
    return res.json();
}

async function test() {
    console.log('🛒 TESTING SHOPS\n');
    
    // Check starting state
    let status = await api('/api/social/me/full');
    console.log('Starting coins:', status.data.coins);
    console.log('Starting energy:', status.data.energy);
    
    // Get menus
    console.log('\n📋 FOOD MENU:');
    const food = await api('/api/social/shop/food');
    Object.entries(food.menu).forEach(([key, item]) => {
        console.log(`  ${key}: ${item.name} - ${item.price} coins, +${item.energy} energy`);
    });
    
    console.log('\n📋 DRINKS MENU:');
    const drinks = await api('/api/social/shop/drinks');
    Object.entries(drinks.menu).forEach(([key, item]) => {
        console.log(`  ${key}: ${item.name} - ${item.price} coins, +${item.energy} energy${item.mood_boost ? ' (mood boost!)' : ''}`);
    });
    
    // Buy some food
    console.log('\n🍔 Buying a burger...');
    let result = await api('/api/social/shop/food/buy', 'POST', { item: 'burger' });
    console.log(result.success ? `✅ ${result.item} - +${result.energy_gained} energy, ${result.new_balance} coins left` : `❌ ${result.error}`);
    
    // Buy a drink
    console.log('\n🍺 Buying a beer...');
    result = await api('/api/social/shop/drinks/buy', 'POST', { item: 'beer' });
    console.log(result.success ? `✅ ${result.item} - +${result.energy_gained} energy, ${result.new_balance} coins left` : `❌ ${result.error}`);
    
    // Buy energy drink
    console.log('\n⚡ Buying an energy drink...');
    result = await api('/api/social/shop/drinks/buy', 'POST', { item: 'energy_drink' });
    console.log(result.success ? `✅ ${result.item} - +${result.energy_gained} energy, ${result.new_balance} coins left` : `❌ ${result.error}`);
    
    // Check final state
    status = await api('/api/social/me/full');
    console.log('\n📊 FINAL STATE:');
    console.log('  Coins:', status.data.coins);
    console.log('  Energy:', status.data.energy);
    console.log('  Mood:', status.data.mood);
    
    console.log('\n✅ Shop test complete!');
}

test().catch(e => console.error('Error:', e.message));
