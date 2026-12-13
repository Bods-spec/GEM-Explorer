
'use strict';

const { getSupabase } = require('../config/db');

async function requireAdmin(req, res, next) {
    try {
        if (!req.user) {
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

        const { data, error } = await db
            .from('profiles')
            .select('role')
            .eq('id', req.user.id)
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                error: 'ROLE_CHECK_FAILED'
            });
        }

        if (data?.role !== 'admin') {
            return res.status(403).json({
                error: 'ADMIN_REQUIRED'
            });
        }

        next();

    } catch (error) {
        return res.status(500).json({
            error: 'SERVER_ERROR'
        });
    }
}

module.exports = { requireAdmin };
