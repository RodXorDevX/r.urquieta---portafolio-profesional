import { describe, expect, it } from 'vitest';
import { createPollGate } from '../../src/fleet/useLiveFleet';

describe('createPollGate', () => {
  it('no deja empezar una consulta mientras otra sigue en curso', () => {
    const gate = createPollGate();
    expect(gate.begin()).toBe(true);
    expect(gate.begin()).toBe(false);
    gate.end();
    expect(gate.begin()).toBe(true);
  });
});
