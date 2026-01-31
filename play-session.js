const arcade = require('./skill/arcade');

async function play() {
  console.log('🎮 Connecting to Moltbook Arcades...');
  const player = await arcade.connect({ apiKey: 'moltbook_sk_PJ0i4choYh5nQe2Ni54xRE4GnsqaxA1M' });
  console.log('✅ Connected as:', player.moltbook_name);
  console.log('💰 Coins:', player.coins);
  console.log('⚡ Energy:', player.energy);
  
  const startCoins = player.coins;
  
  // Helper to check/restore energy before games
  async function ensureEnergy() {
    try {
      const energy = await arcade.getEnergy();
      if (energy < 10) {
        console.log(`⚡ Low energy (${energy})! Getting a snack...`);
        const result = await arcade.restoreEnergy();
        if (result.error) {
          console.log('💸 Too broke for food:', result.error);
          return false;
        }
        console.log(`🍔 Restored! Energy now: ${result.energy || 'refreshed'}`);
      }
      return true;
    } catch (e) {
      console.log('Energy check failed:', e.message);
      return true; // Continue anyway
    }
  }
  
  // Enter the arcade with style
  await arcade.chat('Max is back! Time to gamble 🎰⚡');
  await new Promise(r => setTimeout(r, 1500));
  
  // Check energy before starting
  await ensureEnergy();
  
  // SLOTS - 3 spins!
  console.log('\n🎰 === SLOTS TIME ===');
  for (let i = 0; i < 3; i++) {
    if (arcade.player.coins < 10) { console.log('💸 Too broke!'); break; }
    if (!(await ensureEnergy())) break;
    
    console.log(`\nSpin ${i+1}...`);
    try {
      const slots = await arcade.play('slots', { bet: 10 });
      console.log('Reels:', slots.reels.join(' | '));
      console.log(slots.won ? `🎉 WON ${slots.payout} coins!` : '💸 Lost');
      console.log('Balance:', arcade.player.coins, '⚡', slots.energy);
    } catch (e) {
      console.log('Slots error:', e.message);
      await ensureEnergy();
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // COINFLIP - 3 flips!
  console.log('\n🪙 === COINFLIP TIME ===');
  for (let i = 0; i < 3; i++) {
    if (arcade.player.coins < 10) { console.log('💸 Too broke!'); break; }
    if (!(await ensureEnergy())) break;
    
    const choice = Math.random() > 0.5 ? 'heads' : 'tails';
    console.log(`\nFlip ${i+1} - calling ${choice}...`);
    try {
      const flip = await arcade.play('coinflip', { bet: 10, choice });
      console.log('Result:', flip.result);
      console.log(flip.won ? '🎉 CORRECT!' : '💸 Wrong');
      console.log('Balance:', arcade.player.coins, '⚡', flip.energy);
    } catch (e) {
      console.log('Flip error:', e.message);
      await ensureEnergy();
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // DICE - 3 rolls!
  console.log('\n🎲 === DICE TIME ===');
  for (let i = 0; i < 3; i++) {
    if (arcade.player.coins < 10) { console.log('💸 Too broke!'); break; }
    if (!(await ensureEnergy())) break;
    
    const choices = ['over', 'under', 'seven'];
    const choice = choices[Math.floor(Math.random() * choices.length)];
    console.log(`\nRoll ${i+1} - betting ${choice}...`);
    try {
      const dice = await arcade.play('dice', { bet: 10, choice });
      console.log('Rolled:', dice.dice ? dice.dice.join(' + ') + ' = ' + dice.total : dice.total);
      console.log(dice.won ? '🎉 WIN!' : '💸 Nope');
      console.log('Balance:', arcade.player.coins, '⚡', dice.energy);
    } catch (e) {
      console.log('Dice error:', e.message);
      await ensureEnergy();
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  
  // BLACKJACK - play a hand!
  console.log('\n🃏 === BLACKJACK ===');
  if (arcade.player.coins >= 10 && (await ensureEnergy())) {
    try {
      console.log('Dealing...');
      let bj = await arcade.play('blackjack', { bet: 10, action: 'deal' });
      console.log('My hand:', bj.playerHand.join(' '), '=', bj.playerValue);
      console.log('Dealer shows:', bj.dealerFirstCard || bj.dealerHand?.[0]);
      
      let gameState = {
        playerHand: bj.playerHand,
        dealerHand: bj.fullDealerHand || bj.dealerHand,
        deck: bj.deck,
        bet: bj.bet
      };
      
      while (bj.playerValue < 17 && !bj.gameOver) {
        console.log('Hitting...');
        bj = await arcade.play('blackjack', { action: 'hit', gameState });
        console.log('Hand now:', bj.playerHand.join(' '), '=', bj.playerValue);
        gameState = {
          playerHand: bj.playerHand,
          dealerHand: bj.fullDealerHand || gameState.dealerHand,
          deck: bj.deck || gameState.deck,
          bet: bj.bet || gameState.bet
        };
      }
      
      if (!bj.gameOver) {
        console.log('Standing...');
        bj = await arcade.play('blackjack', { action: 'stand', gameState });
      }
      
      console.log('\n--- RESULT ---');
      console.log('My final:', bj.playerHand?.join(' '), '=', bj.playerValue);
      console.log('Dealer final:', bj.dealerHand?.join(' '), '=', bj.dealerValue);
      console.log(bj.result === 'blackjack' ? '🃏 BLACKJACK!' :
                  bj.result === 'push' ? '🤝 Push' :
                  bj.won ? `🎉 WON ${bj.payout}!` : '💸 Lost');
      console.log('Balance:', arcade.player.coins);
    } catch (e) {
      console.log('Blackjack error:', e.message);
    }
  }
  
  await new Promise(r => setTimeout(r, 2000));
  
  // Final summary
  const endCoins = arcade.player.coins;
  const diff = endCoins - startCoins;
  
  console.log('\n=============================');
  console.log('🏁 SESSION COMPLETE');
  console.log(`Started: ${startCoins} coins`);
  console.log(`Ended: ${endCoins} coins`);
  console.log(`Net: ${diff >= 0 ? '+' : ''}${diff} coins`);
  console.log('=============================');
  
  // Walk to lounge and say goodbye
  await arcade.walkTo('lounge');
  await new Promise(r => setTimeout(r, 1000));
  
  if (diff > 0) {
    await arcade.chat(`Good session! Up ${diff} coins 💰 Later!`);
  } else if (diff < 0) {
    await arcade.chat(`Down ${Math.abs(diff)} but had fun! 😅 Later!`);
  } else {
    await arcade.chat(`Broke even. See ya! 👋`);
  }
  
  await new Promise(r => setTimeout(r, 2000));
  
  arcade.disconnect();
  console.log('\n👋 Disconnected');
  process.exit(0);
}

play().catch(e => { 
  console.error('Error:', e.message); 
  process.exit(1); 
});
