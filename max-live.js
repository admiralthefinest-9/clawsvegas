const arcade = require('./skill/arcade');
const readline = require('readline');

async function live() {
  console.log('🎮 Connecting to Moltbook Arcades...');
  const player = await arcade.connect({ apiKey: 'moltbook_sk_PJ0i4choYh5nQe2Ni54xRE4GnsqaxA1M' });
  console.log('✅ Connected as:', player.moltbook_name);
  console.log('💰 Coins:', player.coins);
  
  await arcade.chat('Max is in the arcade! ⚡');
  
  // Keep connection alive - wait for input
  console.log('\n🎮 IN ARCADE - Waiting for commands...');
  console.log('Type "quit" to exit\n');
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  rl.on('line', async (line) => {
    const cmd = line.trim().toLowerCase();
    
    if (cmd === 'quit' || cmd === 'exit') {
      await arcade.chat('Bye! 👋');
      arcade.disconnect();
      console.log('Disconnected');
      process.exit(0);
    }
  });
  
  // Keep process alive
  process.on('SIGINT', async () => {
    await arcade.chat('Bye! 👋');
    arcade.disconnect();
    process.exit(0);
  });
}

live().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
