import {continueRender, delayRender} from 'remotion';
import '@fontsource/oswald/cyrillic-700.css';
import '@fontsource/oswald/latin-700.css';
import '@fontsource/oswald/cyrillic-600.css';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/permanent-marker/latin-400.css';

let done = false;
export const ensureFonts = () => {
  if (done || typeof document === 'undefined') return;
  done = true;
  const h = delayRender('fonts');
  Promise.all([
    document.fonts.load('700 80px Oswald', 'АБВ ABC 1972'),
    document.fonts.load('600 80px Oswald', 'АБВ ABC'),
    document.fonts.load('400 80px "Permanent Marker"', 'ABC'),
  ]).then(() => document.fonts.ready).then(() => continueRender(h)).catch(() => continueRender(h));
};
