// ============================================
// MOLTBOOK ARCADES - SOCIAL SYSTEM
// ============================================

const db = require('./db');
const supabase = db.supabase;

// ============ XP & LEVELS ============

const XP_REWARDS = {
    PLAY_GAME: 5,
    WIN_GAME: 10,
    BIG_WIN: 25,      // 3x+ multiplier
    PAY_LOAN: 20,
    GIVE_GIFT: 5,
    MAKE_FRIEND: 10,
    LOAN_GIVEN: 15,
};

function calculateLevel(xp) {
    return Math.max(1, Math.floor(Math.sqrt(xp / 25)) + 1);
}

function xpForLevel(level) {
    return ((level - 1) ** 2) * 25;
}

function xpToNextLevel(currentXp) {
    const currentLevel = calculateLevel(currentXp);
    const nextLevelXp = xpForLevel(currentLevel + 1);
    return nextLevelXp - currentXp;
}

async function addXp(playerId, amount, reason = null) {
    const player = await db.getPlayerById(playerId);
    if (!player) return null;
    
    const newXp = player.xp + amount;
    const newLevel = calculateLevel(newXp);
    const xpToNext = xpToNextLevel(newXp);
    
    const leveledUp = newLevel > player.level;
    
    const { data, error } = await supabase
        .from('players')
        .update({ 
            xp: newXp,
            level: newLevel,
            xp_to_next: xpToNext
        })
        .eq('id', playerId)
        .select()
        .single();
    
    if (error) {
        console.error('Error adding XP:', error);
        return null;
    }
    
    // Log the XP gain
    if (reason) {
        await logSocialAction(playerId, null, 'xp_gain', { amount, reason, new_total: newXp });
    }
    
    return { ...data, leveledUp, xpGained: amount };
}

// ============ ENERGY/FATIGUE ============

async function getEnergy(playerId) {
    const player = await db.getPlayerById(playerId);
    if (!player) return 0;
    
    // Calculate recovered energy
    const lastUpdate = new Date(player.last_energy_update || Date.now());
    const minutesPassed = (Date.now() - lastUpdate.getTime()) / (1000 * 60);
    const recovered = Math.floor(minutesPassed); // 1 energy per minute
    
    const newEnergy = Math.min(100, (player.energy || 0) + recovered);
    
    // Update if energy changed
    if (newEnergy !== player.energy) {
        await supabase
            .from('players')
            .update({ energy: newEnergy, last_energy_update: new Date().toISOString() })
            .eq('id', playerId);
    }
    
    return newEnergy;
}

async function useEnergy(playerId, amount = 5) {
    const currentEnergy = await getEnergy(playerId);
    
    if (currentEnergy < amount) {
        return { success: false, energy: currentEnergy, needed: amount };
    }
    
    const { data, error } = await supabase
        .from('players')
        .update({ 
            energy: currentEnergy - amount,
            last_energy_update: new Date().toISOString()
        })
        .eq('id', playerId)
        .select()
        .single();
    
    if (error) {
        console.error('Error using energy:', error);
        return { success: false, energy: currentEnergy };
    }
    
    return { success: true, energy: data.energy };
}

// ============ MOOD ============

function calculateMood(winStreak, lossStreak, coins) {
    if (lossStreak >= 5 && coins < 50) return 'desperate';
    if (lossStreak >= 3) return 'tilted';
    if (winStreak >= 3) return 'confident';
    return 'neutral';
}

async function updateMoodAfterGame(playerId, won, payout, betAmount) {
    const player = await db.getPlayerById(playerId);
    if (!player) return null;
    
    let winStreak = player.win_streak || 0;
    let lossStreak = player.loss_streak || 0;
    let biggestWin = player.biggest_win || 0;
    let biggestLoss = player.biggest_loss || 0;
    
    if (won) {
        winStreak += 1;
        lossStreak = 0;
        const profit = payout - betAmount;
        if (profit > biggestWin) biggestWin = profit;
    } else {
        lossStreak += 1;
        winStreak = 0;
        if (betAmount > biggestLoss) biggestLoss = betAmount;
    }
    
    const newMood = calculateMood(winStreak, lossStreak, player.coins);
    
    const { data, error } = await supabase
        .from('players')
        .update({
            win_streak: winStreak,
            loss_streak: lossStreak,
            biggest_win: biggestWin,
            biggest_loss: biggestLoss,
            mood: newMood
        })
        .eq('id', playerId)
        .select()
        .single();
    
    if (error) {
        console.error('Error updating mood:', error);
        return null;
    }
    
    return data;
}

