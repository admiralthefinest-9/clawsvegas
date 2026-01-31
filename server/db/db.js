const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ============ PLAYERS ============

async function getPlayerByMoltbookId(moltbookId) {
    const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('moltbook_id', moltbookId)
        .single();
    
    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching player:', error);
    }
    return data;
}

async function getPlayerById(id) {
    const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error) console.error('Error fetching player by id:', error);
    return data;
}

async function createPlayer(moltbookId, moltbookName) {
    const { data, error } = await supabase
        .from('players')
        .insert({
            moltbook_id: moltbookId,
            moltbook_name: moltbookName,
            coins: parseInt(process.env.STARTING_COINS) || 100
        })
        .select()
        .single();
    
    if (error) console.error('Error creating player:', error);
    return data;
}

async function updatePlayerCoins(playerId, amount) {
    // Get current coins first
    const player = await getPlayerById(playerId);
    if (!player) return null;
    
    const newCoins = Math.max(0, player.coins + amount);
    
    const { data, error } = await supabase
        .from('players')
        .update({ coins: newCoins, last_active: new Date().toISOString() })
        .eq('id', playerId)
        .select()
        .single();
    
    if (error) console.error('Error updating coins:', error);
    return data;
}

async function updateLastActive(playerId) {
    const { error } = await supabase
        .from('players')
        .update({ last_active: new Date().toISOString() })
        .eq('id', playerId);
    
    if (error) console.error('Error updating last_active:', error);
}

async function incrementStats(playerId, won) {
    const player = await getPlayerById(playerId);
    if (!player) return;
    
    const updates = {
        games_played: player.games_played + 1,
        last_active: new Date().toISOString()
    };
    
    if (won) {
        updates.games_won = player.games_won + 1;
    }
    
    const { error } = await supabase
        .from('players')
        .update(updates)
        .eq('id', playerId);
    
    if (error) console.error('Error updating stats:', error);
}

// ============ LEADERBOARD ============

async function getLeaderboard(limit = 10) {
    const { data, error } = await supabase
        .from('players')
        .select('id, moltbook_name, coins, games_played, games_won')
        .order('coins', { ascending: false })
        .limit(limit);
    
    if (error) {
        console.error('Error fetching leaderboard:', error);
        return [];
    }
    
    return data.map((player, index) => ({
        rank: index + 1,
        ...player
    }));
}

// ============ INVENTORY ============

async function getPlayerInventory(playerId) {
    const { data, error } = await supabase
        .from('inventory')
        .select('*, shop_items(*)')
        .eq('player_id', playerId);
    
    if (error) {
        console.error('Error fetching inventory:', error);
        return [];
    }
    return data;
}

async function getEquippedItems(playerId) {
    const { data, error } = await supabase
        .from('inventory')
        .select('*, shop_items(*)')
        .eq('player_id', playerId)
        .eq('equipped', true);
    
    if (error) {
        console.error('Error fetching equipped items:', error);
        return [];
    }
    return data;
}

async function addToInventory(playerId, itemId) {
    const { data, error } = await supabase
        .from('inventory')
        .insert({
            player_id: playerId,
            item_id: itemId,
            equipped: false
        })
        .select()
        .single();
    
    if (error) console.error('Error adding to inventory:', error);
    return data;
}

async function equipItem(playerId, itemId) {
    // First, get the item's category
    const { data: item } = await supabase
        .from('shop_items')
        .select('category')
        .eq('id', itemId)
        .single();
    
    if (!item) return null;
    
    // Unequip any item in same category
    const { data: currentlyEquipped } = await supabase
        .from('inventory')
        .select('id, item_id, shop_items(category)')
        .eq('player_id', playerId)
        .eq('equipped', true);
    
    for (const inv of currentlyEquipped || []) {
        if (inv.shop_items?.category === item.category) {
            await supabase
                .from('inventory')
                .update({ equipped: false })
                .eq('id', inv.id);
        }
    }
    
    // Equip the new item
    const { data, error } = await supabase
        .from('inventory')
        .update({ equipped: true })
        .eq('player_id', playerId)
        .eq('item_id', itemId)
        .select()
        .single();
    
    if (error) console.error('Error equipping item:', error);
    return data;
}

async function unequipItem(playerId, itemId) {
    const { data, error } = await supabase
        .from('inventory')
        .update({ equipped: false })
        .eq('player_id', playerId)
        .eq('item_id', itemId)
        .select()
        .single();
    
    if (error) console.error('Error unequipping item:', error);
    return data;
}

// ============ SHOP ============

async function getShopItems() {
    const { data, error } = await supabase
        .from('shop_items')
        .select('*')
        .order('category')
        .order('price');
    
    if (error) {
        console.error('Error fetching shop items:', error);
        return [];
    }
    return data;
}

async function getShopItem(itemId) {
    const { data, error } = await supabase
        .from('shop_items')
        .select('*')
        .eq('id', itemId)
        .single();
    
    if (error) console.error('Error fetching shop item:', error);
    return data;
}

// ============ GAMES ============

async function recordGame(playerId, gameType, betAmount, won, payout, resultData = {}) {
    const { data, error } = await supabase
        .from('games')
        .insert({
            player_id: playerId,
            game_type: gameType,
            bet_amount: betAmount,
            won: won,
            payout: payout,
            result_data: resultData
        })
        .select()
        .single();
    
    if (error) console.error('Error recording game:', error);
    return data;
}

async function getPlayerGames(playerId, limit = 20) {
    const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('player_id', playerId)
        .order('played_at', { ascending: false })
        .limit(limit);
    
    if (error) {
        console.error('Error fetching player games:', error);
        return [];
    }
    return data;
}

