const logger = require('../utils/logger');
const PipelineEngine = require('../pipeline/PipelineEngine');
// If we had multiple pipelines, we'd import them here.
// For now, we reuse the primary pipeline configured in crm.controller.js 
// We will export a method that configures and returns it for clarity later.

class EventDispatcher {
  /**
   * Routes an incoming payload to the appropriate pipeline based on event type.
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @param {Object} defaultPipeline - The standard pipeline to execute
   */
  static async dispatch(req, res, defaultPipeline) {
    const rawPayload = req.body || {};
    // Try to infer event type from common fields
    const eventType = rawPayload.event || rawPayload.triggerType || rawPayload.eventType || 'Case Created';
    
    logger.info(`[EventDispatcher] Routing event: ${eventType}`);

    // In a mature system, we would select different pipelines based on eventType
    // e.g., if (eventType === 'Case Closed') return CloseCasePipeline.execute(req, res);
    
    // For now, route everything through the default unified pipeline
    await defaultPipeline.execute(req, res);
  }
}

module.exports = EventDispatcher;
