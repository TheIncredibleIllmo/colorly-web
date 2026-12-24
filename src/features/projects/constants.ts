// Project limits. They mirror the API's validator (colorly-api: ProjectFields.cs and PersonalLimits.cs); the API has the last word.

export const MAX_PROJECT_NAME_LENGTH = 128;
export const MAX_PROJECT_NOTES_LENGTH = 1024;
export const MAX_PROJECT_STEPS = 50;
export const MAX_STEP_PAINTS = 6;
export const MAX_PREFILL_PROJECT_PAINTS = 12;
export const MAX_STEP_NOTE_LENGTH = 512;
export const MAX_PROJECTS_PER_USER = 100;

/** Stages a project step can belong to, in typical painting order (colorly-api: ProjectFields.Stages). */
export const PROJECT_STAGES = [
  'Primer',
  'Basecoat',
  'Shade',
  'Layer',
  'Highlight',
  'Detail',
  'Varnish',
  'Other',
] as const;

export type ProjectStage = (typeof PROJECT_STAGES)[number];

/** One painter's project list is short: 20 at a time with "Load more". */
export const PROJECT_PAGE_SIZE = 20;
/** Swatch dots a project card shows before summarizing the rest as "+N". */
export const PROJECT_CARD_SWATCH_LIMIT = 8;
/** Skeleton cards shown while the projects list loads. */
export const PROJECT_SKELETON_COUNT = 3;
/** Page size when loading the painter's own recipes for the step recipe picker. */
export const PROJECT_RECIPE_PAGE_SIZE = 100;

export const PROJECTS_QUERY_KEY = ['projects'] as const;
export const PROJECTS_LIST_KEY = ['projects', 'list'] as const;
export const projectDetailKey = (id: number) => ['projects', 'detail', id] as const;

// Project photo limits and picker constants (mirroring the API: 6 photos/project, 12 colors/photo, 8 MB).
export const MAX_PROJECT_PHOTOS = 6;
export const MAX_PHOTO_COLORS = 12;
export const MAX_PROJECT_PHOTO_BYTES = 8 * 1024 * 1024;
/** Same accepted image types as the profile photo. */
export const PROJECT_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Sampled square around the pointer on the large photo (7x7 pixels). */
export const PHOTO_SAMPLE_SIDE = 7;
/** Diameter of the round magnifier (7rem = 112px). */
export const PHOTO_MAGNIFIER_SIZE_PX = 112;
/** Magnification factor shown inside the loupe. */
export const PHOTO_MAGNIFIER_ZOOM = 6;
/** Gap between the finger/pointer and the magnifier edge so the finger does not hide the loupe. */
export const PHOTO_MAGNIFIER_OFFSET_PX = 32;
/** Minimum padding between the magnifier and the photo container edge. */
export const PHOTO_MAGNIFIER_EDGE_MARGIN_PX = 8;
/** Debounce while dragging the color picker so match requests do not fire on every frame. */
export const PHOTO_MATCH_DEBOUNCE_MS = 250;
/** Number of closest paints shown under the active photo color. */
export const PHOTO_MATCH_COUNT = 5;
/** Arrow-key step as a fraction of photo width/height (1% normal, 5% with Shift). */
export const PHOTO_KEYBOARD_STEP = 0.01;
export const PHOTO_KEYBOARD_FAST_STEP = 0.05;
/** Maximum color dots previewed on a photo thumbnail badge. */
export const PHOTO_THUMB_DOT_LIMIT = 4;
/** Root margin for lazy-loading project card cover photos as they approach the viewport. */
export const COVER_PREFETCH_ROOT_MARGIN = '200px';

export const projectPhotosKey = (projectId: number) => ['projects', 'photos', projectId] as const;
export const projectPhotoKey = (projectId: number, photoId: number, size: 'sm' | 'lg') =>
  ['projects', 'photos', projectId, photoId, size] as const;
