import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { ScanPot } from './ScanPot';

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: 'authenticated' }), getSession: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock('@/features/camera-match/hooks/useCamera', () => ({ useCamera: () => ({ videoRef: { current: null }, status: 'ready', retry: vi.fn() }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../lib/photoCrop', async (original) => ({ ...(await original<typeof import('../lib/photoCrop')>()), cropPhoto: async () => new File(['c'], 'label.jpg', { type: 'image/jpeg' }) }));
// jsdom has no object URLs; the crop view previews the chosen photo through one.
Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:photo'), configurable: true });
Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });

const scanned = (over: object) => ({
  id: 7, brandId: 1, brand: 'Vallejo', name: 'Retarder Medium', brandCode: '70.597', hexCode: null, isInInventory: false, quantity: 0, ...over,
});

function renderScan(result: object, source: 'code' | 'photo' = 'code', onClose = vi.fn()) {
  vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
    if (url === '/paints/lookup') return { data: [result] };
    if (url === '/explore/brands') return { data: [{ id: 1, name: 'Vallejo' }] };
    return { data: { topEquivalencies: [] } };
  });
  const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ status: 204 });
  renderWithIntl(<QueryClientProvider client={new QueryClient()}><ScanPot source={source} onClose={onClose} /></QueryClientProvider>);
  return put;
}

const find = async (code = '8429551705974') => {
  await userEvent.type(screen.getByTestId('code-input'), code);
  await userEvent.click(screen.getByTestId('code-submit'));
  await screen.findByTestId('scan-result');
};

describe('ScanPot: a paint already in Existences', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('offers no "add another" for a paint the person does not own', async () => {
    renderScan(scanned({}));
    await find();

    expect(screen.queryByTestId('add-another')).not.toBeInTheDocument();
  });

  it('adds one more pot only after the person confirms', async () => {
    const put = renderScan(scanned({ isInInventory: true, quantity: 2 }));
    await find();
    expect(screen.getByTestId('owned-count')).toHaveTextContent('2 pots');

    await userEvent.click(screen.getByTestId('add-another'));
    expect(put).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByTestId('confirm-add-another'));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7', null, { params: { quantity: 3 } }));
    expect(await screen.findByText('You have 3 pots')).toBeInTheDocument();
  });

  it('keeps the count when the person cancels', async () => {
    const put = renderScan(scanned({ isInInventory: true, quantity: 1 }));
    await find();

    await userEvent.click(screen.getByTestId('add-another'));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(put).not.toHaveBeenCalled();
    expect(screen.getByTestId('owned-count')).toHaveTextContent('1 pot');
  });
});

describe('ScanPot: reading the code from the camera', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('opens the camera inside the page, not the phone\'s camera app, and asks to close when closed', async () => {
    const onClose = vi.fn();
    renderScan(scanned({}), 'photo', onClose);

    expect(await screen.findByTestId('label-camera')).toBeInTheDocument();
    expect(document.querySelector('input[capture]')).toBeNull();

    await userEvent.click(screen.getByTestId('close-label-camera'));
    expect(onClose).toHaveBeenCalled();
  });

  it('sends a chosen photo to be read and shows the paints found', async () => {
    renderScan(scanned({}), 'photo');
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { recognizedText: ['70.597'], candidates: [scanned({})] } });

    await userEvent.upload(await screen.findByTestId('photo-input'), new File(['x'], 'label.jpg', { type: 'image/jpeg' }));
    await userEvent.click(await screen.findByTestId('crop-use')); // the person keeps the box's part of the photo

    expect(await screen.findByTestId('scan-result')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/paints/identify', expect.any(FormData));
  });
});

describe('ScanPot: the pot count after adding a paint', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('says one pot the moment the paint is added, not zero', async () => {
    renderScan(scanned({}));
    await find();

    await userEvent.click(screen.getByTestId('add-to-existences'));

    expect(screen.getByTestId('owned-count')).toHaveTextContent('1 pot');
  });

  it('starts from the count the server gives for a paint already owned', async () => {
    renderScan(scanned({ isInInventory: true, quantity: 1 }));
    await find();

    expect(screen.getByTestId('owned-count')).toHaveTextContent('1 pot');
  });
});

