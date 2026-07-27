/**
 * integration.routes.js — Route definitions for the integration API
 *
 * Mounts the auth middleware and wires POST /api/new-case to the controller.
 */

const { Router } = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const { handleCrmNewCase } = require('../controllers/crm.controller');

const router = Router();

/**
 * POST /api/new-case
 * Receives a funeral-case payload, maps it, and pushes it to Pipedrive.
 */
router.post('/new-case', authMiddleware, (req, res, next) => {
  req.params.crm = 'generic';
  next();
}, handleCrmNewCase);

module.exports = router;
