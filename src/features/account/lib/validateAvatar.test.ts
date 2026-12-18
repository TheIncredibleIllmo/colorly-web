import { describe, expect, it } from 'vitest';
import { AVATAR_MAX_BYTES, AVATAR_MIN_BYTES } from '../constants';
import { validateAvatar } from './validateAvatar';

describe('validateAvatar', () => {
  it('accepts JPEG, PNG and WebP within the size limits', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) expect(validateAvatar({ type, size: 50_000 })).toBeNull();
  });
  it('refuses other types', () => expect(validateAvatar({ type: 'image/gif', size: 50_000 })).toBe('type'));
  it('checks both ends of the size range', () => {
    expect(validateAvatar({ type: 'image/png', size: AVATAR_MIN_BYTES })).toBeNull();
    expect(validateAvatar({ type: 'image/png', size: AVATAR_MIN_BYTES - 1 })).toBe('size');
    expect(validateAvatar({ type: 'image/png', size: AVATAR_MAX_BYTES })).toBeNull();
    expect(validateAvatar({ type: 'image/png', size: AVATAR_MAX_BYTES + 1 })).toBe('size');
  });
});