describe('ScanPot: typing a code', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('clears the code with the clear icon', async () => {
    renderScan(scanned({}));
    await userEvent.type(screen.getByTestId('code-input'), '70.597');

    await userEvent.click(screen.getByTestId('code-clear'));

    expect(screen.getByTestId('code-input')).toHaveValue('');
    expect(screen.queryByTestId('code-clear')).not.toBeInTheDocument();
  });
});

const liveScanner = vi.hoisted(() => ({
  onCode: undefined as undefined | ((code: string) => void),
  onClose: undefined as undefined | (() => void),
  continuous: false,
}));

vi.mock('./LiveBarcodeScanner', () => ({
  LiveBarcodeScanner: ({ onCode, onClose, continuous }: { onCode: (code: string) => void; onClose: () => void; continuous?: boolean }) => {
    liveScanner.onCode = onCode;
    liveScanner.onClose = onClose;
    liveScanner.continuous = Boolean(continuous);
    return (
      <div data-testid="barcode-scanner">
        <button type="button" data-testid="close-scanner" onClick={onClose}>Close</button>
      </div>
    );
  },
}));

describe('ScanPot: a brand that is not the code\'s brand', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('says which brand the code belongs to when it is not the chosen one', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/paints/lookup') return { data: [scanned({ brandId: 1, brand: 'Vallejo' })] };
      if (url === '/explore/brands') return { data: [{ id: 1, name: 'Vallejo' }, { id: 2, name: 'AK' }] };
      return { data: { topEquivalencies: [] } };
    });
    renderWithIntl(<QueryClientProvider client={new QueryClient()}><ScanPot /></QueryClientProvider>);
    await userEvent.click(screen.getByTestId('brand-select'));
    await userEvent.click(await screen.findByRole('option', { name: 'AK' }));
    await find();

    expect(screen.getByTestId('brand-mismatch')).toHaveTextContent('belongs to Vallejo, not AK');
  });
});

describe('ScanPot: rapid scan (Count many pots)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    liveScanner.onCode = undefined;
    liveScanner.onClose = undefined;
    liveScanner.continuous = false;
  });

  it('adjusts inventory immediately, vibrates, lists recent scans with Undo, handles unknown barcodes, and refreshes Existences on close', async () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string, config) => {
      if (url === '/explore/brands') return { data: [{ id: 1, name: 'Vallejo' }] };
      if (url === '/paints/lookup') {
        const barcode = (config?.params as { barcode?: string } | undefined)?.barcode;
        return { data: barcode === '8429551705974' ? [scanned({ id: 7, name: 'Retarder Medium' })] : [] };
      }
      return { data: { topEquivalencies: [] } };
    });
    const post = vi.spyOn(apiClient, 'post')
      .mockResolvedValueOnce({ data: { quantity: 3 } })
      .mockResolvedValueOnce({ data: { quantity: 2 } });

    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    renderWithIntl(<QueryClientProvider client={client}><ScanPot /></QueryClientProvider>);

    await userEvent.click(screen.getByTestId('rapid-scan-switch'));
    await userEvent.click(screen.getByTestId('scan-barcode'));
    expect(liveScanner.continuous).toBe(true);

    // Scan a known barcode: adjusts +1, vibrates, stays open, no confirmation card.
    liveScanner.onCode?.('8429551705974');
    await waitFor(() => expect(post).toHaveBeenCalledWith('/users/me/inventory/7/adjust', null, { params: { delta: 1 } }));
    expect(vibrate).toHaveBeenCalled();
    expect(screen.getByTestId('barcode-scanner')).toBeInTheDocument();
    expect(screen.queryByTestId('scan-result')).not.toBeInTheDocument();
    expect(await screen.findByTestId('rapid-scan-item')).toHaveTextContent('Retarder Medium, 3 pots');

    // Scan an unknown barcode: reports it and keeps scanning.
    liveScanner.onCode?.('9999999999999');
    expect(await screen.findByTestId('rapid-unknown')).toHaveTextContent('Unknown barcode: 9999999999999');
    expect(screen.getByTestId('barcode-scanner')).toBeInTheDocument();

    // Undo decrements by 1 and removes the entry.
    await userEvent.click(screen.getByTestId('rapid-undo'));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/users/me/inventory/7/adjust', null, { params: { delta: -1 } }));
    await waitFor(() => expect(screen.queryByTestId('rapid-scan-item')).not.toBeInTheDocument());

    // Closing the scanner refreshes Existences.
    await userEvent.click(screen.getByTestId('close-scanner'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['inventory'] });
  });
});
