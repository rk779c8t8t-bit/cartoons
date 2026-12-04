// Loads Playwright from the project (npm i -D playwright) or from the global npm root.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch {
  const root = execSync('npm root -g').toString().trim();
  pw = require(path.join(root, 'playwright'));
}
export const { chromium } = pw;
