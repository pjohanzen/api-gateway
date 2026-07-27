const logger = require('../../utils/logger');

async function filterPayloadStage(context) {
  const startTime = Date.now();
  
  const raw = context.rawPayload;
  const config = context.connectorConfig;

  // If the connector specifies a triggerType to filter on
  if (config && config.triggerType) {
    const incomingType = raw.event || raw.triggerType || raw.eventType;
    if (incomingType && incomingType !== config.triggerType) {
      logger.info(`[Pipeline:${context.requestId}] Payload ignored due to trigger type: expected '${config.triggerType}', got '${incomingType}'`);
      
      context.res.status(200).json({
        success: true,
        skipped: true,
        message: `Event ignored due to trigger type mismatch. Expected: ${config.triggerType}`,
      });
      context.transitionState('COMPLETED');
      context.skipRemaining = true;
      return;
    }
  }

  context.metrics.filterTime = Date.now() - startTime;
}

module.exports = filterPayloadStage;
