/**
 * iOS launch screens for the home-screen app (PWA). Safari shows one of these while the app loads; without a match it
 * shows a blank white screen. Each file is the Colorly mark centred on the brand background, made for one screen size.
 * `media` matches the device's CSS size and pixel ratio, as iOS reads it.
 */
export interface SplashScreen {
  url: string;
  media: string;
}

/** One entry per iPhone or iPad screen size in portrait. Files live in public/icons/splash/. */
const SCREENS: { size: string; width: number; height: number; ratio: 2 | 3 }[] = [
  { size: '750x1334', width: 375, height: 667, ratio: 2 }, // iPhone SE (2nd and 3rd gen), 8
  { size: '828x1792', width: 414, height: 896, ratio: 2 }, // iPhone XR, 11
  { size: '1125x2436', width: 375, height: 812, ratio: 3 }, // iPhone X, XS, 11 Pro
  { size: '1170x2532', width: 390, height: 844, ratio: 3 }, // iPhone 12, 13, 14
  { size: '1179x2556', width: 393, height: 852, ratio: 3 }, // iPhone 14 Pro, 15, 16
  { size: '1206x2622', width: 402, height: 874, ratio: 3 }, // iPhone 16 Pro
  { size: '1242x2688', width: 414, height: 896, ratio: 3 }, // iPhone XS Max, 11 Pro Max
  { size: '1284x2778', width: 428, height: 926, ratio: 3 }, // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
  { size: '1290x2796', width: 430, height: 932, ratio: 3 }, // iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  { size: '1260x2736', width: 420, height: 912, ratio: 3 }, // iPhone Air
  { size: '1320x2868', width: 440, height: 956, ratio: 3 }, // iPhone 16 Pro Max, 17 Pro Max
  { size: '1536x2048', width: 768, height: 1024, ratio: 2 }, // iPad (portrait)
];

export const SPLASH_SCREENS: readonly SplashScreen[] = SCREENS.map(({ size, width, height, ratio }) => ({
  url: `/icons/splash/apple-splash-${size}.png`,
  media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
}));
