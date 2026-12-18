// Copies the two PrimeReact themes into public/themes, where the theme <link> loads them from (a <link> cannot point
// into node_modules). Runs after every install; the copies are gitignored. See docs/frontend/ui-styling-strategy.md.
import { cpSync, mkdirSync } from 'node:fs';

for (const theme of ['lara-light-indigo', 'lara-dark-indigo']) {
  mkdirSync(`public/themes/${theme}`, { recursive: true });
  cpSync(`node_modules/primereact/resources/themes/${theme}/theme.css`, `public/themes/${theme}/theme.css`);
}
