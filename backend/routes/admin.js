
'use strict';

const { Router } = require('express');
const { getSupabase } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get('/stats', async (req, res) => {
    try {
        const db = getSupabase();

        const tables = [
            'artifacts',
            'profiles',
            'bookings',
            'favorites'
        ];

        const results = await Promise.all(
            tables.map(table =>
                db.from(table).select('*', {
                    count: 'exact',
                    head: true
                })
            )
        );

        if (results.some(result => result.error)) {
            return res.status(500).json({
                error: 'STATS_FETCH_FAILED'
            });
        }

        res.set('Cache-Control', 'no-store');

        res.json({
            success: true,
            stats: {
                artifacts: results[0].count,
                users: results[1].count,
                bookings: results[2].count,
                favorites: results[3].count
            }
        });

    } catch (error) {
        res.status(500).json({
            error: 'SERVER_ERROR'
        });
    }
});

module.exports = router;
