const logger = require('../../utils/logger');

async function validatePayloadStage(context) {
  const startTime = Date.now();
  
  // Custom validation hook from connector
  if (context.connectorHooks && typeof context.connectorHooks.validate === 'function') {
    const validation = context.connectorHooks.validate(context.rawPayload);
    if (!validation.valid) {
      logger.warn(`[Pipeline:${context.requestId}] Validation failed: ${validation.missing ? validation.missing.join(', ') : 'Unknown'}`);
      
      context.validationResult = validation;
      const error = new Error(`Missing required fields: ${validation.missing ? validation.missing.join(', ') : 'Unknown'}`);
      error.statusCode = 400;
      throw error;
    }
    context.validationResult = validation;
  }

  // TODO: Add JSON Schema validation here in the future using ajv

  context.metrics.validationTime = Date.now() - startTime;
  context.transitionState('VALIDATED');
  logger.debug(`[Pipeline:${context.requestId}] Payload validated in ${context.metrics.validationTime}ms`);
}

module.exports = validatePayloadStage;
