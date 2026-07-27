/**
 * pipedrive.service.js — Pipedrive API client
 *
 * Encapsulates all Pipedrive REST calls behind clean helper functions.
 * Only this file should know about Pipedrive's API shape; the controller
 * and mappers stay completely agnostic.
 *
 * Pipedrive v1 API docs: https://developers.pipedrive.com/docs/api/v1
 */

const axios = require('axios');
const env = require('../config/env');
const logger = require('../utils/logger');
const { getConfig } = require('../config/config-loader');
const FCAInternalModel = require('../models/fca-internal.model');

/** Helper to get base URL dynamically */
const getBaseUrl = () => `https://${env.PIPEDRIVE_DOMAIN}.pipedrive.com/api/v1`;

/**
 * Build Axios request config with the API token query parameter.
 * Pipedrive v1 authenticates via ?api_token=<token>.
 *
 * @param {Object} [extraParams] — additional query-string params
 * @returns {Object}             — Axios config fragment
 */
function apiParams(extraParams = {}) {
  return {
    params: {
      api_token: env.PIPEDRIVE_API_TOKEN,
      ...extraParams,
    },
  };
}

// ─── Person operations ──────────────────────────────────────────────────────

/**
 * Search Pipedrive for an existing Person using a specific field strategy.
 *
 * @param {string} term       — The search term
 * @param {string} fieldName  — The field to search ('email', 'phone', etc.)
 * @returns {Object|null}     — The first matching Person object, or null
 */
async function searchPersonByStrategy(term, fieldName) {
  if (!term) return null;
  if (env.MOCK_PIPEDRIVE === 'true') {
    logger.info(`[MOCK] Searching for existing Person by ${fieldName || 'all fields'}: ${term}`);
    if ((fieldName === 'email' || !fieldName) && (term.includes('exists') || term === 'john.doe@example.com')) {
      return { id: 9876, name: 'Mock Person', email: term };
    }
    return null;
  }
  try {
    const params = {
      api_token: env.PIPEDRIVE_API_TOKEN,
      term: term,
      exact_match: true,
    };
    if (fieldName) {
      params.fields = fieldName;
    }

    const { data } = await axios.get(`${getBaseUrl()}/persons/search`, { params });

    const items = data?.data?.items;
    if (items && items.length > 0) {
      logger.info(`Found existing Person for ${fieldName || 'all fields'}: ${term}`);
      return items[0].item;
    }

    return null;
  } catch (error) {
    logger.error(`Pipedrive searchPersonByStrategy (${fieldName || 'all'}) failed: ${error.message}`);
    throw error;
  }
}

/**
 * Search Pipedrive for an existing Person by executing configured strategies in order.
 *
 * @param {Object} caseData   — Normalised case data
 * @param {string[]} [customStrategies] — Optional strategies list override
 * @returns {Object|null}     — The first matching Person object, or null
 */
async function searchPerson(caseData, customStrategies) {
  if (!(caseData instanceof FCAInternalModel)) {
    throw new Error('Pipedrive service rejected payload: Must be an instance of FCAInternalModel');
  }
  const { getConfig } = require('../config/config-loader');
  const pdConfig = getConfig('pipedrive') || {};
  const strategies = customStrategies || pdConfig.duplicateStrategy || ['email'];

  for (const strategy of strategies) {
    let term = null;
    let field = null;

    if (strategy === 'email') {
      term = caseData.email;
      field = 'email';
    } else if (strategy === 'phone') {
      term = caseData.phone;
      field = 'phone';
    } else if (strategy === 'caseNumber' || strategy === 'caseId' || strategy === 'case_number') {
      term = caseData.caseId;
      field = null; // search all fields (e.g. custom fields)
    } else if (strategy === 'organization' || strategy === 'org') {
      term = caseData.organization;
      field = null; // search associated org fields
    }

    if (term) {
      const person = await searchPersonByStrategy(term, field);
      if (person) {
        return person;
      }
    }
  }

  return null;
}

/**
 * Search Pipedrive for an existing Person by email address.
 *
 * @param {string} email
 * @returns {Object|null} — The first matching Person object, or null
 */
async function searchPersonByEmail(email) {
  if (env.MOCK_PIPEDRIVE === 'true') {
    logger.info(`[MOCK] Searching for existing Person by email: ${email}`);
    if (email.includes('exists') || email === 'john.doe@example.com') {
      const mockPerson = { id: 9876, name: 'Mock Person', email };
      logger.info(`[MOCK] Found existing Person for email: ${email} -> id: 9876`);
      return mockPerson;
    }
    return null;
  }
  try {
    const { data } = await axios.get(`${getBaseUrl()}/persons/search`, {
      params: {
        api_token: env.PIPEDRIVE_API_TOKEN,
        term: email,
        fields: 'email',
        exact_match: true,
      },
    });

    const items = data?.data?.items;
    if (items && items.length > 0) {
      logger.info(`Found existing Person for email: ${email}`);
      return items[0].item;
    }

    return null;
  } catch (error) {
    logger.error(`Pipedrive searchPersonByEmail failed: ${error.message}`);
    throw error;
  }
}

/**
 * Search Pipedrive for an organization by name.
 *
 * @param {string} name
 * @returns {number|null} — The organization ID, or null
 */
