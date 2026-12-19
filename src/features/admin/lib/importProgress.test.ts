import { describe, expect, it } from 'vitest';
import { importBadge, importPercent, importShowsProgress, importUndoAction, userStatus } from './importProgress';

describe('importPercent', () => {
  it('counts succeeded and failed rows against the total', () => expect(importPercent(200, 50, 50)).toBe(50));
  it('is 0 without rows and never above 100', () => {
    expect(importPercent(0, 0, 0)).toBe(0);
    expect(importPercent(10, 20, 0)).toBe(100);
  });
});

describe('importBadge', () => {
  it('is green when completed, grey when cancelled, amber otherwise', () => {
    expect(importBadge('Completed')).toBe('success');
    expect(importBadge('Cancelled')).toBe('secondary');
    expect(importBadge('Processing')).toBe('warning');
    expect(importBadge('Cancelling')).toBe('warning');
  });
});

describe('userStatus', () => {
  it('tells erased from suspended from active', () => {
    expect(userStatus({ isDeleted: true, isErased: true })).toBe('erased');
    expect(userStatus({ isDeleted: true, isErased: false })).toBe('suspended');
    expect(userStatus({ isDeleted: false, isErased: false })).toBe('active');
  });
});

describe('importShowsProgress', () => {
  it('shows the bar while running and full once completed, not for a cancelled import', () => {
    expect(['Processing', 'Cancelling', 'Completed'].map(importShowsProgress)).toEqual([true, true, true]);
    expect(importShowsProgress('Cancelled')).toBe(false);
  });
});

describe('importUndoAction', () => {
  it('cancels one that is running, undoes one that finished, and offers nothing else', () => {
    expect(importUndoAction('Processing')).toBe('cancel');
    expect(importUndoAction('Completed')).toBe('undo');
    expect(importUndoAction('Cancelling')).toBeNull();
    expect(importUndoAction('Cancelled')).toBeNull();
  });
});
