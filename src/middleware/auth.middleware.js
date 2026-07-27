/**
 * auth.middleware.js — Bearer-token authentication
 *
 * Compares the Authorization header against the WEBHOOK_SECRET env var.
 * If the token is missing or incorrect the request is rejected with 401.
 */

const { WEBHOOK_SECRET } = require('../config/env');
const logger = require('../utils/logger');

/**
 * Express middleware that enforces Bearer token auth.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  // ── Missing header ──────────────────────────────────────────────────
  if (!authHeader) {
    logger.warn('Auth failed — no Authorization header');
    return res.status(401).json({
      success: false,
      message: 'Unauthorized — missing Authorization header',
    });
  }

  // ── Malformed header ────────────────────────────────────────────────
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    logger.warn('Auth failed — malformed Authorization header');
    return res.status(401).json({
      success: false,
      message: 'Unauthorized — expected "Bearer <token>"',
    });
  }

  // ── Token mismatch ─────────────────────────────────────────────────
  const token = parts[1];
  let expectedSecret = WEBHOOK_SECRET;

  const crmName = req.params.crm;
  if (crmName) {
    try {
      const { getConfig } = require('../config/config-loader');
      const crmConfig = getConfig(crmName);
      if (crmConfig && crmConfig.secret) {
        expectedSecret = crmConfig.secret;
      }
    } catch (err) {
      logger.error(`Error loading connector config for auth verification: ${err.message}`);
    }
  }

  if (token !== expectedSecret) {
    logger.warn('Auth failed — invalid token');
    return res.status(401).json({
      success: false,
      message: 'Unauthorized — invalid token',
    });
  }

  next();
}

module.exports = authMiddleware;
