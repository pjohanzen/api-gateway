/**
 * funeral.mapper.js — Generic funeral-case payload mapper
 *
 * Transforms the raw incoming webhook payload into a normalised object that
 * the Pipedrive service can consume.  Future CRM-specific mappers (e.g.
 * gather.mapper.js, passare.mapper.js) will follow the same interface so the
 * controller can swap them without touching the service layer.
 *
 * ── Interface contract ──────────────────────────────────────────────────────
 *   Input  → raw request body (object)
 *   Output → { name, email, phone, organization, address, city, state, zip,
 *              serviceDate, status, caseId, director }
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Maps a generic funeral-case payload to the normalised format.
 *
 * @param {Object} raw — The incoming request body
 * @returns {Object}   — Normalised case data
 */
function mapFuneralCase(raw) {
  return {
    caseId: raw.caseId || null,
    name: `${raw.firstName || ''} ${raw.lastName || ''}`.trim(),
    email: raw.email || null,
    phone: raw.phone || null,
    organization: raw.funeralHome || null,
    address: raw.address || null,
    city: raw.city || null,
    state: raw.state || null,
    zip: raw.zip || null,
    serviceDate: raw.serviceDate || null,
    status: raw.caseStatus || 'New Case',
    director: raw.director || null,
  };
}

module.exports = { mapFuneralCase };
