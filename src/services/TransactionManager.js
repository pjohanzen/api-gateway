const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const TRANSACTIONS_FILE = path.join(__dirname, '..', '..', 'data', 'transactions.json');

class TransactionManager {
  constructor() {
    this.ensureDataDir();
  }

  ensureDataDir() {
    const dataDir = path.dirname(TRANSACTIONS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(TRANSACTIONS_FILE)) {
      fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify([]));
    }
  }

  _readTransactions() {
    try {
      const data = fs.readFileSync(TRANSACTIONS_FILE, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      logger.error(`[TransactionManager] Failed to read transactions: ${err.message}`);
      return [];
    }
  }

  _writeTransactions(transactions) {
    try {
      // Keep only the latest 1000 transactions to prevent file bloat
      if (transactions.length > 1000) {
        transactions = transactions.slice(-1000);
      }
      fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify(transactions, null, 2));
    } catch (err) {
      logger.error(`[TransactionManager] Failed to write transactions: ${err.message}`);
    }
  }

  startTransaction(transactionId, connectorName, eventType, correlationId = null) {
    const transactions = this._readTransactions();
    
    const newTx = {
      id: transactionId,
      connector: connectorName,
      eventType: eventType || 'Unknown',
      status: 'RECEIVED',
      timestamp: new Date().toISOString(),
      durationMs: 0,
      correlationId: correlationId || transactionId,
      stateHistory: []
    };

    transactions.push(newTx);
    this._writeTransactions(transactions);
    return newTx;
  }

  updateTransaction(transactionId, newState, stateHistory, durationMs) {
    const transactions = this._readTransactions();
    const tx = transactions.find(t => t.id === transactionId);
    
    if (tx) {
      tx.status = newState;
      tx.stateHistory = stateHistory;
      tx.durationMs = durationMs;
      this._writeTransactions(transactions);
      return tx;
    }
    
    return null;
  }

  getTransactions() {
    return this._readTransactions();
  }
}

module.exports = new TransactionManager();
