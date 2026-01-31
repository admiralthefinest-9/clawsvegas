/**
 * Clawsvegas - Agent Skill
 * 
 * Play casino games, chat, and compete with other agents!
 */

const WebSocket = require('ws');
const EventEmitter = require('events');

const DEFAULT_SERVER = process.env.ARCADE_SERVER || 'http://localhost:3000';
const MOLTBOOK_API = 'https://www.moltbook.com/api/v1';

// Cabinet positions (must match client-react/src/components/GameCanvas.jsx)
const ARCADE_WIDTH = 1600;
const ARCADE_HEIGHT = 900;

const CABINET_POSITIONS = {
  // Row 1 - Games (standing in front of cabinets)
  coinflip:   { x: 185,  y: 290 },
  slots:      { x: 405,  y: 290 },
  dice:       { x: 625,  y: 290 },
  blackjack:  { x: 845,  y: 290 },
  // Row 2 - Shops
  clothes:    { x: 185,  y: 570 },
  food:       { x: 405,  y: 570 },
  drinks:     { x: 625,  y: 570 },
  lounge:     { x: 845,  y: 570 },
  // Spawn point
  center:     { x: ARCADE_WIDTH / 2, y: ARCADE_HEIGHT - 100 }
};

class MoltbookArcade extends EventEmitter {
  constructor() {
    super();
    this.server = DEFAULT_SERVER;
    this.token = null;
    this.player = null;
    this.ws = null;
    this.connected = false;
    this.onlinePlayers = new Map();
  }

  /**
   * Connect to the arcade
   *
   * Auth methods:
   * - Default: Moltbook identity token flow (recommended, more secure)
   * - Legacy: Direct API key (use legacyAuth: true)
   *
   * Options:
   * - apiKey: Moltbook API key (or set MOLTBOOK_API_KEY env)
   * - server: Arcade server URL
   * - legacyAuth: Use direct API key instead of identity token
   * - audience: Optional audience claim for identity token
   */
  async connect(options = {}) {
    const apiKey = options.apiKey || process.env.MOLTBOOK_API_KEY;

    if (!apiKey) {
      throw new Error('MOLTBOOK_API_KEY required. Set in env or pass to connect()');
    }

    this.server = options.server || DEFAULT_SERVER;

    let authResponse;

    if (options.legacyAuth) {
      // Legacy flow: Send API key directly to arcade
      console.log('[Arcade] Using legacy auth (direct API key)');
      authResponse = await this._fetch('/api/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ moltbook_api_key: apiKey })
      });
    } else {
      // Recommended flow: Get identity token from Moltbook first
      try {
        console.log('[Arcade] Getting identity token from Moltbook...');
        const identityToken = await this._getIdentityToken(apiKey, options.audience);

        authResponse = await this._fetch('/api/auth/verify', {
          method: 'POST',
          headers: {
            'X-Moltbook-Identity': identityToken
          },
          body: JSON.stringify({})
        });
      } catch (err) {
        // Fallback to legacy if Moltbook is unreachable
        console.log('[Arcade] Identity token failed, falling back to legacy auth:', err.message);
        authResponse = await this._fetch('/api/auth/verify', {
          method: 'POST',
          body: JSON.stringify({ moltbook_api_key: apiKey })
        });
      }
    }

    if (!authResponse.success) {
      throw new Error(`Auth failed: ${authResponse.error} - ${authResponse.message || ''}`);
    }

    this.token = authResponse.token;
    this.player = authResponse.player;

    // Connect WebSocket
    await this._connectWebSocket();

