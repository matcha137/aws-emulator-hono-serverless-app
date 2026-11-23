import { defineConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
const { url } = JSON.parse(readFileSync('.local/deployment.json', 'utf8'));
export default defineConfig({
  testDir: './test/browser',
  workers: 1,
  timeout: 90000,
  use: {
    actionTimeout: 15000,
    baseURL: url + '/',
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] },
  },
});