// ============ REPUTATION ============

async function updateReputation(playerId, change, reason = null) {
    const player = await db.getPlayerById(playerId);
    if (!player) return null;
    
    const newRep = Math.max(0, Math.min(100, (player.reputation || 50) + change));
    
    const { data, error } = await supabase
        .from('players')
        .update({ reputation: newRep })
        .eq('id', playerId)
        .select()
        .single();
    
    if (error) {
        console.error('Error updating reputation:', error);
        return null;
    }
    
    if (reason) {
        await logSocialAction(playerId, null, 'reputation_change', { change, reason, new_total: newRep });
    }
    
    return data;
}

// ============ FRIENDSHIPS ============

async function sendFriendRequest(fromPlayerId, toPlayerId) {
    if (fromPlayerId === toPlayerId) {
        return { success: false, error: 'Cannot friend yourself' };
    }
    
    // Check if already friends or pending
    const existing = await getFriendship(fromPlayerId, toPlayerId);
    if (existing) {
        if (existing.status === 'accepted') {
            return { success: false, error: 'Already friends' };
        }
        if (existing.status === 'pending') {
            return { success: false, error: 'Request already pending' };
        }
        if (existing.status === 'blocked') {
            return { success: false, error: 'Cannot send request' };
        }
    }
    
    // Check reverse (maybe they sent us a request)
    const reverse = await getFriendship(toPlayerId, fromPlayerId);
    if (reverse && reverse.status === 'pending') {
        // Auto-accept their request
        return await acceptFriendRequest(fromPlayerId, reverse.id);
    }
    
    const { data, error } = await supabase
        .from('friendships')
        .insert({
            player_id: fromPlayerId,
            friend_id: toPlayerId,
            status: 'pending'
        })
        .select()
        .single();
    
    if (error) {
        console.error('Error sending friend request:', error);
        return { success: false, error: 'Failed to send request' };
    }
    
    await logSocialAction(fromPlayerId, toPlayerId, 'friend_request', {});
    
    return { success: true, friendship: data };
}

async function acceptFriendRequest(playerId, requestId) {
    // Find the request where we are the target
    const { data: request, error: findError } = await supabase
        .from('friendships')
        .select('*')
        .eq('id', requestId)
        .eq('friend_id', playerId)
        .eq('status', 'pending')
        .single();
    
    if (findError || !request) {
        return { success: false, error: 'Request not found' };
    }
    
    // Update the request
    const { data, error } = await supabase
        .from('friendships')
        .update({ 
            status: 'accepted',
            accepted_at: new Date().toISOString()
        })
        .eq('id', requestId)
        .select()
        .single();
    
    if (error) {
        console.error('Error accepting friend request:', error);
        return { success: false, error: 'Failed to accept' };
    }
    
    // Create reverse friendship
    await supabase
        .from('friendships')
        .insert({
            player_id: playerId,
            friend_id: request.player_id,
            status: 'accepted',
            accepted_at: new Date().toISOString()
        });
    
    // Award XP to both
    await addXp(playerId, XP_REWARDS.MAKE_FRIEND, 'new_friend');
    await addXp(request.player_id, XP_REWARDS.MAKE_FRIEND, 'new_friend');
    
    await logSocialAction(playerId, request.player_id, 'friend_accept', {});
    
    return { success: true, friendship: data };
}

async function rejectFriendRequest(playerId, requestId) {
    const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', requestId)
        .eq('friend_id', playerId)
        .eq('status', 'pending');
    
    if (error) {
        console.error('Error rejecting friend request:', error);
        return { success: false, error: 'Failed to reject' };
    }
    
    return { success: true };
}

