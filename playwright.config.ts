import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { env } from './src/config/env';

const reporters: ReporterDescription[] = [
  [env.CI ? 'github' : 'list'],
  ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
];

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  fullyParallel: true,
  forbidOnly: env.CI,
  retries: env.CI ? 1 : 0,
  ...(env.WORKERS ? { workers: env.WORKERS } : {}),
  reporter: reporters,

  // Some endpoints are deliberately slow on the server side: register ~3 s,
  // top-up ~2 s, purchase and transfer ~4-6 s
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: env.BASE_URL,
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    extraHTTPHeaders: {
      'X-Synthetic-Test': 'true',
      ...(env.SYNTHETIC_TOKEN ? { 'X-Synthetic-Token': env.SYNTHETIC_TOKEN } : {}),
    },
  },

  projects: [
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: env.API_URL },
    },
    {
      name: 'chromium',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
