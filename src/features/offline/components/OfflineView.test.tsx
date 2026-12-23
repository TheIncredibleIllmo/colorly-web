import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/en.json';
import { saveOfflineLists } from '../lib/offlineLists';
import { OfflineView } from './OfflineView';

vi.mock('@/i18n/navigation', () => ({ Link: (props: React.ComponentProps<'a'>) => <a {...props} /> }));

const show = () => render(<NextIntlClientProvider locale="en" messages={messages}><OfflineView /></NextIntlClientProvider>);

describe('OfflineView', () => {
  beforeEach(() => localStorage.clear());

  it('says so when nothing was saved', () => {
    show();
    expect(screen.getByText(messages.offline.nothing)).toBeVisible();
    expect(screen.queryByTestId('offline-existences')).toBeNull();
  });

  it('shows the saved lists with their pots', () => {
    const paint = { id: 1, name: 'Mephiston Red', brand: 'Citadel', brandCode: '21-03', hexCode: '#960C09', quantity: 2 };
    saveOfflineLists({ userId: 'u1', savedAt: Date.now(), shoppingList: [paint], existences: [], favorites: [] });
    show();
    expect(screen.getByText('Mephiston Red')).toBeVisible();
    expect(screen.getByText('× 2')).toBeVisible();
    expect(screen.getByText('Existences (0)')).toBeVisible();
  });
});