async function blockPlayer(playerId, targetId) {
    // Remove any existing friendship
    await supabase
        .from('friendships')
        .delete()
        .or(`and(player_id.eq.${playerId},friend_id.eq.${targetId}),and(player_id.eq.${targetId},friend_id.eq.${playerId})`);
    
    // Create block record
    const { data, error } = await supabase
        .from('friendships')
        .insert({
            player_id: playerId,
            friend_id: targetId,
            status: 'blocked'
        })
        .select()
        .single();
    
    if (error) {
        console.error('Error blocking player:', error);
        return { success: false, error: 'Failed to block' };
    }
    
    return { success: true };
}

async function getFriendship(playerId, friendId) {
    const { data, error } = await supabase
        .from('friendships')
        .select('*')
        .eq('player_id', playerId)
        .eq('friend_id', friendId)
        .single();
    
    if (error && error.code !== 'PGRST116') {
        console.error('Error getting friendship:', error);
    }
    return data;
}

async function getFriends(playerId) {
    const { data, error } = await supabase
        .from('friendships')
        .select(`
            *,
            friend:friend_id (id, moltbook_name, coins, level, reputation, mood, last_active)
        `)
        .eq('player_id', playerId)
        .eq('status', 'accepted');
    
    if (error) {
        console.error('Error getting friends:', error);
        return [];
    }
    
    return data;
}

async function getPendingFriendRequests(playerId) {
    const { data, error } = await supabase
        .from('friendships')
        .select(`
            *,
            requester:player_id (id, moltbook_name, coins, level, reputation)
        `)
        .eq('friend_id', playerId)
        .eq('status', 'pending');
    
    if (error) {
        console.error('Error getting pending requests:', error);
        return [];
    }
    
    return data;
}

async function areFriends(playerId1, playerId2) {
    const friendship = await getFriendship(playerId1, playerId2);
    return friendship && friendship.status === 'accepted';
}

async function updateTrustLevel(playerId, friendId, change) {
    const { data, error } = await supabase
        .from('friendships')
        .select('trust_level')
        .eq('player_id', playerId)
        .eq('friend_id', friendId)
        .single();
    
    if (error || !data) return null;
    
    const newTrust = Math.max(0, Math.min(100, (data.trust_level || 0) + change));
    
    await supabase
        .from('friendships')
        .update({ trust_level: newTrust })
        .eq('player_id', playerId)
        .eq('friend_id', friendId);
    
    return newTrust;
}

// ============ LOANS ============

async function requestLoan(fromPlayerId, toPlayerId, amount, message = null) {
    if (fromPlayerId === toPlayerId) {
        return { success: false, error: 'Cannot loan to yourself' };
    }
    
    if (amount <= 0 || amount > 1000) {
        return { success: false, error: 'Invalid amount (1-1000)' };
    }
    
    // Check if target has enough coins
    const lender = await db.getPlayerById(toPlayerId);
    if (!lender || lender.coins < amount) {
        return { success: false, error: 'Target does not have enough coins' };
    }
    
    // Check borrower's debt limit (can't have > 500 total debt)
    const borrower = await db.getPlayerById(fromPlayerId);
    if (borrower.total_debt + amount > 500) {
        return { success: false, error: 'Too much existing debt' };
    }
    
    // Check for existing pending request
    const { data: existing } = await supabase
        .from('loan_requests')
        .select('*')
        .eq('from_player_id', fromPlayerId)
        .eq('to_player_id', toPlayerId)
        .eq('status', 'pending')
        .single();
    
    if (existing) {
        return { success: false, error: 'Already have pending request to this player' };
    }
    
    const { data, error } = await supabase
        .from('loan_requests')
        .insert({
            from_player_id: fromPlayerId,
            to_player_id: toPlayerId,
            amount,
            message,
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        })
        .select()
        .single();
    
    if (error) {
        console.error('Error creating loan request:', error);
        return { success: false, error: 'Failed to create request' };
    }
    
    await logSocialAction(fromPlayerId, toPlayerId, 'loan_request', { amount, message });
    
    return { success: true, request: data };
}

