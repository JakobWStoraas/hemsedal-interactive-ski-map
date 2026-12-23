import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [
            'tests/unit/**/*.test.ts',
            'tests/integration/**/*.test.ts',
          ],
          exclude: [
            'tests/e2e/**',
            'node_modules/**',
            'dist/**',
            'dist-server/**',
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['tests/unit/**/*.test.tsx'],
          exclude: [
            'tests/e2e/**',
            'node_modules/**',
            'dist/**',
            'dist-server/**',
          ],
        },
      },
    ],
  },
});
