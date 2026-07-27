/**
 * integration.controller.js — Core business logic for /api/new-case
 *
 * Orchestrates the full workflow:
 *   1. Validate required fields
 *   2. Map the raw payload
 *   3. Search Pipedrive for an existing Person
 *   4. Create Person if not found
 *   5. Create Deal linked to that Person
 *   6. Return a structured JSON response
 *   7. Record the request in history (v1.1)
 */

const { getConnector } = require('../connectors');
const pipedrive = require('../services/pipedrive.service');
const logger = require('../utils/logger');
const requestHistory = require('../services/request-history.service');



/**
 * POST /api/new-case handler
 */
async function handleNewCase(req, res) {
  const startTime = Date.now();
  const raw = req.body;

  const connector = getConnector('generic');

  // ── 1. Validate required fields ──────────────────────────────────────
  const validation = connector.validate(raw);
  if (!validation.valid) {
    const missing = validation.missing;
    logger.warn(`Validation failed — missing fields: ${missing.join(', ')}`);

    const response = {
      success: false,
      message: `Missing required fields: ${missing.join(', ')}`,
    };

    requestHistory.addEntry({
      crm: 'generic',
      endpoint: req.originalUrl,
      status: 400,
      processingTimeMs: Date.now() - startTime,
      rawPayload: raw,
      mappedPayload: null,
      validationResult: validation,
      errorMessage: response.message,
    });

    return res.status(400).json(response);
  }

  // ── 2. Map incoming data ─────────────────────────────────────────────
  const caseData = connector.transform(raw);
  logger.info(`Received Case — ${caseData.caseId} — ${caseData.name}`);

  try {
    // ── 3. Search for an existing Person ─────────────────────────────
    let person = await pipedrive.searchPerson(caseData);
    let personCreated = false;

    // ── 4. Create Person if not found ────────────────────────────────
    if (!person) {
      person = await pipedrive.createPerson(caseData);
      personCreated = true;
    } else {
      logger.info(
        `Using existing Person — id: ${person.id}, email: ${caseData.email}`
      );
    }

    // ── 5. Create Deal linked to Person ──────────────────────────────
    const deal = await pipedrive.createDeal(caseData, person.id);

    // ── 6. Return response ───────────────────────────────────────────
    logger.info(
      `SUCCESS — Case: ${caseData.caseId} | Person: ${person.id} | Deal: ${deal.id}`
    );

    const response = {
      success: true,
      message: personCreated
        ? 'Person and Deal created successfully'
        : 'Deal created successfully (existing Person found)',
      personId: person.id,
      dealId: deal.id,
    };

    // ── 7. Record request history ────────────────────────────────────
    requestHistory.addEntry({
      crm: 'generic',
      endpoint: req.originalUrl,
      status: 201,
      processingTimeMs: Date.now() - startTime,
      personId: person.id,
      dealId: deal.id,
      rawPayload: raw,
      mappedPayload: caseData,
      validationResult: { valid: true, missing: [] },
      pipedriveResponse: { personId: person.id, dealId: deal.id },
    });

    return res.status(201).json(response);
  } catch (error) {
    logger.error(`Pipeline failed for case ${caseData.caseId}: ${error.message}`);

    // Surface Pipedrive-specific HTTP errors when available
    const statusCode = error.response?.status || 500;
    const detail =
      error.response?.data?.error || error.message || 'Internal server error';

    const response = {
      success: false,
      message: 'Failed to process case in Pipedrive',
      error: detail,
    };

    requestHistory.addEntry({
      crm: 'generic',
      endpoint: req.originalUrl,
      status: statusCode,
      processingTimeMs: Date.now() - startTime,
      rawPayload: raw,
      mappedPayload: caseData,
      validationResult: { valid: true, missing: [] },
      errorMessage: error.message,
    });

    return res.status(statusCode).json(response);
  }
}

module.exports = { handleNewCase };