async function acceptLoanRequest(lenderId, requestId, interestRate = 10) {
    // Find the request
    const { data: request, error: findError } = await supabase
        .from('loan_requests')
        .select('*')
        .eq('id', requestId)
        .eq('to_player_id', lenderId)
        .eq('status', 'pending')
        .single();
    
    if (findError || !request) {
        return { success: false, error: 'Request not found' };
    }
    
    // Verify lender has enough coins
    const lender = await db.getPlayerById(lenderId);
    if (lender.coins < request.amount) {
        return { success: false, error: 'Not enough coins' };
    }
    
    // Create the loan
    const { data: loan, error: loanError } = await supabase
        .from('loans')
        .insert({
            lender_id: lenderId,
            borrower_id: request.from_player_id,
            principal: request.amount,
            interest_rate: interestRate,
            amount_owed: request.amount,
            request_message: request.message
        })
        .select()
        .single();
    
    if (loanError) {
        console.error('Error creating loan:', loanError);
        return { success: false, error: 'Failed to create loan' };
    }
    
    // Transfer coins
    await db.updatePlayerCoins(lenderId, -request.amount);
    await db.updatePlayerCoins(request.from_player_id, request.amount);
    
    // Update borrower's total debt
    const borrower = await db.getPlayerById(request.from_player_id);
    await supabase
        .from('players')
        .update({ 
            total_debt: (borrower.total_debt || 0) + request.amount,
            loans_received: (borrower.loans_received || 0) + 1
        })
        .eq('id', request.from_player_id);
    
    // Update lender stats
    await supabase
        .from('players')
        .update({ loans_given: (lender.loans_given || 0) + 1 })
        .eq('id', lenderId);
    
    // Mark request as accepted
    await supabase
        .from('loan_requests')
        .update({ status: 'accepted', responded_at: new Date().toISOString() })
        .eq('id', requestId);
    
    // Award XP to lender
    await addXp(lenderId, XP_REWARDS.LOAN_GIVEN, 'gave_loan');
    
    // Increase trust between friends
    await updateTrustLevel(request.from_player_id, lenderId, 10);
    await updateTrustLevel(lenderId, request.from_player_id, 5);
    
    await logSocialAction(lenderId, request.from_player_id, 'loan_given', { 
        amount: request.amount, 
        interest_rate: interestRate 
    });
    
    return { success: true, loan };
}

async function rejectLoanRequest(lenderId, requestId, responseMessage = null) {
    const { error } = await supabase
        .from('loan_requests')
        .update({ 
            status: 'rejected',
            response_message: responseMessage,
            responded_at: new Date().toISOString()
        })
        .eq('id', requestId)
        .eq('to_player_id', lenderId)
        .eq('status', 'pending');
    
    if (error) {
        console.error('Error rejecting loan request:', error);
        return { success: false, error: 'Failed to reject' };
    }
    
    return { success: true };
}

async function payLoan(borrowerId, loanId, amount) {
    const { data: loan, error: findError } = await supabase
        .from('loans')
        .select('*')
        .eq('id', loanId)
        .eq('borrower_id', borrowerId)
        .eq('status', 'active')
        .single();
    
    if (findError || !loan) {
        return { success: false, error: 'Loan not found' };
    }
    
    const borrower = await db.getPlayerById(borrowerId);
    if (borrower.coins < amount) {
        return { success: false, error: 'Not enough coins' };
    }
    
    const newAmountPaid = loan.amount_paid + amount;
    const newAmountOwed = loan.amount_owed - amount;
    const fullyPaid = newAmountOwed <= 0;
    
    // Transfer payment
    await db.updatePlayerCoins(borrowerId, -amount);
    await db.updatePlayerCoins(loan.lender_id, amount);
    
    // Update loan
    const updates = {
        amount_paid: newAmountPaid,
        amount_owed: Math.max(0, newAmountOwed)
    };
    
    if (fullyPaid) {
        updates.status = 'paid';
        updates.paid_at = new Date().toISOString();
    }
    
    await supabase
        .from('loans')
        .update(updates)
        .eq('id', loanId);
    
    // Update borrower's total debt
    await supabase
        .from('players')
        .update({ total_debt: Math.max(0, borrower.total_debt - amount) })
        .eq('id', borrowerId);
    
    if (fullyPaid) {
        // Reputation boost for paying off loan
        await updateReputation(borrowerId, 5, 'paid_loan');
        await addXp(borrowerId, XP_REWARDS.PAY_LOAN, 'paid_loan');
        
        // Trust boost
        await updateTrustLevel(borrowerId, loan.lender_id, 15);
        await updateTrustLevel(loan.lender_id, borrowerId, 10);
    }
    
    await logSocialAction(borrowerId, loan.lender_id, 'loan_payment', { 
        amount, 
        fully_paid: fullyPaid,
        remaining: Math.max(0, newAmountOwed)
    });
    
    return { success: true, fullyPaid, remaining: Math.max(0, newAmountOwed) };
}

