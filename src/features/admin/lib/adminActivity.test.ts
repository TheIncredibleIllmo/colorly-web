import { describe, expect, it } from 'vitest';
import { actionOutcome, isKnownAdminAction, KNOWN_ADMIN_ACTIONS } from './adminActivity';

describe('adminActivity helpers', () => {
  it('classifies HTTP status codes into done (2xx), refused (4xx), and failed (5xx)', () => {
    expect(actionOutcome(200)).toBe('done');
    expect(actionOutcome(201)).toBe('done');
    expect(actionOutcome(204)).toBe('done');
    expect(actionOutcome(400)).toBe('refused');
    expect(actionOutcome(403)).toBe('refused');
    expect(actionOutcome(404)).toBe('refused');
    expect(actionOutcome(409)).toBe('refused');
    expect(actionOutcome(429)).toBe('refused');
    expect(actionOutcome(500)).toBe('failed');
    expect(actionOutcome(503)).toBe('failed');
  });

  it('recognizes all known Admin endpoint names and rejects unknown ones', () => {
    for (const action of KNOWN_ADMIN_ACTIONS) {
      expect(isKnownAdminAction(action)).toBe(true);
    }
    expect(isKnownAdminAction('FutureCustomEndpoint')).toBe(false);
    expect(isKnownAdminAction('')).toBe(false);
  });
});
