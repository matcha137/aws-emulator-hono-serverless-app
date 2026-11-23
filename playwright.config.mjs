import { defineConfig } from '@playwright/test';
import { createHash, X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { url } from './scripts/test-config.mjs';

// Chromium trusts the key generated for this emulator run only.
const certificate = new X509Certificate(readFileSync(process.env.NODE_EXTRA_CA_CERTS));
const emulatorPin = createHash('sha256').update(certificate.publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
export default defineConfig({
  testDir: './test/browser',
  workers: 1,
  timeout: 90000,
  use: {
    actionTimeout: 15000,
    baseURL: url + '/',
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
      args: ['--no-sandbox', `--ignore-certificate-errors-spki-list=${emulatorPin}`],
    },
  },
});
