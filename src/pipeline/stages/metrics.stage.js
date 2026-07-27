const logger = require('../../utils/logger');

// Simple in-memory metrics store for demonstration
// A real system might push this to Prometheus, Datadog, etc.
const telemetry = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  connectorStats: {}
};

async function metricsStage(context) {
  const isSuccess = context.errors.length === 0 && context.res.statusCode < 400;
  const crm = context.connectorName || 'unknown';

  telemetry.totalRequests++;
  if (isSuccess) telemetry.successfulRequests++;
  else telemetry.failedRequests++;

  if (!telemetry.connectorStats[crm]) {
    telemetry.connectorStats[crm] = { total: 0, success: 0, fail: 0, totalTime: 0 };
  }

  const stats = telemetry.connectorStats[crm];
  stats.total++;
  if (isSuccess) stats.success++;
  else stats.fail++;
  
  stats.totalTime += context.getProcessingTime();

  logger.debug(`[Telemetry:${context.requestId}] Processed in ${context.getProcessingTime()}ms. Status: ${isSuccess ? 'Success' : 'Failed'}`);
}

metricsStage.getTelemetry = () => telemetry;

module.exports = metricsStage;
