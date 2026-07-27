const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'idempotency.json');

class IdempotencyStore {
  constructor() {
    this.store = {};
    this.init();
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      try {
        this.store = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      } catch (err) {
        logger.error(`[IdempotencyStore] Failed to load store: ${err.message}`);
        this.store = {};
      }
    }
  }

  save() {
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(this.store, null, 2));
    } catch (err) {
      logger.error(`[IdempotencyStore] Failed to save store: ${err.message}`);
    }
  }

  /**
   * Generates a unique key for the request.
   */
  generateKey(connectorName, payload, config) {
    // Basic deduplication: Use the mapped caseId or the raw id
    // We can also use a specific eventId if provided
    let dedupeKey = payload.eventId || payload.id || payload.caseId;
    
    // Fallback: hash the payload
    if (!dedupeKey) {
      const crypto = require('crypto');
      dedupeKey = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    }

    return `${connectorName}_${dedupeKey}`;
  }

  /**
   * Check if a request has already been processed.
   */
  hasProcessed(key) {
    return !!this.store[key];
  }

  /**
   * Mark a request as processed.
   */
  markProcessed(key, resultData) {
    this.store[key] = {
      timestamp: new Date().toISOString(),
      result: resultData
    };
    this.save();
  }
}

module.exports = new IdempotencyStore();
