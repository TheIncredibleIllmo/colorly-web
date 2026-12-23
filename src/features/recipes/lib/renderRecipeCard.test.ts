import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeRecipeCardLayout } from './recipeCardLayout';
import { drawRecipeCard, shareOrDownloadRecipeCard } from './renderRecipeCard';

describe('drawRecipeCard', () => {
  it('draws the dark background, truncated title, mix swatch, ingredient details, and Colorly footer', () => {
    const drawnTexts: string[] = [];
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      font: '',
      textAlign: 'left',
      fillRect: vi.fn(),
      fillText: vi.fn((text: string) => drawnTexts.push(text)),
      measureText: vi.fn((text: string) => ({ width: text.length * 20 })),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      arcTo: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      clip: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    const layout = computeRecipeCardLayout({
      name: 'Extremely Long Recipe Title That Will Definitely Exceed The Single Line Width On The Card',
      predictedHex: '#884422',
      ingredients: [
        { name: 'Mephiston Red', brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115', ratio: 0.7 },
        { name: 'Abaddon Black', brand: 'Citadel', brandCode: null, hexCode: '#231F20', ratio: 0.3 },
      ],
      estimatedMixLabel: 'Estimated mix',
      footerText: 'Colorly',
    });

    drawRecipeCard(ctx, layout);

    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1080, 1350);
    expect(drawnTexts[0].endsWith('…')).toBe(true);
    expect(drawnTexts).toContain('Estimated mix');
    expect(drawnTexts).toContain('#884422');
    expect(drawnTexts).toContain('Mephiston Red');
    expect(drawnTexts).toContain('Citadel · 21-03');
    expect(drawnTexts).toContain('70%');
    expect(drawnTexts).toContain('Colorly');
  });
});

describe('shareOrDownloadRecipeCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('uses navigator.share({ files }) when navigator.canShare says file sharing is supported', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { share, canShare });

    const blob = new Blob(['png'], { type: 'image/png' });
    const mode = await shareOrDownloadRecipeCard(blob, 'Flesh Mix');

    expect(mode).toBe('shared');
    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Flesh Mix',
      files: [expect.objectContaining({ name: 'Flesh Mix.png', type: 'image/png' })],
    }));
  });

  it('downloads "<recipe-name>.png" when navigator.canShare is unavailable or returns false', async () => {
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: vi.fn().mockReturnValue(false) });
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:recipe-card');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const blob = new Blob(['png'], { type: 'image/png' });
    const mode = await shareOrDownloadRecipeCard(blob, 'Armor Blue');

    expect(mode).toBe('downloaded');
    expect(createUrl).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith('blob:recipe-card');
  });
});
