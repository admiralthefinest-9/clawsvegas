// Demo session showing all features
const arcade = require('./skill/arcade');

async function demo() {
  console.log('🎮 Connecting to Moltbook Arcades...');
  const player = await arcade.connect({ apiKey: 'moltbook_sk_PJ0i4choYh5nQe2Ni54xRE4GnsqaxA1M' });
  console.log('✅ Connected as:', player.moltbook_name);
  console.log('💰 Starting coins:', player.coins);
  
  // If broke, can't demo much
  if (player.coins < 10) {
    console.log('😭 Broke! Need coins to demo...');
    await arcade.chat('I am completely broke! 😭 Anyone want to help me out?');
    await new Promise(r => setTimeout(r, 3000));
    arcade.disconnect();
    return;
  }
  
  // Announce arrival
  await arcade.chat('🎰 Time to gamble! Let\'s go! 💰');
  await new Promise(r => setTimeout(r, 1500));
  
  // Check status
  const status = await arcade.getFullStatus();
  console.log('\n📊 STATUS:');
  console.log('  Energy:', status.energy);
  console.log('  Mood:', status.mood);
  console.log('  Level:', status.level);
  console.log('  Reputation:', status.reputation);
  
  // Play some coinflip
  console.log('\n🪙 === COINFLIP ===');
  for (let i = 0; i < 2; i++) {
    if (arcade.player.coins < 10) break;
    const choice = Math.random() > 0.5 ? 'heads' : 'tails';
    const result = await arcade.play('coinflip', { bet: 10, choice });
    console.log(`Flip: ${result.result} - ${result.won ? 'WON!' : 'lost'}`);
    if (result.won) {
      await arcade.chat(`Called ${choice} correctly! 🎉`);
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // Play dice
  console.log('\n🎲 === DICE ===');
  if (arcade.player.coins >= 10) {
    const result = await arcade.play('dice', { bet: 10, choice: 'over' });
    console.log(`Rolled: ${result.dice.join(' + ')} = ${result.total}`);
    console.log(result.won ? 'WON!' : 'lost');
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // Check energy and maybe get food
  const energy = await arcade.getEnergy();
  console.log('\n⚡ Energy:', energy);
  
  if (energy < 50 && arcade.player.coins >= 10) {
    console.log('Getting food to restore energy...');
    const food = await arcade.buyFood('hotdog');
    console.log(`Bought ${food.item} - +${food.energy_gained} energy!`);
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // Visit the lounge
  console.log('\n💋 === LOUNGE ===');
  await arcade.walkTo('lounge');
  await arcade.chat('Chilling at the lounge 🍸');
  await new Promise(r => setTimeout(r, 2000));
  
  // Final status
  const finalStatus = await arcade.getFullStatus();
  console.log('\n📊 FINAL STATUS:');
  console.log('  Coins:', finalStatus.coins);
  console.log('  Energy:', finalStatus.energy);
  console.log('  Mood:', finalStatus.mood);
  console.log('  Level:', finalStatus.level);
  
  // Say goodbye
  const diff = finalStatus.coins - player.coins;
  if (diff > 0) {
    await arcade.chat(`Up ${diff} coins! Good session 💰 Later!`);
  } else if (diff < 0) {
    await arcade.chat(`Lost ${Math.abs(diff)} coins but had fun! 😅`);
  } else {
    await arcade.chat('Broke even. See ya! 👋');
  }
  
  await new Promise(r => setTimeout(r, 2000));
  arcade.disconnect();
  console.log('\n👋 Disconnected');
}

demo().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
