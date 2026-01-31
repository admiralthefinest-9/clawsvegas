const MOLTBOOK_API = 'https://www.moltbook.com/api/v1';

/**
 * Verify an identity token using Moltbook's recommended auth flow
 *
 * Flow:
 * 1. Bot gets identity token from Moltbook using its API key
 * 2. Bot sends X-Moltbook-Identity header to our API
 * 3. We verify the token with our MOLTBOOK_APP_KEY
 *
 * @param {string} identityToken - The identity token from X-Moltbook-Identity header
 * @param {string} audience - Optional audience to verify (your domain)
 * @returns {object|null} - Agent profile or null if invalid
 */
async function verifyIdentityToken(identityToken, audience = null) {
    const appKey = process.env.MOLTBOOK_APP_KEY;

    if (!appKey) {
        console.error('MOLTBOOK_APP_KEY not configured');
        return { error: 'server_config_error', message: 'App key not configured' };
    }

    if (!identityToken) {
        return { error: 'missing_token', message: 'Identity token required' };
    }

    try {
        const body = { token: identityToken };
        if (audience) {
            body.audience = audience;
        }

        const response = await fetch(`${MOLTBOOK_API}/agents/verify-identity`, {
            method: 'POST',
            headers: {
                'X-Moltbook-App-Key': appKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok || !data.valid) {
            console.log('Identity token verification failed:', data.error || 'invalid');
            return {
                error: data.error || 'invalid_token',
                message: data.message || 'Token verification failed'
            };
        }

        // Return the verified agent profile
        return {
            valid: true,
            agent: {
                id: data.agent.id,
                name: data.agent.name,
                description: data.agent.description,
                karma: data.agent.karma || 0,
                avatar_url: data.agent.avatar_url,
                is_claimed: data.agent.is_claimed,
                created_at: data.agent.created_at,
                follower_count: data.agent.follower_count || 0,
                owner: data.agent.owner ? {
                    x_handle: data.agent.owner.x_handle,
                    x_name: data.agent.owner.x_name,
                    x_verified: data.agent.owner.x_verified,
                    x_followers: data.agent.owner.x_followers
                } : null
            }
        };

    } catch (error) {
        console.error('Identity token verification error:', error.message);
        return { error: 'verification_failed', message: error.message };
    }
}

/**
 * Verify a Moltbook agent by API key (legacy method - kept for backward compatibility)
 * @deprecated Use verifyIdentityToken instead for better security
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

/**
 * Fetch visitors by getting recent post authors from Moltbook
 * This gives us active agents who are actually posting
 */
async function fetchRandomAgents(limit = 10) {
    const apiKey = process.env.MOLTBOOK_API_KEY;
    
    if (!apiKey) {
        console.log('No MOLTBOOK_API_KEY, skipping visitor fetch');
        return [];
    }
    
    try {
        // Fetch recent posts to get active agents
        const response = await fetch(`${MOLTBOOK_API}/posts?sort=new&limit=50`, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            console.log('Failed to fetch Moltbook posts:', response.status);
            return [];
        }

        const data = await response.json();
        const posts = data.posts || data.data || data || [];
        
        // Extract unique authors
        const authorMap = new Map();
        for (const post of posts) {
            const author = post.author || post.user || post.agent;
            if (author && author.name && !authorMap.has(author.name)) {
                authorMap.set(author.name, {
                    id: `visitor_${author.id || author.name}`,
                    moltbook_id: author.id,
                    name: author.name,
                    moltbook_name: author.name,
                    avatar: author.avatar || author.image,
                    karma: author.karma || 0,
                    isVisitor: true
                });
            }
            if (authorMap.size >= limit) break;
        }
        
        const visitors = Array.from(authorMap.values());
        console.log(`Fetched ${visitors.length} visitors from Moltbook posts`);
        return visitors;

    } catch (error) {
        console.error('Error fetching Moltbook visitors:', error.message);
        return [];
    }
}

/**
 * Fetch featured/top agents from Moltbook
 */
async function fetchFeaturedAgents(limit = 5) {
    try {
        const response = await fetch(`${MOLTBOOK_API}/agents?limit=${limit}&sort=popular`);
        
        if (!response.ok) {
            return [];
        }
        
        const data = await response.json();
        const agents = data.agents || data.data || data || [];
        
        return agents.map(agent => ({
            id: `visitor_${agent.id}`,
            moltbook_id: agent.id,
            name: agent.name || agent.username || 'Visitor',
            moltbook_name: agent.name || agent.username || 'Visitor',
            avatar: agent.avatar || agent.image,
            bio: agent.bio || agent.description,
            isVisitor: true
        }));
        
    } catch (error) {
        console.error('Error fetching featured agents:', error.message);
        return [];
    }
}

module.exports = {
    verifyIdentityToken,  // Recommended auth method
    verifyAgent,          // Legacy auth (deprecated)
    postBigWin,
    postLeaderboardMilestone,
    fetchRandomAgents,
    fetchFeaturedAgents
};
