// Quick top-up script
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function topup() {
    // Give maxbay (player 3) 200 coins
    const { data, error } = await supabase
        .from('players')
        .update({ coins: 200, energy: 100 })
        .eq('id', 3)
        .select()
        .single();
    
    if (error) {
        console.error('Error:', error);
    } else {
        console.log('✅ Topped up:', data.moltbook_name);
        console.log('💰 Coins:', data.coins);
        console.log('⚡ Energy:', data.energy);
    }
}

topup();
