import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Unit and component tests, co-located with the code (*.test.ts, *.test.tsx). See docs/frontend/unit-testing-strategy.md.
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'messages/**/*.test.ts'],
    css: false,
  },
});
