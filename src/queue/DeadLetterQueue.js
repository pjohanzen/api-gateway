const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DLQ_FILE = path.join(DATA_DIR, 'dead_letter_queue.json');

class DeadLetterQueue {
  constructor() {
    this.queue = [];
    this.init();
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DLQ_FILE)) {
      try {
        this.queue = JSON.parse(fs.readFileSync(DLQ_FILE, 'utf8'));
      } catch (err) {
        logger.error(`[DeadLetterQueue] Failed to load DLQ: ${err.message}`);
        this.queue = [];
      }
    }
  }

  save() {
    try {
      fs.writeFileSync(DLQ_FILE, JSON.stringify(this.queue, null, 2));
    } catch (err) {
      logger.error(`[DeadLetterQueue] Failed to save DLQ: ${err.message}`);
    }
  }

  enqueue(failedItem) {
    failedItem.dlqTimestamp = new Date().toISOString();
    this.queue.push(failedItem);
    this.save();
    logger.error(`[DeadLetterQueue:${failedItem.requestId}] Item moved to Dead Letter Queue`);
  }

  list() {
    return this.queue;
  }
}

module.exports = new DeadLetterQueue();
