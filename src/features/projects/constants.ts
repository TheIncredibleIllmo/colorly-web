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
