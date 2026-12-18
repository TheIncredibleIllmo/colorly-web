/** Rows the import has dealt with so far, as a percentage for the Progress bar (0 when nothing is known yet). */
export function importPercent(total: number, succeeded: number, failed: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round(((succeeded + failed) / total) * 100));
}

/** The Badge variant of an import's status. */
export function importBadge(status: string): 'success' | 'warning' | 'secondary' {
  if (status === 'Completed') return 'success';
  if (status === 'Cancelled') return 'secondary';
  return 'warning';
}

/** An Admin's own account cannot be changed from the list, and an erased one cannot be restored. */
export function userStatus(user: { isDeleted: boolean; isErased: boolean }): 'active' | 'suspended' | 'erased' {
  if (user.isErased) return 'erased';
  return user.isDeleted ? 'suspended' : 'active';
}
