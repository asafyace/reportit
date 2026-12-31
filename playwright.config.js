import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  retries: 0,
  use: { baseURL: 'http://localhost:8080', timezoneId: 'Asia/Jerusalem' },
  webServer: { command: 'node serve.js', url: 'http://localhost:8080', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
