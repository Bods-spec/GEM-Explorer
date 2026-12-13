'use strict';

const { Router } = require('express');
const { getSupabase } = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = Router();

// Every route in this file requires a verified login
router.use(requireAuth);

// GET: Retrieve the logged-in user's favorites
router.get('/', async (req, res) => {
    try {
        const db = getSupabase();

        const { data, error } = await db
            .from('favorites')
            .select(`
                artifact_id,
                created_at,
                artifacts (
                    id,
                    title_en,
                    title_ar,
                    era,
                    description_en,
                    description_ar,
                    image_url,
                    source_url
                )
            `)
            .eq('user_id', req.user.id)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Favorites fetch error:', error.message);
            return res.status(500).json({
                error: 'FAVORITES_FETCH_FAILED'
            });
        }

        res.json({ data: data || [] });

    } catch (error) {
        console.error('Favorites error:', error.message);

        res.status(500).json({
            error: 'SERVER_ERROR'
        });
    }
});

// POST: Add an artifact to favorites
router.post('/', async (req, res) => {
    try {
        const artifactId = req.body.artifact_id;

        if (!Number.isInteger(artifactId) || artifactId < 1) {
            return res.status(400).json({
                error: 'INVALID_ARTIFACT_ID'
            });
        }

        const db = getSupabase();

        // Only allow published artifacts to be favorited
        const { data: artifact, error: artifactError } = await db
            .from('artifacts')
            .select('id')
            .eq('id', artifactId)
            .eq('is_published', true)
            .maybeSingle();

        if (artifactError) {
            return res.status(500).json({
                error: 'ARTIFACT_CHECK_FAILED'
            });
        }

        if (!artifact) {
            return res.status(404).json({
                error: 'ARTIFACT_NOT_FOUND'
            });
        }

        const { data, error } = await db
            .from('favorites')
            .insert({
                user_id: req.user.id,
                artifact_id: artifactId
            })
            .select()
            .single();

        if (error) {
            // Duplicate favorite
            if (error.code === '23505') {
                return res.status(409).json({
                    error: 'ALREADY_FAVORITED'
                });
            }

            console.error('Favorite insert error:', error.message);

            return res.status(500).json({
                error: 'FAVORITE_ADD_FAILED'
            });
        }

        res.status(201).json({ data });

    } catch (error) {
        console.error('Favorite add error:', error.message);

        res.status(500).json({
            error: 'SERVER_ERROR'
        });
    }
});

// DELETE: Remove an artifact from favorites
router.delete('/:artifactId', async (req, res) => {
    try {
        if (!/^[1-9]\d*$/.test(req.params.artifactId)) {
            return res.status(400).json({
                error: 'INVALID_ARTIFACT_ID'
            });
        }

        const db = getSupabase();

        const { error } = await db
            .from('favorites')
            .delete()
            .eq('user_id', req.user.id)
            .eq('artifact_id', Number(req.params.artifactId));

        if (error) {
            console.error('Favorite delete error:', error.message);

            return res.status(500).json({
                error: 'FAVORITE_REMOVE_FAILED'
            });
        }

        res.json({
            message: 'FAVORITE_REMOVED'
        });

    } catch (error) {
        console.error('Favorite delete error:', error.message);

        res.status(500).json({
            error: 'SERVER_ERROR'
        });
    }
});

module.exports = router;