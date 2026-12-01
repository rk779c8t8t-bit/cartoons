import {Config} from '@remotion/cli/config';

// Pre-installed Chromium headless shell (no download needed in this environment).
// Override with REMOTION_BROWSER=/path/to/chrome if rendering elsewhere.
const browser = process.env.REMOTION_BROWSER ??
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const fs = require('fs');
if (fs.existsSync(browser)) Config.setBrowserExecutable(browser);

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setChromiumOpenGlRenderer('swangle');
