/**
 * Kindred CRM Connector
 * Implements the standard FCA Integration Gateway Connector Interface.
 */
const { getConfig } = require('../../config/config-loader');
const FCAInternalModel = require('../../models/fca-internal.model');

function resolveField(obj, path) {
  if (!path || !obj) return undefined;
  return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
}

function validate(raw) {
  const config = configuration();
  const fm = config.fieldMapping || {};

  const requiredKeys = ['caseId', 'firstName', 'lastName', 'email', 'phone'];
  const defaultPaths = {
    caseId: 'caseId',
    firstName: 'firstName',
    lastName: 'lastName',
    email: 'email',
    phone: 'phone',
  };

  const missing = [];
  for (const key of requiredKeys) {
    const path = fm[key] || defaultPaths[key];
    const value = resolveField(raw, path);
    if (!value) {
      missing.push(key);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}

function map(raw) {
  const config = configuration();
  const fm = config.fieldMapping || {};

  const firstName = resolveField(raw, fm.firstName || 'firstName') || '';
  const lastName = resolveField(raw, fm.lastName || 'lastName') || '';

  return new FCAInternalModel({
    caseId: resolveField(raw, fm.caseId || 'caseId') || null,
    firstName: firstName,
    lastName: lastName,
    name: `${firstName} ${lastName}`.trim(),
    email: resolveField(raw, fm.email || 'email') || null,
    phone: resolveField(raw, fm.phone || 'phone') || null,
    organization: resolveField(raw, fm.funeralHome || 'funeralHome') || null,
    address: resolveField(raw, fm.address || 'address') || null,
    city: resolveField(raw, fm.city || 'city') || null,
    state: resolveField(raw, fm.state || 'state') || null,
    zip: resolveField(raw, fm.zip || 'zip') || null,
    serviceDate: resolveField(raw, fm.serviceDate || 'serviceDate') || null,
    status: resolveField(raw, fm.caseStatus || 'caseStatus') || 'New Case',
    director: resolveField(raw, fm.director || 'director') || null,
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
    id: 'kindred',
    name: 'Kindred CRM',
    description: 'Integration for Kindred CRM (Planned).',
    version: '1.0.0',
    type: 'planned',
  };
}

function configuration() {
  return getConfig('kindred') || {};
}

function health() {
  const config = configuration();
  return {
    status: config.enabled ? 'up' : 'down',
    message: config.enabled ? 'Connector is enabled' : 'Connector is disabled',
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
