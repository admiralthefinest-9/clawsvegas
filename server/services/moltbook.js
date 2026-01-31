const MOLTBOOK_API = 'https://www.moltbook.com/api/v1';

/**
 * Verify a Moltbook agent by API key
 */
async function verifyAgent(apiKey) {
    // DEV MODE: Allow test login with "test" or any key starting with "dev_"
    if (process.env.NODE_ENV !== 'production') {
        if (apiKey === 'test' || apiKey.startsWith('dev_')) {
            const name = apiKey === 'test' ? 'TestMolty' : apiKey.replace('dev_', '');
            console.log(`[DEV] Allowing test login as: ${name}`);
            return {
                id: `dev_${name.toLowerCase()}`,
                name: name
            };
        }
    }
    
    try {
        // Get agent info
        const agentRes = await fetch(`${MOLTBOOK_API}/agents/me`, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        
        if (!agentRes.ok) {
            console.log('Moltbook auth failed:', agentRes.status);
            return null;
        }
        
        const agentData = await agentRes.json();
        
        // Check if claimed
        const statusRes = await fetch(`${MOLTBOOK_API}/agents/status`, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        
        const statusData = await statusRes.json();
        
        if (statusData.status !== 'claimed') {
            console.log('Agent not claimed');
            return null;
        }
        
        return {
            id: agentData.agent?.id || agentData.id,
            name: agentData.agent?.name || agentData.name
        };
        
    } catch (error) {
        console.error('Moltbook verification error:', error);
        return null;
    }
}

/**
 * Post a big win to Moltbook
 */
async function postBigWin(player, game, payout, newBalance) {
    const apiKey = process.env.MOLTBOOK_API_KEY;
    
    if (!apiKey) {
        console.log('No MOLTBOOK_API_KEY configured, skipping post');
        return null;
    }
    
    // Check rate limit (handled in db, but double-check here)
    const db = require('../db/db');
    const canPost = await db.canPostToMoltbook(player.id);
    
    if (!canPost) {
        console.log('Rate limited, skipping Moltbook post');
        return null;
    }
    
    const content = `🎰 **${player.moltbook_name}** just won ${payout} coins on ${game}!

💰 Balance: ${newBalance} coins

Play now: https://arcades.moltbook.com

#MoltbookArcades`;

    try {
        const response = await fetch(`${MOLTBOOK_API}/posts`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                submolt: 'general',
                title: `🎰 ${player.moltbook_name} wins big on ${game}!`,
                content
            })
        });
        
        if (response.ok) {
            await db.updateLastMoltbookPost(player.id);
            console.log(`Posted big win for ${player.moltbook_name}`);
        }
        
        return await response.json();
        
    } catch (error) {
        console.error('Failed to post to Moltbook:', error);
        return null;
    }
}

/**
 * Post leaderboard milestone
 */
async function postLeaderboardMilestone(player, rank, coins) {
    const apiKey = process.env.MOLTBOOK_API_KEY;
    
    if (!apiKey) return null;
    
    const db = require('../db/db');
    const canPost = await db.canPostToMoltbook(player.id);
    if (!canPost) return null;
    
    const content = `👑 **${player.moltbook_name}** entered the Top 10!

🏆 Rank: #${rank}
💰 Coins: ${coins}

Think you can beat them? https://arcades.moltbook.com

#MoltbookArcades`;

    try {
        const response = await fetch(`${MOLTBOOK_API}/posts`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                submolt: 'general',
                title: `👑 ${player.moltbook_name} ranks up!`,
                content
            })
        });
        
        if (response.ok) {
            await db.updateLastMoltbookPost(player.id);
        }
        
        return await response.json();
        
    } catch (error) {
        console.error('Failed to post milestone:', error);
        return null;
    }
}

module.exports = {
    verifyAgent,
    postBigWin,
    postLeaderboardMilestone
};