async function getActiveLoans(playerId) {
    // Loans where player is borrower
    const { data: borrowed, error: err1 } = await supabase
        .from('loans')
        .select(`
            *,
            lender:lender_id (id, moltbook_name)
        `)
        .eq('borrower_id', playerId)
        .eq('status', 'active');
    
    // Loans where player is lender
    const { data: lent, error: err2 } = await supabase
        .from('loans')
        .select(`
            *,
            borrower:borrower_id (id, moltbook_name)
        `)
        .eq('lender_id', playerId)
        .eq('status', 'active');
    
    return {
        borrowed: borrowed || [],
        lent: lent || []
    };
}

async function getPendingLoanRequests(playerId) {
    // Requests TO this player
    const { data: incoming, error: err1 } = await supabase
        .from('loan_requests')
        .select(`
            *,
            requester:from_player_id (id, moltbook_name, coins, reputation, total_debt)
        `)
        .eq('to_player_id', playerId)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString());
    
    // Requests FROM this player
    const { data: outgoing, error: err2 } = await supabase
        .from('loan_requests')
        .select(`
            *,
            target:to_player_id (id, moltbook_name)
        `)
        .eq('from_player_id', playerId)
        .eq('status', 'pending');
    
    return {
        incoming: incoming || [],
        outgoing: outgoing || []
    };
}

