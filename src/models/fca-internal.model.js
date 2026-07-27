/**
 * fca-internal.model.js — FCA Internal Data Model
 *
 * Defines the strict, standard schema that all connector mappings MUST return.
 * Ensures the Pipedrive service receives predictable data regardless of the source CRM.
 */

class FCAInternalModel {
  constructor(data) {
    this.caseId = data.caseId || null;
    this.firstName = data.firstName || '';
    this.lastName = data.lastName || '';
    this.name = data.name || `${this.firstName} ${this.lastName}`.trim();
    this.email = data.email || null;
    this.phone = data.phone || null;
    this.organization = data.organization || data.funeralHome || null;
    this.address = data.address || null;
    this.city = data.city || null;
    this.state = data.state || null;
    this.zip = data.zip || null;
    this.serviceDate = data.serviceDate || null;
    this.status = data.status || data.caseStatus || 'New Case';
    this.director = data.director || null;
  }

  isValid() {
    return !!(this.caseId && this.firstName && this.lastName && this.email && this.phone);
  }
}

module.exports = FCAInternalModel;
