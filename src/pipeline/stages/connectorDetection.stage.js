const { getConnector, hasConnector } = require('../../connectors');
const logger = require('../../utils/logger');

async function connectorDetectionStage(context) {
  const crmName = context.req.params.crm;
  
  if (!crmName) {
    logger.warn(`[Pipeline:${context.requestId}] No CRM specified in route parameters`);
    const error = new Error('No CRM connector specified');
    error.statusCode = 400;
    throw error;
  }

  if (!hasConnector(crmName)) {
    logger.warn(`[Pipeline:${context.requestId}] Unknown CRM connector: ${crmName}`);
    const error = new Error(`Unknown CRM connector: ${crmName}`);
    error.statusCode = 404;
    throw error;
  }

  const connector = getConnector(crmName);
  
  if (connector.config && connector.config.enabled === false) {
    logger.warn(`[Pipeline:${context.requestId}] Connector ${crmName} is disabled`);
    const error = new Error(`CRM connector "${crmName}" is disabled`);
    error.statusCode = 403;
    throw error;
  }

  context.connectorName = crmName;
  context.connectorConfig = connector.config;
  context.connectorMetadata = connector.metadata;
  context.connectorHooks = connector.hooks;
  
  logger.debug(`[Pipeline:${context.requestId}] Detected connector: ${crmName}`);
}

module.exports = connectorDetectionStage;
