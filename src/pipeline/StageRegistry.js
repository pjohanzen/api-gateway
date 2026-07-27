const authStage = require('./stages/auth.stage');
const connectorDetectionStage = require('./stages/connectorDetection.stage');
const filterPayloadStage = require('./stages/filterPayload.stage');
const validatePayloadStage = require('./stages/validatePayload.stage');
const mapToModelStage = require('./stages/mapToModel.stage');
const applyRulesStage = require('./stages/applyRules.stage');
const detectDuplicatesStage = require('./stages/detectDuplicates.stage');
const dispatchStage = require('./stages/dispatch.stage');
const loggingStage = require('./stages/logging.stage');
const metricsStage = require('./stages/metrics.stage');

const STAGE_MAP = {
  'auth': authStage,
  'connectorDetection': connectorDetectionStage,
  'filterPayload': filterPayloadStage,
  'validatePayload': validatePayloadStage,
  'mapToModel': mapToModelStage,
  'applyRules': applyRulesStage,
  'detectDuplicates': detectDuplicatesStage,
  'dispatch': dispatchStage,
  'logging': loggingStage,
  'metrics': metricsStage
};

/**
 * Get a stage function by its string identifier.
 * @param {string} stageName 
 */
function getStage(stageName) {
  const stage = STAGE_MAP[stageName];
  if (!stage) {
    throw new Error(`Pipeline stage '${stageName}' is not registered.`);
  }
  return stage;
}

/**
 * Build an array of stage functions from an array of string identifiers.
 * @param {string[]} stageNames 
 */
function buildPipeline(stageNames) {
  if (!Array.isArray(stageNames)) {
    throw new Error('Pipeline definition must be an array of stage names.');
  }
  return stageNames.map(name => getStage(name));
}

module.exports = {
  getStage,
  buildPipeline,
  STAGE_MAP
};
