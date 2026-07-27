const IdempotencyStore = require('../../queue/IdempotencyStore');
const logger = require('../../utils/logger');

async function detectDuplicatesStage(context) {
  const key = IdempotencyStore.generateKey(context.connectorName, context.rawPayload, context.connectorConfig);
  
  if (IdempotencyStore.hasProcessed(key)) {
    logger.info(`[Pipeline:${context.requestId}] Duplicate detected. Safely skipping. Key: ${key}`);
    context.isIdempotentHit = true;
    context.skipRemaining = true;
    
    // Return a success response identical to how it would look originally
    context.res.status(200).json({
      success: true,
      message: 'Duplicate request safely ignored',
      skipped: true
    });
  } else {
    context.idempotencyKey = key;
  }
}

module.exports = detectDuplicatesStage;
