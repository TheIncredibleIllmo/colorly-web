import { RECIPE_CARD_HEIGHT, RECIPE_CARD_WIDTH } from '../constants';

export interface RecipeCardIngredient {
  name: string;
  brand: string;
  brandCode: string | null;
  hexCode: string | null;
  ratio: number;
}

export interface RecipeCardInput {
  name: string;
  predictedHex: string | null;
  ingredients: readonly RecipeCardIngredient[];
  estimatedMixLabel: string;
  footerText: string;
}

export interface RecipeCardMixLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  hex: string;
  captionBarY: number;
  captionBarHeight: number;
  labelText: string;
  labelX: number;
  labelY: number;
  hexX: number;
  hexY: number;
  fontSize: number;
}

export interface RecipeCardRowLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  swatch: {
    x: number;
    y: number;
    size: number;
    radius: number;
    hex: string | null;
  };
  name: {
    text: string;
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
  };
  meta: {
    text: string;
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
  };
  share: {
    text: string;
    x: number;
    y: number;
    fontSize: number;
  };
}

export interface RecipeCardLayout {
  width: number;
  height: number;
  title: {
    text: string;
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
  };
  mixSwatch: RecipeCardMixLayout | null;
  rows: RecipeCardRowLayout[];
  footer: {
    text: string;
    x: number;
    y: number;
    fontSize: number;
  };
}

export const RECIPE_CARD_PALETTE = {
  background: '#0F1117',
  rowSurface: '#181C26',
  captionSurface: 'rgba(15, 17, 23, 0.72)',
  border: '#2A3040',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  noColorFill: '#242938',
} as const;

const PADDING_X = 72;
const CONTENT_WIDTH = RECIPE_CARD_WIDTH - PADDING_X * 2;
const TITLE_FONT_SIZE = 50;
const TITLE_Y = 116;
const CONTENT_START_Y = 156;
const FOOTER_TOP_Y = RECIPE_CARD_HEIGHT - 74;
const FOOTER_Y = RECIPE_CARD_HEIGHT - 32;
const FOOTER_FONT_SIZE = 22;
const LIST_BOTTOM_Y = FOOTER_TOP_Y - 20;
const SHARE_COLUMN_WIDTH = 128;
const ROW_PADDING_X = 20;
const SWATCH_TEXT_GAP = 20;
const MAX_ROW_HEIGHT = 92;

/** Trims text so `measure(result) <= maxWidth`, appending an ellipsis when cut. */
export function truncateText(text: string, maxWidth: number, measure: (value: string) => number): string {
  if (maxWidth <= 0) return '';
  if (measure(text) <= maxWidth) return text;

  const ellipsis = '…';
  if (measure(ellipsis) > maxWidth) return '';

  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = `${text.slice(0, mid).trimEnd()}${ellipsis}`;
    if (measure(candidate) <= maxWidth) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return `${text.slice(0, low).trimEnd()}${ellipsis}`;
}

