import fs from 'node:fs';
import { chromium, defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3001';
const BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/ms-playwright';

function resolveChromiumExecutable(): string | undefined {
  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return undefined;
    }
  } catch {
    // Fall through to preinstalled Chromium candidates
  }

  const candidates = [
    `${BROWSERS_PATH}/chromium-1255/chrome-linux64/chrome`,
    `${BROWSERS_PATH}/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`,
    process.env.CHROME_EXECUTABLE,
    '/usr/bin/google-chrome',
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => fs.existsSync(candidate));
}

const CHROMIUM_WEBGL_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--disable-dev-shm-usage',
];

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 1,
  workers: 2,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
  ],
  use: {
    baseURL: BASE_URL,
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        launchOptions: {
          executablePath: resolveChromiumExecutable(),
          args: CHROMIUM_WEBGL_ARGS,
        },
      },
    },
  ],
  webServer:
    process.env.E2E_SKIP_WEBSERVER === '1'
      ? undefined
      : {
          command: 'pnpm start',
          url: `${BASE_URL}/api/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
          stdout: 'pipe',
          stderr: 'pipe',
          env: {
            ...process.env,
            PORT: process.env.PORT || '3001',
            PLAYWRIGHT_BROWSERS_PATH: BROWSERS_PATH,
          },
        },
});
