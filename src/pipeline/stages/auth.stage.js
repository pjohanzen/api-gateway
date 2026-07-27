const logger = require('../../utils/logger');

async function authStage(context) {
  const { req, res } = context;
  const authHeader = req.headers.authorization;
  const expectedSecret = process.env.API_SECRET || 'fca_secret_2024';

  if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
    logger.warn(`[Pipeline:${context.requestId}] Unauthorized access attempt`);
    res.status(401).json({ success: false, message: 'Unauthorized' });
    context.skipRemaining = true;
  }
}

module.exports = authStage;
