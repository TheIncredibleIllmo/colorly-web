/** Every Admin endpoint's .WithName value in colorly-api (IAdminEndpoint). */
export const KNOWN_ADMIN_ACTIONS = [
  'AssignRole',
  'CancelCatalogImport',
  'CountCatalogImports',
  'CountUsers',
  'CreateBrand',
  'CreatePaint',
  'DeletePaint',
  'DeletePaints',
  'GetCatalogImport',
  'ListAdminActions',
  'ListAdminBrands',
  'ListCatalogImports',
  'ReindexSearch',
  'RestoreUser',
  'SearchUsers',
  'StartCatalogImport',
  'SuspendUser',
  'UpdateBrand',
  'UpdatePaint',
  'UploadBrandLogo',
] as const;

export type KnownAdminAction = (typeof KNOWN_ADMIN_ACTIONS)[number];

const KNOWN_ACTION_SET: ReadonlySet<string> = new Set(KNOWN_ADMIN_ACTIONS);

/** Whether an audit action name has a dedicated human-readable label. */
export function isKnownAdminAction(action: string): action is KnownAdminAction {
  return KNOWN_ACTION_SET.has(action);
}

export type AdminActionOutcome = 'done' | 'refused' | 'failed';

/** Maps the recorded HTTP status code to a plain outcome: 2xx done, 4xx refused, 5xx (or other) failed. */
export function actionOutcome(statusCode: number): AdminActionOutcome {
  if (statusCode >= 200 && statusCode < 300) return 'done';
  if (statusCode >= 400 && statusCode < 500) return 'refused';
  return 'failed';
}

export const OUTCOME_VARIANT: Record<AdminActionOutcome, 'success' | 'warning' | 'destructive'> = {
  done: 'success',
  refused: 'warning',
  failed: 'destructive',
};
