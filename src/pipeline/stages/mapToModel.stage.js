const TransformationEngine = require('../../engine/TransformationEngine');
const logger = require('../../utils/logger');

async function mapToModelStage(context) {
  const startTime = Date.now();
  
  if (context.connectorHooks && typeof context.connectorHooks.beforeMap === 'function') {
    context.rawPayload = context.connectorHooks.beforeMap(context.rawPayload);
  }

  // If connector provides its own transform, use it for backward compatibility
  if (context.connectorHooks && typeof context.connectorHooks.transform === 'function') {
    context.internalModel = context.connectorHooks.transform(context.rawPayload);
  } else {
    // Otherwise use the TransformationEngine driven by config.json
    const mappingConfig = (context.connectorConfig && context.connectorConfig.fieldMapping) || {};
    context.internalModel = TransformationEngine.execute(context.rawPayload, mappingConfig);
  }

  if (context.connectorHooks && typeof context.connectorHooks.afterMap === 'function') {
    context.internalModel = context.connectorHooks.afterMap(context.internalModel);
  }

  context.metrics.transformationTime = Date.now() - startTime;
  context.transitionState('MAPPED');
  logger.debug(`[Pipeline:${context.requestId}] Payload mapped in ${context.metrics.transformationTime}ms`);
}

module.exports = mapToModelStage;
