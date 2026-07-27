const DestinationAdapter = require('./DestinationAdapter');
const pipedrive = require('../services/pipedrive.service');
const logger = require('../utils/logger');

class PipedriveAdapter extends DestinationAdapter {
  async dispatch(context) {
    const caseData = context.internalModel;
    
    // 1. Search for existing Person
    let person = await pipedrive.searchPerson(caseData);
    let personCreated = false;

    // 2. Create Person if not found
    if (!person) {
      person = await pipedrive.createPerson(caseData);
      personCreated = true;
    } else {
      logger.info(`[PipedriveAdapter] Using existing Person — id: ${person.id}, email: ${caseData.email}`);
    }

    // 3. Create Deal linked to Person
    const deal = await pipedrive.createDeal(caseData, person.id);

    // Attach results to context
    context.personId = person.id;
    context.dealId = deal.id;
    
    return {
      success: true,
      personCreated,
      personId: person.id,
      dealId: deal.id
    };
  }
}

module.exports = new PipedriveAdapter();