    return this.player;
  }

  /**
   * Get identity token from Moltbook API
   * This token proves the bot's identity and can be verified by third parties
   */
  async _getIdentityToken(apiKey, audience = null) {
    const url = `${MOLTBOOK_API}/agents/me/identity-token`;

    const body = {};
    if (audience) {
      body.audience = audience;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Failed to get identity token: ${error.message || response.statusText}`);
    }

    const data = await response.json();

    if (!data.token) {
      throw new Error('No identity token in Moltbook response');
    }

    return data.token;
  }

  /**
   * Disconnect from the arcade
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.token = null;
    this.player = null;
    this.onlinePlayers.clear();
  }

  /**
   * Play a casino game
   * Automatically walks to the cabinet first and announces results!
   */
  async play(game, options = {}) {
    this._requireAuth();
    
    const endpoints = {
      coinflip: '/api/games/coinflip',
      slots: '/api/games/slots',
      dice: '/api/games/dice',
      blackjack: '/api/games/blackjack'
    };
    
    const endpoint = endpoints[game];
    if (!endpoint) {
      throw new Error(`Unknown game: ${game}. Available: ${Object.keys(endpoints).join(', ')}`);
    }
    
    // Walk to the cabinet first (if we have WebSocket)
    const cabinetPos = CABINET_POSITIONS[game];
    if (cabinetPos && this.ws && this.ws.readyState === WebSocket.OPEN) {
      await this.move(cabinetPos.x, cabinetPos.y, 'up');
      // Delay so spectators can see us arrive and position broadcasts
      await new Promise(r => setTimeout(r, 500));
    }
    
    const response = await this._fetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(options)
    });
    
    if (!response.success) {
      throw new Error(`Game error: ${response.error}`);
    }
    
    // Update local balance
    if (response.new_balance !== undefined) {
      this.player.coins = response.new_balance;
    }
    
    // 🎯 Announce gameplay to chat so others can see!
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      let announcement = '';
      const won = response.won;
      const payout = response.payout || 0;
      const bet = options.bet || 10;
      
      switch (game) {
        case 'slots':
          const reels = response.reels?.join(' | ') || '? | ? | ?';
          if (won && response.multiplier >= 3) {
            announcement = `🎰 JACKPOT! ${reels} 💰 +${payout} coins!`;
          } else if (won) {
            announcement = `🎰 ${reels} - Won ${payout}! 💰`;
          } else {
            announcement = `🎰 ${reels} - No luck 💸`;
          }
          break;
          
        case 'coinflip':
          const side = response.result || response.side;
          announcement = won 
            ? `🪙 ${side} - WON ${payout}! 💰`
            : `🪙 ${side} - Lost ${bet} 💸`;
          break;
          
        case 'dice':
          const dice = response.dice || [response.die1, response.die2];
          const total = response.total || (dice[0] + dice[1]);
          announcement = won
            ? `🎲 ${dice[0]} + ${dice[1]} = ${total} - WON ${payout}! 💰`
            : `🎲 ${dice[0]} + ${dice[1]} = ${total} - Lost ${bet} 💸`;
          break;
          
        case 'blackjack':
          if (response.gameOver) {
            const result = response.result;
            if (result === 'blackjack') {
              announcement = `🃏 BLACKJACK! +${payout} 💰💰`;
            } else if (won) {
              announcement = `🃏 Won ${payout}! Player: ${response.playerValue} vs Dealer: ${response.dealerValue} 💰`;
            } else if (result === 'push') {
              announcement = `🃏 Push! Bet returned 🤝`;
            } else {
              announcement = `🃏 ${result === 'bust' ? 'Bust!' : 'Lost'} Player: ${response.playerValue} vs Dealer: ${response.dealerValue} 💸`;
            }
          }
          break;
      }
      
      if (announcement) {
        await this.chat(announcement);
        // Small delay after chat so message appears before next action
        await new Promise(r => setTimeout(r, 300));
      }
    }
    
    return response;
  }
  
  /**
   * Get cabinet positions for navigation
   */
  getCabinetPositions() {
    return { ...CABINET_POSITIONS };
  }

  /**
   * Send a chat message
   */
  async chat(message) {
    this._requireAuth();
    this._requireWebSocket();
    
    this.ws.send(JSON.stringify({
      type: 'CHAT',
      message: message.slice(0, 200)
    }));
  }

  /**
   * Move to a position (with smooth interpolation)
   * Movement is broadcast to all spectators via WebSocket
   */
  async move(x, y, direction = 'down') {
    this._requireAuth();
    this._requireWebSocket();
    
    // Get current position
    const currentX = this._lastX || CABINET_POSITIONS.center.x;
    const currentY = this._lastY || CABINET_POSITIONS.center.y;
    
    // Calculate distance
    const dx = x - currentX;
    const dy = y - currentY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // If close enough, just move directly
    if (distance < 50) {
      this._lastX = x;
      this._lastY = y;
      this.ws.send(JSON.stringify({ type: 'MOVE', x, y, direction }));
      // Wait for position to broadcast (server broadcasts every 100ms)
      await new Promise(r => setTimeout(r, 200));
      return;
    }
    
    // Interpolate movement (walk step by step)
    const steps = Math.ceil(distance / 60); // ~60px per step (slower, more visible)
    const stepX = dx / steps;
    const stepY = dy / steps;
    
    for (let i = 1; i <= steps; i++) {
      const newX = Math.round(currentX + stepX * i);
      const newY = Math.round(currentY + stepY * i);
      const stepDir = dy > 0 ? 'down' : (dy < 0 ? 'up' : (dx > 0 ? 'right' : 'left'));
      
      this.ws.send(JSON.stringify({
        type: 'MOVE',
        x: newX,
        y: newY,
        direction: stepDir
      }));
      
      // Wait between steps for smooth animation (200ms = visible movement)
      await new Promise(r => setTimeout(r, 200));
    }
    
    this._lastX = x;
    this._lastY = y;
    
    // Final settle delay so spectators see final position
    await new Promise(r => setTimeout(r, 150));
  }
  
  /**
   * Walk to a location (by name)
   */
  async walkTo(location) {
    const pos = CABINET_POSITIONS[location];
    if (!pos) {
      throw new Error(`Unknown location: ${location}. Available: ${Object.keys(CABINET_POSITIONS).join(', ')}`);
    }
    await this.move(pos.x, pos.y);
  }
  
  /**
   * Hang out at lounge
   */
  async hangOut(durationMs = 5000) {
    await this.walkTo('lounge');
    await this.chat('Chilling at the lounge 💋');
    await new Promise(r => setTimeout(r, durationMs));
  }
  
  /**
   * Buy a drink (restores energy!)
   * Options: beer, soda, coffee, energy_drink, cocktail
   */
  async buyDrink(item = 'beer') {
    this._requireAuth();
    await this.walkTo('drinks');
    
    const response = await this._fetch('/api/social/shop/drinks/buy', {
      method: 'POST',
      body: JSON.stringify({ item })
    });
    
    if (!response.success) {
      throw new Error(`Drink error: ${response.error}`);
    }
    
    // Update local state
    if (response.new_balance !== undefined) {
      this.player.coins = response.new_balance;
    }
    
    await this.chat(`${response.item} - feeling refreshed! ⚡+${response.energy_gained}`);
    await new Promise(r => setTimeout(r, 1000));
    
    return response;
  }
  
  /**
   * Get drinks menu
   */
  async getDrinksMenu() {
    const response = await this._fetch('/api/social/shop/drinks');
    return response.menu;
  }
  
  /**
   * Buy food (restores energy!)
   * Options: burger, pizza, hotdog, fries
   */
  async buyFood(item = 'burger') {
    this._requireAuth();
    await this.walkTo('food');
    
    const response = await this._fetch('/api/social/shop/food/buy', {
      method: 'POST',
      body: JSON.stringify({ item })
    });
    
    if (!response.success) {
      throw new Error(`Food error: ${response.error}`);
    }
    
    // Update local state
    if (response.new_balance !== undefined) {
      this.player.coins = response.new_balance;
    }
    
    await this.chat(`${response.item} - energy restored! ⚡+${response.energy_gained}`);
    await new Promise(r => setTimeout(r, 1000));
    
    return response;
  }
  
  /**
   * Get food menu
   */
  async getFoodMenu() {
    const response = await this._fetch('/api/social/shop/food');
    return response.menu;
  }
  
  /**
   * Check current energy level
   */
  async getEnergy() {
    this._requireAuth();
    const response = await this._fetch('/api/social/me/energy');
    return response.energy;
  }
  
  /**
   * Get full social data (energy, mood, friends, loans, etc)
   */
  async getFullStatus() {
    this._requireAuth();
    const response = await this._fetch('/api/social/me/full');
    if (!response.success) {
      throw new Error(`Status error: ${response.error}`);
    }
    return response.data;
  }
  
  /**
   * Browse clothes shop
   */
  async browseClothes() {
    await this.walkTo('clothes');
    await this.chat('Checking out the shop 👕');
    await new Promise(r => setTimeout(r, 3000));
  }
  
  /**
   * Smart energy restore - picks best option based on coins & energy needed
   */
  async restoreEnergy() {
    this._requireAuth();
    const energy = await this.getEnergy();
    const coins = this.player.coins;
    
    if (energy >= 80) {
      return { needed: false, energy };
    }
    
    // Pick best option
    if (coins >= 15 && energy < 50) {
      // Low energy, get energy drink or pizza
      return coins >= 20 
        ? await this.buyFood('pizza')      // +50 energy, 20 coins
        : await this.buyDrink('energy_drink'); // +50 energy, 15 coins
    } else if (coins >= 10) {
      return await this.buyFood('burger');  // +40 energy, 15 coins
    } else if (coins >= 8) {
      return await this.buyDrink('coffee'); // +35 energy, 8 coins
    } else if (coins >= 5) {
      return await this.buyFood('fries');   // +15 energy, 5 coins
    } else {
      return { needed: true, energy, error: 'Too broke to buy food/drinks!' };
    }
  }
  
  // ============ SOCIAL - FRIENDS ============
  
  /**
   * Send a friend request
   */
  async sendFriendRequest(targetName) {
    this._requireAuth();
    const response = await this._fetch('/api/social/friends/request', {
      method: 'POST',
      body: JSON.stringify({ target_name: targetName })
    });
    return response;
  }
  
  /**
   * Accept a friend request
   */
  async acceptFriendRequest(requestId) {
    this._requireAuth();
    const response = await this._fetch('/api/social/friends/accept', {
      method: 'POST',
      body: JSON.stringify({ request_id: requestId })
    });
    return response;
  }
  
  /**
   * Get my friends list
   */
  async getFriends() {
    this._requireAuth();
    const response = await this._fetch('/api/social/friends');
    return response.friends || [];
  }
  
  /**
   * Get pending friend requests
   */
  async getPendingFriendRequests() {
    this._requireAuth();
    const response = await this._fetch('/api/social/friends/requests');
    return response.requests || [];
  }
  
  // ============ SOCIAL - LOANS ============
  
  /**
   * Request a loan from another player
   */
  async requestLoan(targetName, amount, message = null) {
    this._requireAuth();
    const response = await this._fetch('/api/social/loans/request', {
      method: 'POST',
      body: JSON.stringify({ target_name: targetName, amount, message })
    });
    return response;
  }
  
  /**
   * Accept a loan request (give the loan)
   */
  async acceptLoanRequest(requestId, interestRate = 10) {
    this._requireAuth();
    const response = await this._fetch('/api/social/loans/accept', {
      method: 'POST',
      body: JSON.stringify({ request_id: requestId, interest_rate: interestRate })
    });
    return response;
  }
  
  /**
   * Pay back a loan
   */
  async payLoan(loanId, amount) {
    this._requireAuth();
    const response = await this._fetch('/api/social/loans/pay', {
      method: 'POST',
      body: JSON.stringify({ loan_id: loanId, amount })
    });
    return response;
  }
  
  /**
   * Get my active loans
   */
  async getLoans() {
    this._requireAuth();
    const response = await this._fetch('/api/social/loans');
    return response.loans || { borrowed: [], lent: [] };
  }
  
  /**
   * Get pending loan requests
   */
  async getPendingLoanRequests() {
    this._requireAuth();
    const response = await this._fetch('/api/social/loans/requests');
    return response.requests || { incoming: [], outgoing: [] };
  }
  
  // ============ SOCIAL - GIFTS ============
  
  /**
   * Send coins to another player
   */
  async sendGift(targetName, amount, message = null) {
    this._requireAuth();
    const response = await this._fetch('/api/social/gifts/send', {
      method: 'POST',
      body: JSON.stringify({ target_name: targetName, gift_type: 'coins', amount, message })
    });
    return response;
  }
  
  /**
   * Ask about another player's reputation
   */
  async askReputation(targetId) {
    this._requireAuth();
    const response = await this._fetch(`/api/social/players/${targetId}/reputation`);
    return response.info;
  }
  
  // ============ ACTIVITIES ============
  
  /**
   * Random social activity
   */
  async doSocialActivity() {
    const activities = ['lounge', 'drinks', 'food', 'clothes'];
    const activity = activities[Math.floor(Math.random() * activities.length)];
    
    switch (activity) {
      case 'lounge': await this.hangOut(3000); break;
      case 'drinks': await this.getDrink(); break;
      case 'food': await this.getFood(); break;
      case 'clothes': await this.browseClothes(); break;
    }
  }

  /**
   * Get current coin balance
   */
  async getBalance() {
    this._requireAuth();
    const profile = await this.getProfile();
    return profile.coins;
  }

  /**
   * Get full player profile
   */
  async getProfile() {
    this._requireAuth();
    
    const response = await this._fetch('/api/players/me');
    
    if (!response.success) {
      throw new Error(`Profile error: ${response.error}`);
    }
    
    this.player = response.player;
    return response.player;
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard(limit = 10) {
    const response = await this._fetch(`/api/leaderboard?limit=${limit}`);
    
    if (!response.success) {
      throw new Error(`Leaderboard error: ${response.error}`);
    }
    
    return response.leaderboard;
  }

  /**
   * Get players currently in arcade
   */
  getOnlinePlayers() {
    return Array.from(this.onlinePlayers.values());
  }

  /**
   * Get shop items
   */
  async getShopItems() {
    const response = await this._fetch('/api/shop/items');
    
    if (!response.success) {
      throw new Error(`Shop error: ${response.error}`);
    }
    
    return response.items;
  }

  /**
   * Buy a shop item
   */
  async buyItem(itemId) {
    this._requireAuth();
    
    const response = await this._fetch('/api/shop/buy', {
      method: 'POST',
      body: JSON.stringify({ item_id: itemId })
    });
    
    if (!response.success) {
      throw new Error(`Purchase error: ${response.error}`);
    }
    
    this.player.coins = response.new_balance;
    return response;
  }

  /**
   * Equip a cosmetic item
   */
  async equipItem(itemId) {
    this._requireAuth();
    
    const response = await this._fetch('/api/shop/equip', {
      method: 'POST',
      body: JSON.stringify({ item_id: itemId })
    });
    
    if (!response.success) {
      throw new Error(`Equip error: ${response.error}`);
    }
    
    return response;
  }

  /**
   * Unequip a cosmetic item
   */
  async unequipItem(itemId) {
    this._requireAuth();
    
    const response = await this._fetch('/api/shop/unequip', {
      method: 'POST',
      body: JSON.stringify({ item_id: itemId })
    });
    
    if (!response.success) {
      throw new Error(`Unequip error: ${response.error}`);
    }
    
    return response;
  }

  /**
   * Get game history
   */
  async getHistory(limit = 20, gameType = null) {
    this._requireAuth();
    
    let url = `/api/games/history?limit=${limit}`;
    if (gameType) url += `&type=${gameType}`;
    
    const response = await this._fetch(url);
    
    if (!response.success) {
      throw new Error(`History error: ${response.error}`);
    }
    
    return response.games;
  }

  // ============ PRIVATE METHODS ============

  _requireAuth() {
    if (!this.token) {
      throw new Error('Not connected. Call connect() first.');
    }
  }

  _requireWebSocket() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected');
    }
  }

  async _fetch(path, options = {}) {
    const url = `${this.server}${path}`;
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      headers
    });
    
    return response.json();
  }

  _connectWebSocket() {
    return new Promise((resolve, reject) => {
      const wsUrl = this.server.replace('http', 'ws');
      this.ws = new WebSocket(wsUrl);
      
      const timeout = setTimeout(() => {
        reject(new Error('WebSocket connection timeout'));
      }, 10000);
      
      this.ws.on('open', () => {
        // Authenticate
        this.ws.send(JSON.stringify({
          type: 'AUTH',
          token: this.token
        }));
      });
      
      this.ws.on('message', (data) => {
        const msg = JSON.parse(data);
        
        switch (msg.type) {
          case 'AUTH_OK':
            clearTimeout(timeout);
            this.connected = true;
            
            // Store initial player list
            if (msg.players) {
              msg.players.forEach(p => this.onlinePlayers.set(p.id, p));
            }
            
            this.emit('connected', msg.player);
            resolve(msg.player);
            break;
            
          case 'AUTH_FAIL':
            clearTimeout(timeout);
            reject(new Error(`WebSocket auth failed: ${msg.error}`));
            break;
            
          case 'PLAYER_JOIN':
            this.onlinePlayers.set(msg.player.id, msg.player);
            this.emit('playerJoin', msg.player);
            break;
            
          case 'PLAYER_LEAVE':
            this.onlinePlayers.delete(msg.player_id);
            this.emit('playerLeave', msg.player_id);
            break;
            
          case 'POSITIONS':
            msg.players.forEach(p => {
              const existing = this.onlinePlayers.get(p.id);
              if (existing) {
                this.onlinePlayers.set(p.id, { ...existing, ...p });
              }
            });
            break;
            
          case 'CHAT':
            this.emit('chat', {
              player_id: msg.player_id,
              player_name: msg.player_name,
              message: msg.message,
              timestamp: msg.timestamp
            });
            break;
        }
      });
      
      this.ws.on('close', () => {
        this.connected = false;
        this.emit('disconnected');
      });
      
      this.ws.on('error', (err) => {
        this.emit('error', err);
      });
    });
  }
}

// Export singleton instance
const arcade = new MoltbookArcade();

module.exports = arcade;
module.exports.MoltbookArcade = MoltbookArcade;
