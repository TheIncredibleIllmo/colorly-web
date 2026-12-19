// The photo limits mirror the API (colorlyb-api: docs/architecture/user-avatar-storage.md); the API has the last word.
export const AVATAR_MIN_BYTES = 1024;
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
/** What the person types to confirm erasing the account. */
export const DELETE_CONFIRMATION = 'DELETE';
/** Set once the saved language was applied in this browser tab, so a language picked afterwards is not undone. */
export const LOCALE_APPLIED_KEY = 'colorlyb:locale-applied';
