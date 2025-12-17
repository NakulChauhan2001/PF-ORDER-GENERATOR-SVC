import { Injectable, BadRequestException } from '@nestjs/common';

export interface StateTransition {
  from: string | string[];
  to: string;
}

@Injectable()
export class StateMachineService {
  private transitions: Map<string, StateTransition[]> = new Map();

  /**
   * Register allowed transitions for a state machine
   */
  registerTransitions(
    machineName: string,
    transitions: StateTransition[],
  ): void {
    this.transitions.set(machineName, transitions);
  }

  /**
   * Check if a transition is allowed
   */
  canTransition(
    machineName: string,
    fromState: string,
    toState: string,
  ): boolean {
    const transitions = this.transitions.get(machineName);
    if (!transitions) {
      return false;
    }

    return transitions.some((transition) => {
      const fromStates = Array.isArray(transition.from)
        ? transition.from
        : [transition.from];
      return fromStates.includes(fromState) && transition.to === toState;
    });
  }

  /**
   * Validate and throw if transition is not allowed
   */
  validateTransition(
    machineName: string,
    fromState: string,
    toState: string,
  ): void {
    if (!this.canTransition(machineName, fromState, toState)) {
      const transitions = this.transitions.get(machineName);
      const allowedStates = transitions
        ?.filter((t) => {
          const fromStates = Array.isArray(t.from) ? t.from : [t.from];
          return fromStates.includes(fromState);
        })
        .map((t) => t.to) || [];

      throw new BadRequestException(
        `Invalid state transition: cannot transition from "${fromState}" to "${toState}". Allowed transitions: ${allowedStates.join(', ') || 'none'}`,
      );
    }
  }

  /**
   * Get allowed next states from current state
   */
  getAllowedNextStates(machineName: string, currentState: string): string[] {
    const transitions = this.transitions.get(machineName);
    if (!transitions) {
      return [];
    }

    return transitions
      .filter((transition) => {
        const fromStates = Array.isArray(transition.from)
          ? transition.from
          : [transition.from];
        return fromStates.includes(currentState);
      })
      .map((transition) => transition.to);
  }
}

