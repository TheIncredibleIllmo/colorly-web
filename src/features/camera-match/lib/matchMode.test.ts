import { describe, expect, it } from 'vitest';
import { parseMatchMode } from './matchMode';

describe('parseMatchMode', () => {
  it('accepts each known mode', () => {
    expect(parseMatchMode('scan')).toBe('scan');
    expect(parseMatchMode('read')).toBe('read');
    expect(parseMatchMode('measure')).toBe('measure');
  });

  it('falls back to scan for missing or unknown values', () => {
    expect(parseMatchMode(null)).toBe('scan');
    expect(parseMatchMode(undefined)).toBe('scan');
    expect(parseMatchMode('')).toBe('scan');
    expect(parseMatchMode('unknown')).toBe('scan');
    expect(parseMatchMode('MEASURE')).toBe('scan');
  });
});
