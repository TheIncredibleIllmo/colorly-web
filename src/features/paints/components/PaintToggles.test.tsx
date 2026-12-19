import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { PaintToggles } from './PaintToggles';

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: 'authenticated' }) }));

const renderToggles = (props: { isFavorite: boolean; inExistences: boolean }) =>
  renderWithIntl(<QueryClientProvider client={new QueryClient()}><PaintToggles paintId={1} {...props} /></QueryClientProvider>);

describe('PaintToggles', () => {
  it('tells what the heart does when it is hovered', async () => {
    renderToggles({ isFavorite: false, inExistences: false });

    await userEvent.hover(screen.getByTestId('favorite-toggle'));

    expect(await screen.findByText('Add to favorites', { selector: '[data-slot=tooltip-content]' })).toBeInTheDocument();
  });

  it('tells what the box does, and says remove once the paint is owned', async () => {
    renderToggles({ isFavorite: false, inExistences: true });

    await userEvent.hover(screen.getByTestId('existence-toggle'));

    expect(await screen.findByText('Remove from Existences', { selector: '[data-slot=tooltip-content]' })).toBeInTheDocument();
  });

  it('keeps the accessible name on the buttons', () => {
    renderToggles({ isFavorite: true, inExistences: false });

    expect(screen.getByRole('button', { name: 'Remove from favorites' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Add to Existences' })).toHaveAttribute('aria-pressed', 'false');
  });
});
