/**
 * app.js — Express application setup
 *
 * Creates and configures the Express app (middleware, routes, error handling)
 * but does NOT start listening — that responsibility belongs to server.js.
 * This separation makes the app easier to test.
 */

const express = require('express');
const logger = require('./utils/logger');
const integrationRoutes = require('./routes/integration.routes');
const crmRoutes = require('./routes/crm.routes');

const app = express();

// ── Global middleware ────────────────────────────────────────────────────────
app.use(express.json());

// Log every incoming request
app.use((req, _res, next) => {
  logger.info(`→ ${req.method} ${req.originalUrl}`);
  next();
});

// ── Routes ──────────────────────────────────────────────────────────────────

// Legacy routes (v1.0 backwards compatibility — DO NOT MODIFY)
app.use('/api', integrationRoutes);

// API v1 versioned routes (same controller as legacy)
app.use('/api/v1', integrationRoutes);

// CRM-specific routes: /api/kindred/new-case, /api/gather/new-case, etc.
app.use('/api', crmRoutes);

// CRM-specific versioned routes: /api/v1/kindred/new-case, etc.
app.use('/api/v1', crmRoutes);

// ── Health-check (handy for uptime monitors) ────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 catch-all ───────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global error handler ────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ success: false, message: 'Internal server error' });
});

module.exports = app;
