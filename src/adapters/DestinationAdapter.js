/**
 * DestinationAdapter
 * Base interface for all destination dispatchers.
 */
class DestinationAdapter {
  constructor() {
    if (this.constructor === DestinationAdapter) {
      throw new Error('DestinationAdapter is an abstract class.');
    }
  }

  /**
   * Dispatch the mapped internal model to the destination.
   * @param {RequestContext} context
   * @returns {Promise<Object>}
   */
  async dispatch(context) {
    throw new Error("Method 'dispatch()' must be implemented.");
  }
}

module.exports = DestinationAdapter;
