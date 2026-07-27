/**
 * Gather CRM Connector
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
    caseId: 'id',
    firstName: 'deceased.firstName',
    lastName: 'deceased.lastName',
    email: 'deceased.email',
    phone: 'deceased.phone',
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

  const firstName = resolveField(raw, fm.firstName || 'deceased.firstName') || '';
  const lastName = resolveField(raw, fm.lastName || 'deceased.lastName') || '';

  return new FCAInternalModel({
    caseId: resolveField(raw, fm.caseId || 'id') || null,
    firstName: firstName,
    lastName: lastName,
    name: `${firstName} ${lastName}`.trim(),
    email: resolveField(raw, fm.email || 'deceased.email') || null,
    phone: resolveField(raw, fm.phone || 'deceased.phone') || null,
    organization: resolveField(raw, fm.funeralHome || 'location.name') || null,
    address: resolveField(raw, fm.address || 'location.address') || null,
    city: resolveField(raw, fm.city || 'location.city') || null,
    state: resolveField(raw, fm.state || 'location.state') || null,
    zip: resolveField(raw, fm.zip || 'location.zip') || null,
    serviceDate: resolveField(raw, fm.serviceDate || 'service.date') || null,
    status: resolveField(raw, fm.caseStatus || 'status') || 'New Case',
    director: resolveField(raw, fm.director || 'service.director') || null,
  });
}

function normalize(mappedData) {
  // Can be used to apply standard formatting (e.g. phone numbers, dates)
  return mappedData;
}

function transform(raw) {
  const mapped = map(raw);
  return normalize(mapped);
}

function metadata() {
  return {
    id: 'gather',
    name: 'Gather CRM',
    description: 'Integration for Gather CRM case management.',
    version: '1.0.0',
    type: 'production',
  };
}

function configuration() {
  return getConfig('gather') || {};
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
