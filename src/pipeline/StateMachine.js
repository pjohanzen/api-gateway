const STATES = {
  RECEIVED: 'RECEIVED',
  AUTHENTICATED: 'AUTHENTICATED',
  VALIDATED: 'VALIDATED',
  NORMALIZED: 'NORMALIZED',
  MAPPED: 'MAPPED',
  RULES_APPLIED: 'RULES_APPLIED',
  DISPATCHING: 'DISPATCHING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  RETRYING: 'RETRYING',
  DEAD_LETTER: 'DEAD_LETTER',
};

// Define valid transitions from each state
const TRANSITIONS = {
  [STATES.RECEIVED]: [STATES.AUTHENTICATED, STATES.FAILED],
  [STATES.AUTHENTICATED]: [STATES.VALIDATED, STATES.COMPLETED, STATES.FAILED],
  [STATES.VALIDATED]: [STATES.NORMALIZED, STATES.MAPPED, STATES.FAILED],
  [STATES.NORMALIZED]: [STATES.MAPPED, STATES.FAILED],
  [STATES.MAPPED]: [STATES.RULES_APPLIED, STATES.DISPATCHING, STATES.FAILED],
  [STATES.RULES_APPLIED]: [STATES.DISPATCHING, STATES.FAILED],
  [STATES.DISPATCHING]: [STATES.COMPLETED, STATES.FAILED, STATES.RETRYING, STATES.DEAD_LETTER],
  [STATES.RETRYING]: [STATES.DISPATCHING, STATES.DEAD_LETTER, STATES.FAILED],
  // Terminal states generally don't transition, but for flexibility in edge cases or replays
  [STATES.COMPLETED]: [],
  [STATES.FAILED]: [STATES.RETRYING], // If manual retry
  [STATES.DEAD_LETTER]: [STATES.RETRYING], // If re-queued from DLQ
};

class StateMachine {
  constructor(initialState = STATES.RECEIVED) {
    this.currentState = initialState;
    this.history = [{ state: this.currentState, timestamp: Date.now() }];
  }

  /**
   * Attempt to transition to a new state
   * @param {string} newState 
   * @throws {Error} If transition is invalid
   */
  transition(newState) {
    const validNext = TRANSITIONS[this.currentState] || [];
    if (!validNext.includes(newState)) {
      throw new Error(`Invalid state transition from ${this.currentState} to ${newState}`);
    }
    
    this.currentState = newState;
    this.history.push({ state: newState, timestamp: Date.now() });
    return this.currentState;
  }

  getCurrentState() {
    return this.currentState;
  }

  getHistory() {
    return this.history;
  }
}

module.exports = {
  StateMachine,
  STATES
};
