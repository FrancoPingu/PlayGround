#!/usr/bin/env bash
set -euo pipefail
: "${CAPTURE_URL:?CAPTURE_URL must be the exact public preview URL}"
: "${CAPTURE_DIR:?CAPTURE_DIR must be set}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module - <<'NODE'
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
const timed = async (label, action) => {
  const started = Date.now();
  try { return await action(); }
  finally { console.log(`${label}: real ${((Date.now() - started) / 1000).toFixed(2)}s`); }
};
let browser;
let exitCode = 0;
try {
  mkdirSync(output, { recursive: true });
  browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }));
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await timed(`${name} page creation`, () => browser.newPage({ viewport: { width, height } }));
    page.setDefaultTimeout(30000);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    let response;
    try {
      response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'load', timeout: 45000 }));
    } catch (error) {
      error.exitCode = 75;
      throw error;
    }
    if (!response?.ok()) {
      const status = response?.status();
      const error = new Error(`Preview returned HTTP ${status ?? 'no response'}: ${url}`);
      error.exitCode = !status || status >= 500 || status === 408 || status === 429 ? 75 : 1;
      throw error;
    }
    await timed(`${name} rendered-content wait`, async () => {
      await page.locator('#game canvas').waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#game canvas');
        return canvas && canvas.width > 0 && canvas.height > 0 && document.fonts.status === 'loaded';
      }, null, { timeout: 30000 });
    });
    if (pageErrors.length) throw new Error(`${name} page error: ${pageErrors.join('; ')}`);
    const start = page.locator('#begin');
    if (await start.isVisible()) {
      await timed(`${name} game start`, () => start.click());
      await page.locator('#start').waitFor({ state: 'hidden', timeout: 5000 });
    }
    await page.waitForTimeout(1000);
    await timed(`${name} screenshot`, () => page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 }));
    await timed(`${name} page close`, () => page.close());
  }
} catch (error) {
  console.error(error);
  exitCode = error.exitCode || (browser?.isConnected() ? 1 : 75);
} finally {
  if (browser) {
    try { await timed('browser close', () => browser.close()); }
    catch (error) { console.error(error); exitCode ||= 75; }
  }
}
process.exitCode = exitCode;
NODE
