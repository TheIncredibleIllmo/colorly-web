import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPLASH_SCREENS } from './splash';

describe('iOS launch screens', () => {
  it('has a file in public for every screen size', () => {
    for (const screen of SPLASH_SCREENS) {
      expect(existsSync(join(process.cwd(), 'public', screen.url)), screen.url).toBe(true);
    }
  });

  it('matches each screen size only once', () => {
    const media = SPLASH_SCREENS.map((screen) => screen.media);
    expect(new Set(media).size).toBe(media.length);
  });
});
