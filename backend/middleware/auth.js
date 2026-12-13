'use strict';

const { getSupabase } = require('../config/db');

async function requireAuth(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'AUTH_REQUIRED'
            });
        }

        const token = authorization.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                error: 'AUTH_REQUIRED'
            });
        }

        const db = getSupabase();

        if (!db) {
            return res.status(503).json({
                error: 'DATABASE_NOT_CONFIGURED'
            });
        }

        const { data, error } = await db.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                error: 'INVALID_TOKEN'
            });
        }

        req.user = data.user;

        next();
    } catch (error) {
        console.error('Authentication error:', error.message);

        return res.status(500).json({
            error: 'AUTH_VERIFICATION_FAILED'
        });
    }
}

module.exports = { requireAuth };