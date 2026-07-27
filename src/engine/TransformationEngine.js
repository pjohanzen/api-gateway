const FCAInternalModel = require('../models/fca-internal.model');

/**
 * TransformationEngine
 * Reusable mapping engine. Converts a raw JSON payload into the FCAInternalModel
 * based on connector mapping configurations.
 */
class TransformationEngine {
  /**
   * Resolves a nested field from an object using dot notation.
   */
  static resolveField(obj, path) {
    if (!path || !obj) return undefined;
    return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
  }

  /**
   * Maps a raw payload to the FCAInternalModel using field mappings.
   * @param {Object} raw - Incoming JSON payload
   * @param {Object} mappingConfig - Field mapping configuration
   * @returns {FCAInternalModel}
   */
  static map(raw, mappingConfig = {}) {
    const firstName = this.resolveField(raw, mappingConfig.firstName) || '';
    const lastName = this.resolveField(raw, mappingConfig.lastName) || '';

    return new FCAInternalModel({
      caseId: this.resolveField(raw, mappingConfig.caseId) || null,
      firstName: firstName,
      lastName: lastName,
      name: `${firstName} ${lastName}`.trim(),
      email: this.resolveField(raw, mappingConfig.email) || null,
      phone: this.resolveField(raw, mappingConfig.phone) || null,
      organization: this.resolveField(raw, mappingConfig.funeralHome) || null,
      address: this.resolveField(raw, mappingConfig.address) || null,
      city: this.resolveField(raw, mappingConfig.city) || null,
      state: this.resolveField(raw, mappingConfig.state) || null,
      zip: this.resolveField(raw, mappingConfig.zip) || null,
      serviceDate: this.resolveField(raw, mappingConfig.serviceDate) || null,
      status: this.resolveField(raw, mappingConfig.caseStatus) || 'New Case',
      director: this.resolveField(raw, mappingConfig.director) || null,
    });
  }

  /**
   * Applies any necessary normalization or type conversion.
   */
  static normalize(mappedModel) {
    // Trim strings, standardize dates, clean phone numbers etc.
    return mappedModel;
  }

  /**
   * Main execution method.
   */
  static execute(raw, mappingConfig) {
    const mapped = this.map(raw, mappingConfig);
    return this.normalize(mapped);
  }
}

module.exports = TransformationEngine;
