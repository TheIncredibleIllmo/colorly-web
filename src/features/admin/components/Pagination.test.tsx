import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { pageCount, Pagination } from './Pagination';

describe('pageCount', () => {
  it('returns at least 1 even for an empty list', () => {
    expect(pageCount(0, 25)).toBe(1);
    expect(pageCount(-5, 25)).toBe(1);
  });

  it('rounds up partial pages from the total and page size', () => {
    expect(pageCount(1, 25)).toBe(1);
    expect(pageCount(25, 25)).toBe(1);
    expect(pageCount(26, 25)).toBe(2);
    expect(pageCount(50, 25)).toBe(2);
    expect(pageCount(51, 25)).toBe(3);
  });
});

describe('Pagination', () => {
  it('shows "Page X of N" and disables Previous on the first page', async () => {
    const onPageChange = vi.fn();
    renderWithIntl(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 3');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('enables both Previous and Next on a middle page and reports the target page', async () => {
    const onPageChange = vi.fn();
    renderWithIntl(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 3');
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });

  it('disables Next on the last page', () => {
    renderWithIntl(<Pagination page={3} totalPages={3} onPageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('disables both buttons on a single-page list', () => {
    renderWithIntl(<Pagination page={1} totalPages={1} onPageChange={vi.fn()} />);
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 1');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('renders Spanish labels when the locale is es', () => {
    renderWithIntl(<Pagination page={2} totalPages={5} onPageChange={vi.fn()} />, 'es');

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Página 2 de 5');
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
  });

  it('falls back to "Page X" and enables Next when totalPages is unknown and hasNext is true', () => {
    renderWithIntl(<Pagination page={1} hasNext onPageChange={vi.fn()} />);

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('falls back to "Page X" and disables Next when totalPages is unknown and hasNext is false', () => {
    renderWithIntl(<Pagination page={2} hasNext={false} onPageChange={vi.fn()} />);

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