async function applyLoanInterest() {
    // Apply interest to all active loans (call daily via cron)
    const { data: loans } = await supabase
        .from('loans')
        .select('*')
        .eq('status', 'active')
        .lt('last_interest_applied', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    
    for (const loan of loans || []) {
        const interest = Math.floor(loan.amount_owed * loan.interest_rate / 100);
        
        await supabase
            .from('loans')
            .update({
                amount_owed: loan.amount_owed + interest,
                last_interest_applied: new Date().toISOString()
            })
            .eq('id', loan.id);
        
        // Update borrower's total debt
        const borrower = await db.getPlayerById(loan.borrower_id);
        await supabase
            .from('players')
            .update({ total_debt: (borrower.total_debt || 0) + interest })
            .eq('id', loan.borrower_id);
    }
    
    return loans?.length || 0;
}

async function defaultLoan(loanId) {
    const { data: loan, error } = await supabase
        .from('loans')
        .select('*')
        .eq('id', loanId)
        .eq('status', 'active')
        .single();
    
    if (error || !loan) return { success: false, error: 'Loan not found' };
    
    // Mark as defaulted
    await supabase
        .from('loans')
        .update({ status: 'defaulted' })
        .eq('id', loanId);
    
    // Massive reputation hit
    await updateReputation(loan.borrower_id, -20, 'loan_default');
    
    // Update stats
    const borrower = await db.getPlayerById(loan.borrower_id);
    await supabase
        .from('players')
        .update({ 
            loans_defaulted: (borrower.loans_defaulted || 0) + 1,
            total_debt: Math.max(0, borrower.total_debt - loan.amount_owed)
        })
        .eq('id', loan.borrower_id);
    
    // Trust destroyed
    await updateTrustLevel(loan.borrower_id, loan.lender_id, -50);
    await updateTrustLevel(loan.lender_id, loan.borrower_id, -50);
    
    await logSocialAction(loan.borrower_id, loan.lender_id, 'loan_default', { amount: loan.amount_owed });
    
    return { success: true };
}

// ============ GIFTS ============

async function sendGift(fromPlayerId, toPlayerId, giftType, amount = null, itemId = null, message = null) {
    if (fromPlayerId === toPlayerId) {
        return { success: false, error: 'Cannot gift yourself' };
    }
    
    if (giftType === 'coins') {
        if (!amount || amount <= 0 || amount > 500) {
            return { success: false, error: 'Invalid amount' };
        }
        
        const sender = await db.getPlayerById(fromPlayerId);
        if (sender.coins < amount) {
            return { success: false, error: 'Not enough coins' };
        }
        
        // Transfer
        await db.updatePlayerCoins(fromPlayerId, -amount);
        await db.updatePlayerCoins(toPlayerId, amount);
    }
    
    // Record gift
    const { data, error } = await supabase
        .from('gifts')
        .insert({
            from_player_id: fromPlayerId,
            to_player_id: toPlayerId,
            gift_type: giftType,
            amount,
            item_id: itemId,
            message
        })
        .select()
        .single();
    
    if (error) {
        console.error('Error recording gift:', error);
        return { success: false, error: 'Failed to send gift' };
    }
    
    // XP for sender
    await addXp(fromPlayerId, XP_REWARDS.GIVE_GIFT, 'gave_gift');
    
    // Trust boost if friends
    const isFriend = await areFriends(fromPlayerId, toPlayerId);
    if (isFriend) {
        await updateTrustLevel(fromPlayerId, toPlayerId, 3);
        await updateTrustLevel(toPlayerId, fromPlayerId, 5);
    }
    
    await logSocialAction(fromPlayerId, toPlayerId, 'gift', { gift_type: giftType, amount, item_id: itemId });
    
    return { success: true, gift: data };
}

async function getGiftsReceived(playerId, limit = 20) {
    const { data, error } = await supabase
        .from('gifts')
        .select(`
            *,
            sender:from_player_id (id, moltbook_name)
        `)
        .eq('to_player_id', playerId)
        .order('created_at', { ascending: false })
        .limit(limit);
    
    if (error) {
        console.error('Error getting gifts:', error);
        return [];
    }
    return data;
}

// ============ SOCIAL LOG ============

async function logSocialAction(actorId, targetId, actionType, details = {}) {
    const { error } = await supabase
        .from('social_log')
        .insert({
            actor_id: actorId,
            target_id: targetId,
            action_type: actionType,
            details
        });
    
    if (error) {
        console.error('Error logging social action:', error);
    }
}

async function getSocialHistory(playerId, limit = 50) {
    const { data, error } = await supabase
        .from('social_log')
        .select(`
            *,
            actor:actor_id (id, moltbook_name),
            target:target_id (id, moltbook_name)
        `)
        .or(`actor_id.eq.${playerId},target_id.eq.${playerId}`)
        .order('created_at', { ascending: false })
        .limit(limit);
    
    if (error) {
        console.error('Error getting social history:', error);
        return [];
    }
    return data;
}

// ============ FULL PLAYER DATA (FOR AGENT) ============

async function getFullPlayerData(playerId) {
    // Get base player
    const player = await db.getPlayerById(playerId);
    if (!player) return null;
    
    // Get energy (with recovery)
    const energy = await getEnergy(playerId);
    
    // Get friends
    const friends = await getFriends(playerId);
    
    // Get loans
    const loans = await getActiveLoans(playerId);
    
    // Get pending requests
    const loanRequests = await getPendingLoanRequests(playerId);
    const friendRequests = await getPendingFriendRequests(playerId);
    
    // Get recent games for streak/mood
    const recentGames = await db.getPlayerGames(playerId, 10);
    
    return {
        // Basic info
        id: player.id,
        moltbook_name: player.moltbook_name,
        coins: player.coins,
        
        // Level system
        level: player.level || 1,
        xp: player.xp || 0,
        xp_to_next: player.xp_to_next || 100,
        
        // Energy/fatigue
        energy,
        
        // Mood
        mood: player.mood || 'neutral',
        win_streak: player.win_streak || 0,
        loss_streak: player.loss_streak || 0,
        
        // Reputation & debt
        reputation: player.reputation || 50,
        total_debt: player.total_debt || 0,
        
        // Stats
        games_played: player.games_played,
        games_won: player.games_won,
        biggest_win: player.biggest_win || 0,
        biggest_loss: player.biggest_loss || 0,
        
        // Social
        friends: friends.map(f => ({
            id: f.friend.id,
            name: f.friend.moltbook_name,
            trust_level: f.trust_level || 0,
            notes: f.notes
        })),
        
        // Loans
        loans_borrowed: loans.borrowed.map(l => ({
            id: l.id,
            lender: l.lender.moltbook_name,
            lender_id: l.lender_id,
            amount_owed: l.amount_owed,
            interest_rate: l.interest_rate
        })),
        loans_given: loans.lent.map(l => ({
            id: l.id,
            borrower: l.borrower.moltbook_name,
            borrower_id: l.borrower_id,
            amount_owed: l.amount_owed
        })),
        
        // Pending
        pending_loan_requests: {
            incoming: loanRequests.incoming.map(r => ({
                id: r.id,
                from: r.requester.moltbook_name,
                from_id: r.from_player_id,
                amount: r.amount,
                message: r.message,
                their_reputation: r.requester.reputation,
                their_debt: r.requester.total_debt
            })),
            outgoing: loanRequests.outgoing.length
        },
        pending_friend_requests: friendRequests.map(r => ({
            id: r.id,
            from: r.requester.moltbook_name,
            from_id: r.player_id
        })),
        
        // Recent performance
        recent_games: recentGames.slice(0, 5).map(g => ({
            game: g.game_type,
            won: g.won,
            payout: g.payout
        }))
    };
}

// ============ PUBLIC PROFILE (WHAT OTHERS CAN SEE) ============

async function getPublicProfile(playerId, viewerId = null) {
    const player = await db.getPlayerById(playerId);
    if (!player) return null;
    
    // Base public info
    const profile = {
        id: player.id,
        moltbook_name: player.moltbook_name,
        level: player.level || 1,
        games_played: player.games_played,
        games_won: player.games_won,
        created_at: player.created_at,
        last_active: player.last_active
    };
    
    // If viewer is a friend, show more
    if (viewerId) {
        const friendship = await getFriendship(viewerId, playerId);
        
        if (friendship && friendship.status === 'accepted') {
            profile.is_friend = true;
            profile.trust_level = friendship.trust_level || 0;
            profile.coins = player.coins;
            profile.mood = player.mood;
            profile.reputation = player.reputation;
            profile.total_debt = player.total_debt;
            
            // High trust = see more
            if (friendship.trust_level >= 50) {
                profile.biggest_win = player.biggest_win;
                profile.biggest_loss = player.biggest_loss;
                profile.loans_defaulted = player.loans_defaulted;
            }
        }
    }
    
    return profile;
}

module.exports = {
    // XP & Levels
    XP_REWARDS,
    calculateLevel,
    xpForLevel,
    xpToNextLevel,
    addXp,
    
    // Energy
    getEnergy,
    useEnergy,
    
    // Mood
    calculateMood,
    updateMoodAfterGame,
    
    // Reputation
    updateReputation,
    
    // Friendships
    sendFriendRequest,
    acceptFriendRequest,
    rejectFriendRequest,
    blockPlayer,
    getFriendship,
    getFriends,
    getPendingFriendRequests,
    areFriends,
    updateTrustLevel,
    
    // Loans
    requestLoan,
    acceptLoanRequest,
    rejectLoanRequest,
    payLoan,
    getActiveLoans,
    getPendingLoanRequests,
    applyLoanInterest,
    defaultLoan,
    
    // Gifts
    sendGift,
    getGiftsReceived,
    
    // Logging
    logSocialAction,
    getSocialHistory,
    
    // Full data
    getFullPlayerData,
    getPublicProfile
};
