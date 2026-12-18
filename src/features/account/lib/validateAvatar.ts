import { AVATAR_MAX_BYTES, AVATAR_MIN_BYTES, AVATAR_TYPES } from '../constants';

export type AvatarProblem = 'type' | 'size';

/** Checks a chosen photo before it is sent, so the common mistakes get an answer without a round trip. */
export function validateAvatar(file: { type: string; size: number }): AvatarProblem | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return 'type';
  if (file.size < AVATAR_MIN_BYTES || file.size > AVATAR_MAX_BYTES) return 'size';
  return null;
}