/** Builds a safe PNG file name from a recipe's title ("<recipe-name>.png"). */
export function recipeCardFileName(recipeName: string): string {
  const cleaned = recipeName.replace(/[\\/:*?"<>|]+/g, '-').trim();
  return `${cleaned || 'recipe'}.png`;
}

/** Formats brand and optional brand code as one muted line. */
export function formatIngredientMeta(brand: string, brandCode: string | null): string {
  return [brand.trim(), brandCode?.trim()].filter(Boolean).join(' · ');
}

/** Pure layout maths for the 1080×1350 recipe PNG: computes every box and text anchor with no canvas side effects. */
export function computeRecipeCardLayout(input: RecipeCardInput): RecipeCardLayout {
  const count = input.ingredients.length;
  let cursorY = CONTENT_START_Y;
  let mixSwatch: RecipeCardMixLayout | null = null;

  if (input.predictedHex) {
    const mixHeight = count <= 8 ? 220 : count <= 13 ? 164 : 116;
    const captionBarHeight = count <= 13 ? 48 : 40;
    const captionBarY = cursorY + mixHeight - captionBarHeight;
    const fontSize = count <= 13 ? 22 : 18;
    const textBaseline = captionBarY + Math.round(captionBarHeight * 0.66);

    mixSwatch = {
      x: PADDING_X,
      y: cursorY,
      width: CONTENT_WIDTH,
      height: mixHeight,
      radius: 20,
      hex: input.predictedHex,
      captionBarY,
      captionBarHeight,
      labelText: input.estimatedMixLabel,
      labelX: PADDING_X + 24,
      labelY: textBaseline,
      hexX: PADDING_X + CONTENT_WIDTH - 24,
      hexY: textBaseline,
      fontSize,
    };
    cursorY += mixHeight + (count <= 8 ? 32 : count <= 13 ? 24 : 18);
  }

  const rowGap = count > 12 ? 6 : count > 8 ? 10 : 14;
  const availableHeight = Math.max(0, LIST_BOTTOM_Y - cursorY);
  const rawRowHeight = count > 0
    ? Math.floor((availableHeight - rowGap * (count - 1)) / count)
    : MAX_ROW_HEIGHT;
  const rowHeight = Math.max(36, Math.min(MAX_ROW_HEIGHT, rawRowHeight));

  const tier = rowHeight >= 74 ? 'normal' : rowHeight >= 54 ? 'medium' : 'compact';
  const swatchSize = tier === 'normal' ? 52 : tier === 'medium' ? 38 : 26;
  const nameFontSize = tier === 'normal' ? 28 : tier === 'medium' ? 22 : 17;
  const metaFontSize = tier === 'normal' ? 20 : tier === 'medium' ? 16 : 13;
  const shareFontSize = tier === 'normal' ? 28 : tier === 'medium' ? 22 : 17;
  const rowRadius = tier === 'compact' ? 10 : 14;

  const textX = PADDING_X + ROW_PADDING_X + swatchSize + SWATCH_TEXT_GAP;
  const shareX = PADDING_X + CONTENT_WIDTH - ROW_PADDING_X;
  const textMaxWidth = Math.max(80, shareX - SHARE_COLUMN_WIDTH - textX);

  const rows: RecipeCardRowLayout[] = input.ingredients.map((ingredient, index) => {
    const y = cursorY + index * (rowHeight + rowGap);
    const swatchY = y + Math.round((rowHeight - swatchSize) / 2);
    const nameY = tier === 'normal'
      ? y + Math.round(rowHeight * 0.44)
      : tier === 'medium'
        ? y + Math.round(rowHeight * 0.45)
        : y + Math.round(rowHeight * 0.46);
    const metaY = tier === 'normal'
      ? y + Math.round(rowHeight * 0.78)
      : tier === 'medium'
        ? y + Math.round(rowHeight * 0.82)
        : y + Math.round(rowHeight * 0.86);
    const shareY = y + Math.round(rowHeight * 0.5 + shareFontSize * 0.34);

    return {
      x: PADDING_X,
      y,
      width: CONTENT_WIDTH,
      height: rowHeight,
      radius: rowRadius,
      swatch: {
        x: PADDING_X + ROW_PADDING_X,
        y: swatchY,
        size: swatchSize,
        radius: Math.round(swatchSize * 0.24),
        hex: ingredient.hexCode,
      },
      name: {
        text: ingredient.name,
        x: textX,
        y: nameY,
        maxWidth: textMaxWidth,
        fontSize: nameFontSize,
      },
      meta: {
        text: formatIngredientMeta(ingredient.brand, ingredient.brandCode),
        x: textX,
        y: metaY,
        maxWidth: textMaxWidth,
        fontSize: metaFontSize,
      },
      share: {
        text: `${Math.round(ingredient.ratio * 100)}%`,
        x: shareX,
        y: shareY,
        fontSize: shareFontSize,
      },
    };
  });

  return {
    width: RECIPE_CARD_WIDTH,
    height: RECIPE_CARD_HEIGHT,
    title: {
      text: input.name,
      x: PADDING_X,
      y: TITLE_Y,
      maxWidth: CONTENT_WIDTH,
      fontSize: TITLE_FONT_SIZE,
    },
    mixSwatch,
    rows,
    footer: {
      text: input.footerText,
      x: RECIPE_CARD_WIDTH / 2,
      y: FOOTER_Y,
      fontSize: FOOTER_FONT_SIZE,
    },
  };
}
