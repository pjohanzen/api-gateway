const RequestContext = require('./RequestContext');
const logger = require('../utils/logger');

/**
 * PipelineEngine
 * Sequentially executes isolated middleware stages.
 */
class PipelineEngine {
  constructor() {
    this.stages = [];
  }

  /**
   * Register a new stage in the pipeline.
   * @param {Function} stageFn - An async function(context)
   */
  use(stageFn) {
    this.stages.push(stageFn);
    return this;
  }

  /**
   * Execute the pipeline for a given request.
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async execute(req, res) {
    const context = new RequestContext(req, res);
    
    // Auth already happened in middleware before PipelineEngine
    context.transitionState('AUTHENTICATED');

    try {
      for (const stage of this.stages) {
        if (context.skipRemaining || res.headersSent) {
          break;
        }

        const stageName = stage.name || 'anonymous_stage';
        logger.debug(`[Pipeline:${context.requestId}] Executing stage: ${stageName}`);

        try {
          await stage(context);
        } catch (stageError) {
          logger.error(`[Pipeline:${context.requestId}] Error in stage ${stageName}: ${stageError.message}`);
          context.addError(stageError);
          // Assuming any thrown error in a stage halts the pipeline completely
          throw stageError; 
        }
      }
    } catch (error) {
      const currentState = context.stateMachine.getCurrentState();
      if (!['RETRYING', 'DEAD_LETTER', 'FAILED'].includes(currentState)) {
        context.transitionState('FAILED');
      }
      if (!res.headersSent) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({
          success: false,
          message: error.message || 'Internal pipeline error',
        });
      }
    }
    
    return context;
  }
}

module.exports = PipelineEngine;
