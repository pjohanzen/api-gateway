/**
 * request-history.service.js — Request history persistence
 *
 * Records every webhook request with full context for debugging and
 * analytics. Persists to data/request_history.json and loads on startup.
 *
 * Each entry contains:
 *   requestId, timestamp, crm, endpoint, status, processingTimeMs,
 *   organizationId, personId, dealId, errorMessage,
 *   rawPayload, mappedPayload, validationResult, pipedriveResponse
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const logger = require('../utils/logger');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'request_history.json');
const MAX_ENTRIES = 500; // Cap history to prevent unbounded growth

/** In-memory history store */
let history = [];

/**
 * Ensure the data directory exists and load history from disk.
 */
function init() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(HISTORY_FILE)) {
      const raw = fs.readFileSync(HISTORY_FILE, 'utf8');
      history = JSON.parse(raw);
      if (!Array.isArray(history)) {
        history = [];
      }
    }
  } catch (error) {
    logger.error(`Failed to load request history: ${error.message}`);
    history = [];
  }
}

/**
 * Persist current history to disk.
 */
function save() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');
  } catch (error) {
    logger.error(`Failed to save request history: ${error.message}`);
  }
}

/**
 * Generate a short unique request ID.
 * @returns {string}
 */
function generateRequestId() {
  return `req_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Add a new entry to the request history.
 *
 * @param {Object} entry
 * @param {string} entry.crm            — CRM name (e.g. 'generic', 'kindred')
 * @param {string} entry.endpoint       — Request path
 * @param {number} entry.status         — HTTP status code
 * @param {number} entry.processingTimeMs — Time to process in ms
 * @param {number|null} entry.organizationId
 * @param {number|null} entry.personId
 * @param {number|null} entry.dealId
 * @param {string|null} entry.errorMessage
 * @param {Object} entry.rawPayload
 * @param {Object} entry.mappedPayload
 * @param {Object} entry.validationResult
 * @param {Object} entry.pipedriveResponse
 * @returns {Object} — The saved entry with requestId and timestamp
 */
function addEntry(entry) {
  const record = {
    requestId: generateRequestId(),
    timestamp: new Date().toISOString(),
    crm: entry.crm || 'generic',
    endpoint: entry.endpoint || '',
    status: entry.status || 0,
    processingTimeMs: entry.processingTimeMs || 0,
    organizationId: entry.organizationId || null,
    personId: entry.personId || null,
    dealId: entry.dealId || null,
    errorMessage: entry.errorMessage || null,
    rawPayload: entry.rawPayload || null,
    mappedPayload: entry.mappedPayload || null,
    validationResult: entry.validationResult || null,
    pipedriveResponse: entry.pipedriveResponse || null,
  };

  // Prepend so newest is first
  history.unshift(record);

  // Cap total entries
  if (history.length > MAX_ENTRIES) {
    history = history.slice(0, MAX_ENTRIES);
  }

  save();
  return record;
}

/**
 * Get all history entries (newest first).
 * @returns {Object[]}
 */
function getAll() {
  return history;
}

/**
 * Get a single entry by request ID.
 * @param {string} requestId
 * @returns {Object|null}
 */
function getById(requestId) {
  return history.find((e) => e.requestId === requestId) || null;
}

/**
 * Get the most recent entry.
 * @returns {Object|null}
 */
function getLatest() {
  return history.length > 0 ? history[0] : null;
}

/**
 * Compute aggregate stats for the dashboard.
 * @returns {Object}
 */
function getStats() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const todayEntries = history.filter((e) => new Date(e.timestamp) >= todayStart);
  const successful = todayEntries.filter((e) => e.status >= 200 && e.status < 300);
  const failed = todayEntries.filter((e) => e.status >= 400);

  const totalTime = todayEntries.reduce((sum, e) => sum + (e.processingTimeMs || 0), 0);
  const avgResponseTime = todayEntries.length > 0
    ? Math.round(totalTime / todayEntries.length)
    : 0;

  return {
    totalRequests: history.length,
    requestsToday: todayEntries.length,
    successfulToday: successful.length,
    failedToday: failed.length,
    avgResponseTimeMs: avgResponseTime,
  };
}

// Load history on module init
init();

module.exports = {
  addEntry,
  getAll,
  getById,
  getLatest,
  getStats,
  generateRequestId,
};
