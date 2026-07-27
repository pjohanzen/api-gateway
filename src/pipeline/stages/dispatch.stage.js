const PipedriveAdapter = require('../../adapters/PipedriveAdapter');
const RetryQueue = require('../../queue/RetryQueue');
const logger = require('../../utils/logger');

async function dispatchStage(context) {
  const startTime = Date.now();
  
  try {
    context.transitionState('DISPATCHING');
    // Currently hardcoded to Pipedrive, but this can be extended 
    // to check context.connectorConfig for destination preferences.
    const result = await PipedriveAdapter.dispatch(context);
    
    // Successfully dispatched, write response
    context.res.status(201).json({
      success: true,
      message: result.personCreated 
        ? 'Person and Deal created successfully'
        : 'Deal created successfully (existing Person found)',
      crm: context.connectorMetadata ? context.connectorMetadata.name : context.connectorName,
      personId: result.personId,
      dealId: result.dealId
    });

    context.transitionState('COMPLETED');

  } catch (error) {
    logger.error(`[Pipeline:${context.requestId}] Dispatch failed: ${error.message}`);
    
    // Add to retry queue
    const willRetry = RetryQueue.enqueue(context, error);
    if (willRetry) {
      context.transitionState('RETRYING');
    } else {
      context.transitionState('FAILED'); // Or DEAD_LETTER
    }

    const statusCode = error.response?.status || error.statusCode || 500;
    const detail = error.response?.data?.error || error.message || 'Internal server error';
    
    context.res.status(statusCode).json({
      success: false,
      message: willRetry ? 'Failed to dispatch, queued for retry' : 'Failed to dispatch permanently',
      error: detail
    });

    throw error;
  }

  context.metrics.dispatchTime = Date.now() - startTime;
  logger.debug(`[Pipeline:${context.requestId}] Dispatched in ${context.metrics.dispatchTime}ms`);
}

module.exports = dispatchStage;
