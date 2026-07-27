/**
 * Generic CRM Connector
 * Implements the standard FCA Integration Gateway Connector Interface.
 */
const FCAInternalModel = require('../../models/fca-internal.model');
function resolveField(obj, path) {
  if (!path || !obj) return undefined;
  return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
}

function validate(raw) {
  const requiredKeys = ['caseId', 'firstName', 'lastName', 'email', 'phone'];
  
  const missing = [];
  for (const key of requiredKeys) {
    if (!raw[key]) {
      missing.push(key);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}

function map(raw) {
  const firstName = raw.firstName || '';
  const lastName = raw.lastName || '';

  return new FCAInternalModel({
    caseId: raw.caseId || null,
    firstName: firstName,
    lastName: lastName,
    name: `${firstName} ${lastName}`.trim(),
    email: raw.email || null,
    phone: raw.phone || null,
    organization: raw.organization || raw.funeralHome || null,
    address: raw.address || null,
    city: raw.city || null,
    state: raw.state || null,
    zip: raw.zip || null,
    serviceDate: raw.serviceDate || null,
    status: raw.status || raw.caseStatus || 'New Case',
    director: raw.director || null,
  });
}

function normalize(mappedData) {
  return mappedData;
}

function transform(raw) {
  const mapped = map(raw);
  return normalize(mapped);
}

function metadata() {
  return {
    id: 'generic',
    name: 'Generic CRM',
    description: 'Generic CRM fallback connector.',
    version: '1.0.0',
    type: 'fallback',
  };
}

function configuration() {
  return { enabled: true };
}

function health() {
  return {
    status: 'up',
    message: 'Connector is enabled',
  };
}

module.exports = {
  validate,
  map,
  normalize,
  transform,
  metadata,
  configuration,
  health,
};
