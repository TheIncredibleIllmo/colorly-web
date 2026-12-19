import { describe, expect, it } from 'vitest';
import { handOffUrl } from './handOffUrl';

const base = { origin: 'http://localhost:3000', locale: 'es', route: '/match' };

describe('handOffUrl', () => {
  it('uses the address of the tab when no app URL is set', () => {
    expect(handOffUrl(base)).toBe('http://localhost:3000/es/match');
    expect(handOffUrl({ ...base, appUrl: '' })).toBe('http://localhost:3000/es/match');
    expect(handOffUrl({ ...base, appUrl: '   ' })).toBe('http://localhost:3000/es/match');
  });

  it('uses the app URL, so a phone can reach it', () => {
    expect(handOffUrl({ ...base, appUrl: 'https://colorly-demo.example.dev' })).toBe('https://colorly-demo.example.dev/es/match');
  });

  it('drops a trailing slash or a path from the app URL', () => {
    expect(handOffUrl({ ...base, appUrl: 'https://colorly-demo.example.dev/' })).toBe('https://colorly-demo.example.dev/es/match');
    expect(handOffUrl({ ...base, appUrl: 'https://colorly-demo.example.dev/some/path' })).toBe('https://colorly-demo.example.dev/es/match');
  });

  it('ignores an app URL that is not an http(s) address', () => {
    expect(handOffUrl({ ...base, appUrl: 'colorly-demo' })).toBe('http://localhost:3000/es/match');
    expect(handOffUrl({ ...base, appUrl: 'javascript:alert(1)' })).toBe('http://localhost:3000/es/match');
  });
});
