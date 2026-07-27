const BusinessRuleEngine = require('../../engine/BusinessRuleEngine');
const logger = require('../../utils/logger');

async function applyRulesStage(context) {
  const startTime = Date.now();

  const rules = (context.connectorConfig && context.connectorConfig.businessRules) || [];
  if (rules.length > 0) {
    context.internalModel = BusinessRuleEngine.apply(context.internalModel, rules);
  }

  context.metrics.rulesTime = Date.now() - startTime;
  context.transitionState('RULES_APPLIED');
}

module.exports = applyRulesStage;