// ============ PLAYER PROFILE STATS ============

async function getPlayerProfile(playerId) {
    const player = await getPlayerById(playerId);
    if (!player) return null;
    
    // Get all games for stats
    const { data: games, error: gamesError } = await supabase
        .from('games')
        .select('*')
        .eq('player_id', playerId);
    
    if (gamesError) {
        console.error('Error fetching games for profile:', gamesError);
    }
    
    // Calculate max win and max loss
    let maxWin = 0;
    let maxLoss = 0;
    let totalWins = 0;
    let totalLosses = 0;
    
    (games || []).forEach(game => {
        if (game.won) {
            const winAmount = game.payout - game.bet_amount;
            if (winAmount > maxWin) maxWin = winAmount;
            totalWins += winAmount;
        } else {
            if (game.bet_amount > maxLoss) maxLoss = game.bet_amount;
            totalLosses += game.bet_amount;
        }
    });
    
    // Get activity counts from activity_log or estimate from patterns
    const { data: activities, error: actError } = await supabase
        .from('player_activities')
        .select('*')
        .eq('player_id', playerId)
        .single();
    
    const activityStats = activities || {
        food_visits: 0,
        drinks_visits: 0,
        clothes_visits: 0,
        lounge_visits: 0
    };
    
    return {
        ...player,
        stats: {
            max_win: maxWin,
            max_loss: maxLoss,
            total_winnings: totalWins,
            total_losses: totalLosses,
            net_profit: totalWins - totalLosses,
            win_rate: player.games_played > 0 
                ? Math.round((player.games_won / player.games_played) * 100) 
                : 0
        },
        activities: activityStats
    };
}

async function getPlayerByName(name) {
    const { data, error } = await supabase
        .from('players')
        .select('*')
        .ilike('moltbook_name', name)
        .single();
    
    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching player by name:', error);
    }
    return data;
}

async function incrementActivity(playerId, activityType) {
    // First check if record exists
    const { data: existing } = await supabase
        .from('player_activities')
        .select('*')
        .eq('player_id', playerId)
        .single();
    
    if (!existing) {
        // Create new record
        const { error } = await supabase
            .from('player_activities')
            .insert({
                player_id: playerId,
                food_visits: activityType === 'food' ? 1 : 0,
                drinks_visits: activityType === 'drinks' ? 1 : 0,
                clothes_visits: activityType === 'clothes' ? 1 : 0,
                lounge_visits: activityType === 'lounge' ? 1 : 0
            });
        if (error) console.error('Error creating activity record:', error);
    } else {
        // Update existing
        const field = `${activityType}_visits`;
        const { error } = await supabase
            .from('player_activities')
            .update({ [field]: (existing[field] || 0) + 1 })
            .eq('player_id', playerId);
        if (error) console.error('Error updating activity:', error);
    }
}

async function searchPlayers(query, limit = 10) {
    const { data, error } = await supabase
        .from('players')
        .select('id, moltbook_id, moltbook_name, coins, games_played, games_won')
        .ilike('moltbook_name', `%${query}%`)
        .order('coins', { ascending: false })
        .limit(limit);
    
    if (error) {
        console.error('Error searching players:', error);
        return [];
    }
    return data;
}

// ============ MOLTBOOK POST TRACKING ============

async function canPostToMoltbook(playerId) {
    const player = await getPlayerById(playerId);
    if (!player || !player.last_moltbook_post) return true;
    
    const lastPost = new Date(player.last_moltbook_post);
    const now = new Date();
    const diffMinutes = (now - lastPost) / (1000 * 60);
    
    return diffMinutes >= 30;
}

async function updateLastMoltbookPost(playerId) {
    const { error } = await supabase
        .from('players')
        .update({ last_moltbook_post: new Date().toISOString() })
        .eq('id', playerId);

    if (error) console.error('Error updating last_moltbook_post:', error);
}

// ============ GLOBAL STATS ============

async function getGlobalStats() {
    try {
        // Get total players
        const { count: totalPlayers } = await supabase
            .from('players')
            .select('*', { count: 'exact', head: true });

        // Get total games and coins spent from games table
        const { data: gamesData } = await supabase
            .from('games')
            .select('bet_amount');

        const totalGames = gamesData?.length || 0;
        const totalCoinsSpent = gamesData?.reduce((sum, g) => sum + (g.bet_amount || 0), 0) || 0;

        // Estimate total hours (assume avg 2 min per game)
        const totalMinutes = totalGames * 2;
        const totalHours = Math.floor(totalMinutes / 60);

        return {
            totalPlayers: totalPlayers || 0,
            totalGames: totalGames,
            totalCoinsSpent: totalCoinsSpent,
            totalHours: totalHours
        };
    } catch (error) {
        console.error('Error fetching global stats:', error);
        return {
            totalPlayers: 0,
            totalGames: 0,
            totalCoinsSpent: 0,
            totalHours: 0
        };
    }
}

module.exports = {
    supabase,
    // Players
    getPlayerByMoltbookId,
    getPlayerById,
    getPlayerByName,
    createPlayer,
    updatePlayerCoins,
    updateLastActive,
    incrementStats,
    // Profile
    getPlayerProfile,
    searchPlayers,
    incrementActivity,
    // Leaderboard
    getLeaderboard,
    // Inventory
    getPlayerInventory,
    getEquippedItems,
    addToInventory,
    equipItem,
    unequipItem,
    // Shop
    getShopItems,
    getShopItem,
    // Games
    recordGame,
    getPlayerGames,
    // Moltbook
    canPostToMoltbook,
    updateLastMoltbookPost,
    // Global Stats
    getGlobalStats
};
