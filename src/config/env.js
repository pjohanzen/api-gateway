/**
 * env.js — Centralised environment configuration
 *
 * Loads variables from .env via dotenv and re-exports them so the rest of the
 * application never reads process.env directly.  Any new env var should be
 * added here and in .env.example.
 */

const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  /** Express listen port */
  PORT: process.env.PORT || 3000,

  /** Pipedrive API token (v1 token auth) */
  PIPEDRIVE_API_TOKEN: process.env.PIPEDRIVE_API_TOKEN,

  /** Pipedrive company subdomain (e.g. "acme" → acme.pipedrive.com) */
  PIPEDRIVE_DOMAIN: process.env.PIPEDRIVE_DOMAIN,

  /** Shared secret expected in the Authorization header */
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,

  /** If 'true', intercept Pipedrive calls and return mock success objects */
  MOCK_PIPEDRIVE: process.env.MOCK_PIPEDRIVE || 'false',
};
