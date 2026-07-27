const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'retry_queue.json');

class RetryQueue {
  constructor() {
    this.queue = [];
    this.init();
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      try {
        this.queue = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      } catch (err) {
        logger.error(`[RetryQueue] Failed to load queue: ${err.message}`);
        this.queue = [];
      }
    }
  }

  save() {
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(this.queue, null, 2));
    } catch (err) {
      logger.error(`[RetryQueue] Failed to save queue: ${err.message}`);
    }
  }

  enqueue(context, error) {
    const config = context.connectorConfig || {};
    const policy = config.retryPolicy || { maxRetries: 3, delayMs: 5000 };
    
    // Check if this request is already in the queue being retried
    let item = this.queue.find(q => q.requestId === context.requestId);
    
    if (!item) {
      item = {
        requestId: context.requestId,
        connector: context.connectorName,
        payload: context.rawPayload,
        retryCount: 0,
        maxRetries: policy.maxRetries,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      this.queue.push(item);
    }

    item.retryCount++;
    item.lastError = error.message;
    item.nextRetryAt = new Date(Date.now() + policy.delayMs).toISOString();

    if (item.retryCount > item.maxRetries) {
      logger.warn(`[RetryQueue:${item.requestId}] Max retries exceeded. Moving to DLQ.`);
      this.removeFromQueue(item.requestId);
      const DLQ = require('./DeadLetterQueue');
      DLQ.enqueue(item);
      return false; // Did not retry
    }

    this.save();
    logger.info(`[RetryQueue:${item.requestId}] Enqueued for retry ${item.retryCount}/${item.maxRetries}`);
    return true;
  }

  removeFromQueue(requestId) {
    this.queue = this.queue.filter(q => q.requestId !== requestId);
    this.save();
  }
}

module.exports = new RetryQueue();
