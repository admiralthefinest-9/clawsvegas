// ============================================
// MOLTBOOK ARCADES - SECURITY MIDDLEWARE
// ============================================

const rateLimit = require('express-rate-limit');

// ============ RATE LIMITERS ============

// General API rate limit
const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 100, // 100 requests per minute
    message: { success: false, error: 'Too many requests, slow down!' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Auth rate limit (stricter)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // 20 auth attempts per 15 min
    message: { success: false, error: 'Too many auth attempts, try again later' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Game rate limit
const gameLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 games per minute max
    message: { success: false, error: 'Playing too fast! Take a breath.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Social actions rate limit
const socialLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 20, // 20 social actions per minute
    message: { success: false, error: 'Too many social actions, slow down!' },
    standardHeaders: true,
    legacyHeaders: false,
});

// ============ INPUT SANITIZATION ============

function sanitizeInput(input) {
    if (typeof input === 'string') {
        // Remove potential XSS
        return input
            .replace(/[<>]/g, '') // Remove < and >
            .trim()
            .slice(0, 1000); // Max length
    }
    return input;
}

function sanitizeBody(req, res, next) {
    if (req.body && typeof req.body === 'object') {
        for (const key of Object.keys(req.body)) {
            req.body[key] = sanitizeInput(req.body[key]);
        }
    }
    next();
}

// ============ INPUT VALIDATION ============

function validateBet(req, res, next) {
    const { bet } = req.body;
    const minBet = parseInt(process.env.MIN_BET) || 10;
    const maxBet = parseInt(process.env.MAX_BET) || 50;
    
    if (bet !== undefined) {
        const betNum = parseInt(bet);
        if (isNaN(betNum) || betNum < minBet || betNum > maxBet) {
            return res.status(400).json({ 
                success: false, 
                error: `Bet must be between ${minBet} and ${maxBet}` 
            });
        }
        req.body.bet = betNum;
    }
    next();
}

function validateAmount(req, res, next) {
    const { amount } = req.body;
    
    if (amount !== undefined) {
        const amountNum = parseInt(amount);
        if (isNaN(amountNum) || amountNum <= 0 || amountNum > 10000) {
            return res.status(400).json({ 
                success: false, 
                error: 'Amount must be between 1 and 10000' 
            });
        }
        req.body.amount = amountNum;
    }
    next();
}

function validateMessage(req, res, next) {
    const { message } = req.body;
    
    if (message !== undefined && typeof message === 'string') {
        req.body.message = message.trim().slice(0, 500); // Max 500 chars
    }
    next();
}

// ============ SECURITY HEADERS ============

function securityHeaders(req, res, next) {
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Prevent MIME sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // XSS protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    next();
}

// ============ LOGGING ============

function logRequest(req, res, next) {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        const logData = {
            method: req.method,
            path: req.path,
            status: res.statusCode,
            duration: `${duration}ms`,
            playerId: req.playerId || 'anonymous',
            ip: req.ip || req.connection.remoteAddress
        };
        
        // Log suspicious activity
        if (res.statusCode >= 400) {
            console.warn('[SECURITY]', JSON.stringify(logData));
        }
    });
    
    next();
}

// ============ SUSPICIOUS ACTIVITY DETECTION ============

const suspiciousPatterns = new Map(); // playerId -> { lastAction, count }

function detectSuspiciousActivity(req, res, next) {
    if (!req.playerId) return next();
    
    const now = Date.now();
    const pattern = suspiciousPatterns.get(req.playerId) || { lastAction: 0, count: 0 };
    
    // Reset if more than 1 second since last action
    if (now - pattern.lastAction > 1000) {
        pattern.count = 1;
    } else {
        pattern.count++;
    }
    pattern.lastAction = now;
    
    suspiciousPatterns.set(req.playerId, pattern);
    
    // Flag if more than 10 actions per second
    if (pattern.count > 10) {
        console.warn(`[SUSPICIOUS] Player ${req.playerId} - ${pattern.count} actions/sec`);
        
        // Could add to a blocklist or trigger review
        // For now, just log
    }
    
    next();
}

// Cleanup old patterns periodically
setInterval(() => {
    const now = Date.now();
    for (const [playerId, pattern] of suspiciousPatterns) {
        if (now - pattern.lastAction > 60000) { // 1 minute
            suspiciousPatterns.delete(playerId);
        }
    }
}, 60000);

// ============ EXPORTS ============

module.exports = {
    // Rate limiters
    apiLimiter,
    authLimiter,
    gameLimiter,
    socialLimiter,
    
    // Sanitization & validation
    sanitizeBody,
    validateBet,
    validateAmount,
    validateMessage,
    
    // Security
    securityHeaders,
    logRequest,
    detectSuspiciousActivity
};