async function searchOrganizationByName(name) {
  if (env.MOCK_PIPEDRIVE === 'true') {
    return 11111;
  }
  try {
    const { data } = await axios.get(`${getBaseUrl()}/organizations/search`, {
      params: {
        api_token: env.PIPEDRIVE_API_TOKEN,
        term: name,
        fields: 'name',
        exact_match: true,
      },
    });

    const items = data?.data?.items;
    if (items && items.length > 0) {
      logger.info(`Found existing Organization for name: ${name} -> id: ${items[0].item.id}`);
      return items[0].item.id;
    }
    return null;
  } catch (error) {
    logger.error(`Pipedrive searchOrganizationByName failed: ${error.message}`);
    throw error;
  }
}

/**
 * Create a new Organization in Pipedrive.
 *
 * @param {string} name
 * @returns {number} — The created Organization ID
 */
async function createOrganization(name) {
  if (env.MOCK_PIPEDRIVE === 'true') {
    return 22222;
  }
  try {
    const { data } = await axios.post(
      `${getBaseUrl()}/organizations`,
      { name },
      apiParams()
    );

    if (!data.success) {
      throw new Error(`Pipedrive rejected createOrganization: ${JSON.stringify(data)}`);
    }

    logger.info(`Created Organization — id: ${data.data.id}, name: ${name}`);
    return data.data.id;
  } catch (error) {
    logger.error(`Pipedrive createOrganization failed: ${error.message}`);
    throw error;
  }
}

/**
 * Create a new Person in Pipedrive.
 *
 * @param {Object} personData — Normalised case data from the mapper
 * @returns {Object}          — The created Person record
 */
async function createPerson(personData) {
  if (!(personData instanceof FCAInternalModel)) {
    throw new Error('Pipedrive service rejected payload: Must be an instance of FCAInternalModel');
  }
  if (env.MOCK_PIPEDRIVE === 'true') {
    logger.info(`[MOCK] Creating Person: ${personData.name}`);
    const mockId = Math.floor(Math.random() * 100000) + 1;
    return { id: mockId, name: personData.name };
  }
  try {
    let orgId = null;
    if (personData.organization) {
      orgId = await searchOrganizationByName(personData.organization);
      if (!orgId) {
        orgId = await createOrganization(personData.organization);
      }
    }

    const payload = {
      name: personData.name,
      email: [{ value: personData.email, primary: true, label: 'work' }],
      phone: [{ value: personData.phone, primary: true, label: 'work' }],
    };

    if (orgId) {
      payload.org_id = orgId;
    }

    const { data } = await axios.post(
      `${getBaseUrl()}/persons`,
      payload,
      apiParams()
    );

    if (!data.success) {
      throw new Error(`Pipedrive rejected createPerson: ${JSON.stringify(data)}`);
    }

    logger.info(`Created Person — id: ${data.data.id}, name: ${personData.name}`);
    return data.data;
  } catch (error) {
    logger.error(`Pipedrive createPerson failed: ${error.message}`);
    throw error;
  }
}

// ─── Deal operations ────────────────────────────────────────────────────────

/**
 * Create a new Deal in Pipedrive linked to a Person.
 *
 * @param {Object} caseData — Normalised case data from the mapper
 * @param {number} personId — The Pipedrive Person ID to link
 * @returns {Object}        — The created Deal record
 */
async function createDeal(caseData, personId) {
  if (!(caseData instanceof FCAInternalModel)) {
    throw new Error('Pipedrive service rejected payload: Must be an instance of FCAInternalModel');
  }
  if (env.MOCK_PIPEDRIVE === 'true') {
    logger.info(`[MOCK] Creating Deal for case: ${caseData.caseId} linked to Person: ${personId}`);
    const mockId = Math.floor(Math.random() * 100000) + 1;
    return { id: mockId, title: `${caseData.name} — ${caseData.caseId}` };
  }
  try {
    const pdConfig = getConfig('pipedrive') || {};
    const payload = {
      title: `${caseData.name} — ${caseData.caseId || 'New Case'}`,
      person_id: personId,
      status: 'open',
    };

    if (pdConfig.stage_id !== undefined && pdConfig.stage_id !== null && pdConfig.stage_id !== '') {
      payload.stage_id = Number(pdConfig.stage_id);
    }
    if (pdConfig.pipeline_id !== undefined && pdConfig.pipeline_id !== null && pdConfig.pipeline_id !== '') {
      payload.pipeline_id = Number(pdConfig.pipeline_id);
    }
    if (pdConfig.owner_id !== undefined && pdConfig.owner_id !== null && pdConfig.owner_id !== '') {
      payload.user_id = Number(pdConfig.owner_id);
    }

    const { data } = await axios.post(
      `${getBaseUrl()}/deals`,
      payload,
      apiParams()
    );

    if (!data.success) {
      throw new Error(`Pipedrive rejected createDeal: ${JSON.stringify(data)}`);
    }

    logger.info(`Created Deal — id: ${data.data.id}, title: ${payload.title}`);
    return data.data;
  } catch (error) {
    logger.error(`Pipedrive createDeal failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Pipedrive API connection
 */
async function testConnection() {
  if (env.MOCK_PIPEDRIVE === 'true') {
    return { success: true, username: 'Mock User (Offline)' };
  }
  try {
    const { data } = await axios.get(`${getBaseUrl()}/users`, {
      params: {
        api_token: env.PIPEDRIVE_API_TOKEN,
      },
    });
    const users = data?.data;
    if (users && users.length > 0) {
      return { success: true, username: users[0].name };
    }
    return { success: false, message: 'No users found or unauthorized' };
  } catch (error) {
    logger.error(`Pipedrive connection test failed: ${error.message}`);
    return { success: false, message: error.message };
  }
}

module.exports = {
  searchPersonByEmail,
  searchPersonByStrategy,
  searchPerson,
  createPerson,
  createDeal,
  testConnection,
};

