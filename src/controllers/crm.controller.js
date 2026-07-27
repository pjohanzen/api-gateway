/**
 * crm.controller.js — Middleware Pipeline Controller
 *
 * Handles requests from CRM-specific endpoints (e.g. /api/kindred/new-case)
 * by routing them through the standardized PipelineEngine.
 */

const PipelineEngine = require('../pipeline/PipelineEngine');
const StageRegistry = require('../pipeline/StageRegistry');
const { getConnector } = require('../connectors');
const EventDispatcher = require('../events/EventDispatcher');
const logger = require('../utils/logger');

const defaultPipelineNames = [
  'connectorDetection',
  'filterPayload',
  'validatePayload',
  'mapToModel',
  'applyRules',
  'detectDuplicates',
  'dispatch',
  'logging',
  'metrics'
];

/**
 * POST /api/:crm/new-case handler
 */
async function handleCrmNewCase(req, res) {
  const crmName = req.params.crm;
  const connector = getConnector(crmName);
  
  let pipelineNames = defaultPipelineNames;
  
  if (connector && connector.config && Array.isArray(connector.config.pipeline)) {
    pipelineNames = connector.config.pipeline;
  }
  
  try {
    const stages = StageRegistry.buildPipeline(pipelineNames);
    const pipeline = new PipelineEngine();
    for (const stage of stages) {
      pipeline.use(stage);
    }
    
    await EventDispatcher.dispatch(req, res, pipeline);
  } catch (err) {
    logger.error(`[Controller] Failed to build pipeline for ${crmName}: ${err.message}`);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Internal Server Error (Pipeline)' });
    }
  }
}

module.exports = { handleCrmNewCase };
