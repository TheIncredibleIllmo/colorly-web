import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEARCH_DELAY_MS } from '../constants';
import { useSearchBox } from './useSearchBox';

describe('useSearchBox', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const pause = () => act(() => { vi.advanceTimersByTime(SEARCH_DELAY_MS + 10); });

  it('commits the text to the URL once typing pauses', () => {
    const commit = vi.fn();
    const { result } = renderHook(() => useSearchBox(undefined, commit));

    act(() => result.current[1]('pru'));
    expect(commit).not.toHaveBeenCalled();
    pause();

    expect(commit).toHaveBeenCalledWith('pru');
  });

  it('does not rewrite what is typed when the URL answers late with an older value', () => {
    const commit = vi.fn();
    const { result, rerender } = renderHook(({ q }) => useSearchBox(q, commit), { initialProps: { q: undefined as string | undefined } });

    act(() => result.current[1]('pru'));
    pause();
    act(() => result.current[1]('prus')); // typing goes on while the URL has not moved
    pause();
    rerender({ q: 'pru' }); // the first commit comes back late
    expect(result.current[0]).toBe('prus');
    rerender({ q: 'prus' });
    expect(result.current[0]).toBe('prus');
  });

  it('follows a change that did not come from the box (Clear all, Back)', () => {
    const { result, rerender } = renderHook(({ q }) => useSearchBox(q, vi.fn()), { initialProps: { q: 'gold' as string | undefined } });
    expect(result.current[0]).toBe('gold');

    rerender({ q: undefined });

    expect(result.current[0]).toBe('');
  });

  it('starts from the URL text', () => {
    const { result } = renderHook(() => useSearchBox('blue', vi.fn()));

    expect(result.current[0]).toBe('blue');
  });
});
