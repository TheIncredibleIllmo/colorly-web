'use client';

import { useEffect, useState } from 'react';

const SPLASH_SESSION_KEY = 'colorly:pwa-splash';
const HOLD_MS = 450;
const FADE_MS = 300;

/**
 * Runs in <head> before first paint. In standalone PWA launches (where modern iOS frequently skips
 * apple-touch-startup-image and shows a snapshot instead), marks <html data-pwa-splash="1"> once per
 * session so the SSR-rendered Colorly launch screen is painted on frame 0 with zero network wait.
 */
export const pwaSplashBootScript = `try{var s=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(s&&!sessionStorage.getItem('${SPLASH_SESSION_KEY}')){sessionStorage.setItem('${SPLASH_SESSION_KEY}','1');document.documentElement.dataset.pwaSplash='1'}}catch(e){}`;

export function PwaSplash() {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (document.documentElement.dataset.pwaSplash !== '1') return;
    const hold = window.setTimeout(() => setFading(true), HOLD_MS);
    const done = window.setTimeout(() => {
      delete document.documentElement.dataset.pwaSplash;
    }, HOLD_MS + FADE_MS);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(done);
    };
  }, []);

  return (
    <div
      id="pwa-splash"
      aria-hidden="true"
      // The theme's own colors, set by the theme boot script before the first paint. h-lvh, not inset-0: an iPhone
      // home-screen app can lay out a fixed box shorter than the screen on launch and leave a strip at the bottom.
      className={`fixed top-0 left-0 z-[9999] hidden h-lvh min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background text-foreground transition-opacity duration-300 ${fading ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <svg width="112" height="112" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M16.0002 5.12012C18.6114 8.60172 24.269 13.8241 24.269 18.6113C24.269 23.1809 20.5698 26.8801 16.0002 26.8801C11.4306 26.8801 7.73145 23.1809 7.73145 18.6113C7.73145 13.8241 13.389 8.60172 16.0002 5.12012Z"
          fill="currentColor"
        />
        <path
          d="M16.0001 13.8242C16.8404 13.8242 17.6659 14.0454 18.3937 14.4656C19.1214 14.8857 19.7258 15.4901 20.1459 16.2178C20.5661 16.9456 20.7873 17.7711 20.7873 18.6114C20.7873 19.4517 20.5661 20.2773 20.1459 21.005L16.0001 18.6114V13.8242Z"
          fill="#E5484D"
        />
        <path
          d="M20.1459 21.005C19.7258 21.7328 19.1214 22.3371 18.3937 22.7573C17.6659 23.1774 16.8404 23.3986 16.0001 23.3986C15.1598 23.3986 14.3342 23.1774 13.6065 22.7573C12.8787 22.3371 12.2744 21.7328 11.8543 21.005L16.0001 18.6114L20.1459 21.005Z"
          fill="#30A46C"
        />
        <path
          d="M11.8543 21.005C11.4341 20.2773 11.2129 19.4517 11.2129 18.6114C11.2129 17.7711 11.4341 16.9456 11.8543 16.2178C12.2744 15.4901 12.8787 14.8857 13.6065 14.4656C14.3342 14.0454 15.1598 13.8242 16.0001 13.8242V18.6114L11.8543 21.005Z"
          fill="#F5B83D"
        />
      </svg>
      <span className="font-heading text-3xl font-semibold tracking-tight">Colorly</span>
    </div>
  );
}
