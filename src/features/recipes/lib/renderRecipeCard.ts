import {
  computeRecipeCardLayout,
  RECIPE_CARD_PALETTE,
  recipeCardFileName,
  type RecipeCardInput,
  type RecipeCardLayout,
  truncateText,
} from './recipeCardLayout';

const FONT_FAMILY = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Thin canvas renderer: reads coordinates from `computeRecipeCardLayout` and paints the 1080×1350 card. */
export function drawRecipeCard(ctx: CanvasRenderingContext2D, layout: RecipeCardLayout): void {
  const measure = (text: string) => ctx.measureText(text).width;

  ctx.fillStyle = RECIPE_CARD_PALETTE.background;
  ctx.fillRect(0, 0, layout.width, layout.height);

  // Recipe title.
  ctx.fillStyle = RECIPE_CARD_PALETTE.textPrimary;
  ctx.textAlign = 'left';
  ctx.font = `600 ${layout.title.fontSize}px ${FONT_FAMILY}`;
  ctx.fillText(truncateText(layout.title.text, layout.title.maxWidth, measure), layout.title.x, layout.title.y);

  // Estimated mix large swatch with dark bottom caption bar for legibility over any paint color.
  if (layout.mixSwatch) {
    const mix = layout.mixSwatch;
    ctx.save();
    roundedRectPath(ctx, mix.x, mix.y, mix.width, mix.height, mix.radius);
    ctx.clip();
    ctx.fillStyle = mix.hex;
    ctx.fillRect(mix.x, mix.y, mix.width, mix.height);
    ctx.fillStyle = RECIPE_CARD_PALETTE.captionSurface;
    ctx.fillRect(mix.x, mix.captionBarY, mix.width, mix.captionBarHeight);
    ctx.restore();

    ctx.strokeStyle = RECIPE_CARD_PALETTE.border;
    ctx.lineWidth = 2;
    roundedRectPath(ctx, mix.x, mix.y, mix.width, mix.height, mix.radius);
    ctx.stroke();

    ctx.fillStyle = RECIPE_CARD_PALETTE.textPrimary;
    ctx.font = `500 ${mix.fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText(mix.labelText, mix.labelX, mix.labelY);
    ctx.textAlign = 'right';
    ctx.fillText(mix.hex.toUpperCase(), mix.hexX, mix.hexY);
  }

  // Ingredient rows.
  for (const row of layout.rows) {
    ctx.fillStyle = RECIPE_CARD_PALETTE.rowSurface;
    roundedRectPath(ctx, row.x, row.y, row.width, row.height, row.radius);
    ctx.fill();
    ctx.strokeStyle = RECIPE_CARD_PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = row.swatch.hex ?? RECIPE_CARD_PALETTE.noColorFill;
    roundedRectPath(ctx, row.swatch.x, row.swatch.y, row.swatch.size, row.swatch.size, row.swatch.radius);
    ctx.fill();
    ctx.strokeStyle = RECIPE_CARD_PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = RECIPE_CARD_PALETTE.textPrimary;
    ctx.font = `600 ${row.name.fontSize}px ${FONT_FAMILY}`;
    ctx.fillText(truncateText(row.name.text, row.name.maxWidth, measure), row.name.x, row.name.y);

    if (row.meta.text) {
      ctx.fillStyle = RECIPE_CARD_PALETTE.textMuted;
      ctx.font = `400 ${row.meta.fontSize}px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(row.meta.text, row.meta.maxWidth, measure), row.meta.x, row.meta.y);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = RECIPE_CARD_PALETTE.textSecondary;
    ctx.font = `600 ${row.share.fontSize}px ${FONT_FAMILY}`;
    ctx.fillText(row.share.text, row.share.x, row.share.y);
  }

  // Footer watermark.
  ctx.textAlign = 'center';
  ctx.fillStyle = RECIPE_CARD_PALETTE.textMuted;
  ctx.font = `500 ${layout.footer.fontSize}px ${FONT_FAMILY}`;
  ctx.fillText(layout.footer.text, layout.footer.x, layout.footer.y);
}

/** Draws the recipe card onto an offscreen canvas and encodes it as a PNG Blob locally. */
export async function renderRecipeCardBlob(input: RecipeCardInput): Promise<Blob> {
  const layout = computeRecipeCardLayout(input);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable');
  drawRecipeCard(ctx, layout);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG'));
    }, 'image/png');
  });
}

/** Shares the PNG with Web Share when file sharing is supported, otherwise triggers a download as "<recipe-name>.png". */
export async function shareOrDownloadRecipeCard(blob: Blob, recipeName: string): Promise<'shared' | 'downloaded'> {
  const fileName = recipeCardFileName(recipeName);
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined'
    && typeof navigator.canShare === 'function'
    && typeof navigator.share === 'function'
    && navigator.canShare({ files: [file] })
  ) {
    await navigator.share({ files: [file], title: recipeName });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
  return 'downloaded';
}
