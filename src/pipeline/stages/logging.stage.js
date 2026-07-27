const requestHistory = require('../../services/request-history.service');
const logger = require('../../utils/logger');

async function loggingStage(context) {
  try {
    const status = context.res.statusCode || (context.errors.length > 0 ? 500 : 200);
    const errorMessage = context.errors.length > 0 ? context.errors.map(e => e.message).join('; ') : null;

    requestHistory.addEntry({
      crm: context.connectorName,
      endpoint: context.req.originalUrl,
      status: status,
      processingTimeMs: context.getProcessingTime(),
      rawPayload: context.rawPayload,
      mappedPayload: context.internalModel,
      validationResult: context.validationResult,
      personId: context.personId,
      dealId: context.dealId,
      errorMessage: errorMessage
    });

  } catch (err) {
    logger.error(`[Pipeline:${context.requestId}] Failed to log request history: ${err.message}`);
  }
}

module.exports = loggingStage;
