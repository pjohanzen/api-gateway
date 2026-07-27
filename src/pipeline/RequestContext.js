const crypto = require('crypto');
const { StateMachine, STATES } = require('./StateMachine');
const TransactionManager = require('../services/TransactionManager');
const logger = require('../utils/logger');

/**
 * RequestContext
 * Holds the state of a request as it flows through the pipeline stages.
 */
class RequestContext {
  constructor(req, res) {
    this.requestId = crypto.randomUUID();
    this.req = req;
    this.res = res;
    
    // Processing State Machine
    this.stateMachine = new StateMachine();
    
    // Core payload data
    this.rawPayload = req.body || {};
    this.connectorName = null;
    this.connectorConfig = null;
    this.connectorMetadata = null;
    this.connectorHooks = null;
    
    // Transformed data
    this.validationResult = null;
    this.mappedPayload = null;
    this.internalModel = null;
    
    // Dispatch results
    this.personId = null;
    this.dealId = null;
    
    // Control flags
    this.isIdempotentHit = false;
    this.skipRemaining = false; // Set to true if a stage handles the response completely
    
    // Telemetry
    this.startTime = Date.now();
    this.metrics = {
      validationTime: 0,
      transformationTime: 0,
      rulesTime: 0,
      dispatchTime: 0,
    };
    
    // Errors
    this.errors = [];

    // Initialize Transaction
    TransactionManager.startTransaction(
      this.requestId, 
      this.connectorName || 'Unknown', 
      this.rawPayload.event || this.rawPayload.triggerType || this.rawPayload.eventType || 'Unknown', 
      this.requestId
    );
  }

  setConnectorName(name) {
    this.connectorName = name;
    this.updateTransaction();
  }

  transitionState(newState) {
    try {
      this.stateMachine.transition(newState);
      this.updateTransaction();
    } catch (err) {
      logger.error(`[Pipeline:${this.requestId}] State transition failed: ${err.message}`);
      this.addError(err);
      throw err;
    }
  }

  updateTransaction() {
    TransactionManager.updateTransaction(
      this.requestId,
      this.stateMachine.getCurrentState(),
      this.stateMachine.getHistory(),
      this.getProcessingTime()
    );
  }

  addError(error) {
    this.errors.push(error);
  }

  getProcessingTime() {
    return Date.now() - this.startTime;
  }
}

module.exports = RequestContext;
