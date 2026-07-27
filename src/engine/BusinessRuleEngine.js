/**
 * BusinessRuleEngine
 * Evaluates configured rules against the transformed FCAInternalModel
 * to dynamically update or override properties before destination dispatch.
 */
class BusinessRuleEngine {
  /**
   * Evaluates rules against the model.
   * @param {FCAInternalModel} model - The internal data model
   * @param {Array} rules - Array of business rule definitions
   * @returns {FCAInternalModel} - The mutated model
   */
  static apply(model, rules = []) {
    if (!rules || !Array.isArray(rules)) {
      return model;
    }

    for (const rule of rules) {
      if (this.evaluateCondition(model, rule.condition)) {
        this.applyActions(model, rule.actions);
      }
    }

    return model;
  }

  static evaluateCondition(model, condition) {
    if (!condition) return true;
    
    // Simplistic condition evaluator: { field: "status", operator: "equals", value: "At Need" }
    const modelValue = model[condition.field];
    
    switch (condition.operator) {
      case 'equals':
        return modelValue === condition.value;
      case 'not_equals':
        return modelValue !== condition.value;
      case 'contains':
        return modelValue && modelValue.includes(condition.value);
      default:
        return false;
    }
  }

  static applyActions(model, actions) {
    if (!actions || !Array.isArray(actions)) return;

    for (const action of actions) {
      if (action.type === 'set_field') {
        model[action.field] = action.value;
      }
    }
  }
}

module.exports = BusinessRuleEngine;
