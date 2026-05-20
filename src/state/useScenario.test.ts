import { describe, test, expect } from 'vitest';
import { reducer, initialScenario, DEFAULT_PARAMS } from './useScenario';

describe('reducer', () => {
  test('initialScenario uses DEFAULT_PARAMS, no snapshot', () => {
    expect(initialScenario.live).toEqual(DEFAULT_PARAMS);
    expect(initialScenario.snapshot).toBeNull();
  });

  test('setField updates the named field only', () => {
    const next = reducer(initialScenario, { type: 'setField', field: 'monthly', value: 1_000_000 });
    expect(next.live.monthly).toBe(1_000_000);
    expect(next.live.principal).toBe(DEFAULT_PARAMS.principal);
    expect(next.snapshot).toBeNull();
  });

  test('takeSnapshot copies current live to snapshot', () => {
    const modified = reducer(initialScenario, { type: 'setField', field: 'years', value: 20 });
    const snapped = reducer(modified, { type: 'takeSnapshot' });
    expect(snapped.snapshot).toEqual(modified.live);
    expect(snapped.snapshot).not.toBe(modified.live); // separate object
  });

  test('clearSnapshot returns null snapshot', () => {
    const snapped = reducer(initialScenario, { type: 'takeSnapshot' });
    const cleared = reducer(snapped, { type: 'clearSnapshot' });
    expect(cleared.snapshot).toBeNull();
  });

  test('restoreSnapshot copies snapshot back to live', () => {
    const snapped = reducer(initialScenario, { type: 'takeSnapshot' });
    const modified = reducer(snapped, { type: 'setField', field: 'annualRate', value: 15 });
    const restored = reducer(modified, { type: 'restoreSnapshot' });
    expect(restored.live).toEqual(snapped.snapshot);
    expect(restored.snapshot).toEqual(snapped.snapshot);
  });

  test('restoreSnapshot is no-op when snapshot is null', () => {
    const next = reducer(initialScenario, { type: 'restoreSnapshot' });
    expect(next).toEqual(initialScenario);
  });

  test('setField clamps to slider min/max', () => {
    // years: min 1, max 50
    const tooHigh = reducer(initialScenario, { type: 'setField', field: 'years', value: 999 });
    expect(tooHigh.live.years).toBe(50);
    const tooLow = reducer(initialScenario, { type: 'setField', field: 'years', value: 0 });
    expect(tooLow.live.years).toBe(1);
  });

  test('setField clamps new withdrawal field at 0 (no negative)', () => {
    const negative = reducer(initialScenario, { type: 'setField', field: 'withdrawal', value: -100 });
    expect(negative.live.withdrawal).toBe(0);
    const tooHigh = reducer(initialScenario, { type: 'setField', field: 'withdrawal', value: 99_999_999 });
    expect(tooHigh.live.withdrawal).toBe(10_000_000);
  });
});
