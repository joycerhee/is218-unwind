// Browser tests: start the real server on a throwaway database, then click through it.
const { defineConfig, devices } = require('@playwright/test');

// If a machine has its own Chromium (like a cloud sandbox), point PW_CHROMIUM_PATH at it.
// On a normal laptop, run `npx playwright install chromium` once instead.
const launchOptions = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

module.exports = defineConfig({
  testDir: 'test/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3100', trace: 'off', launchOptions },
  webServer: {
    command: 'node test/e2e/serve.js',
    url: 'http://localhost:3100/index.html',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
});
