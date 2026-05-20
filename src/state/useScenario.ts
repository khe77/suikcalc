import { useReducer } from 'react';
import type { Params } from '../domain/calc';

export type Scenario = {
  live: Params;
  snapshot: Params | null;
};

export type Action =
  | { type: 'setField'; field: keyof Params; value: number }
  | { type: 'takeSnapshot' }
  | { type: 'clearSnapshot' }
  | { type: 'restoreSnapshot' };

export const DEFAULT_PARAMS: Params = {
  principal: 10_000_000,
  monthly: 500_000,
  annualRate: 7,
  years: 30,
  contributionYears: 20,
  withdrawal: 2_000_000,
};

export const RANGES: Record<keyof Params, { min: number; max: number; step: number }> = {
  principal:         { min: 0,    max: 500_000_000, step: 100_000 },
  monthly:           { min: 0,    max: 10_000_000,  step: 10_000  },
  annualRate:        { min: -20,  max: 30,          step: 0.1     },
  years:             { min: 1,    max: 50,          step: 1       },
  contributionYears: { min: 0,    max: 50,          step: 1       },
  withdrawal:        { min: 0,    max: 10_000_000,  step: 10_000  },
};

function clamp(field: keyof Params, value: number): number {
  const { min, max } = RANGES[field];
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export const initialScenario: Scenario = {
  live: { ...DEFAULT_PARAMS },
  snapshot: null,
};

export function reducer(state: Scenario, action: Action): Scenario {
  switch (action.type) {
    case 'setField':
      return {
        ...state,
        live: { ...state.live, [action.field]: clamp(action.field, action.value) },
      };
    case 'takeSnapshot':
      return { ...state, snapshot: { ...state.live } };
    case 'clearSnapshot':
      return { ...state, snapshot: null };
    case 'restoreSnapshot':
      if (!state.snapshot) return state;
      return { ...state, live: { ...state.snapshot } };
  }
}

export function useScenario() {
  return useReducer(reducer, initialScenario);
}
