/**
 * crm.routes.js — CRM-specific route definitions
 *
 * Mounts parameterised routes for CRM-specific endpoints:
 *   POST /api/:crm/new-case
 *
 * Each CRM name is resolved to its connector module at request time.
 * Auth middleware is applied identically to the legacy route.
 */

const { Router } = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const { handleCrmNewCase } = require('../controllers/crm.controller');

const router = Router();

/**
 * POST /api/:crm/new-case
 * CRM-specific webhook endpoint.
 * :crm is resolved to a connector (e.g. kindred, gather, passare, srs)
 */
router.post('/:crm/new-case', authMiddleware, handleCrmNewCase);

module.exports = router;
