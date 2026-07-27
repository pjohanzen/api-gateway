/**
 * server.js — Application entry point
 *
 * Loads environment variables, ensures the logs directory exists,
 * and starts the Express server.
 */

const fs = require('fs');
const path = require('path');
const { PORT } = require('./config/env');
const app = require('./app');
const logger = require('./utils/logger');

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// ── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🚀  FCA Integration server running on port ${PORT}`);
  logger.info(`    Health check → http://localhost:${PORT}/health`);
  logger.info(`    New case     → POST http://localhost:${PORT}/api/new-case`);
});
