// Utilidades compartidas: dependencias bajo demanda y localización de Chrome en macOS, Linux y Windows.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL = path.resolve(SCRIPTS, '..');
const require = createRequire(import.meta.url);

/** Instala `playwright-core` y `yaml` en scripts/node_modules la primera vez (necesita Node >= 18 y red). */
export function ensureDeps() {
  if (fs.existsSync(path.join(SCRIPTS, 'node_modules/playwright-core')) && fs.existsSync(path.join(SCRIPTS, 'node_modules/yaml'))) return;
  console.error('[drupal-tech-doc] Instalando dependencias (una sola vez)…');
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: SCRIPTS, stdio: 'inherit' });
}

export const dep = name => { ensureDeps(); return require(path.join(SCRIPTS, 'node_modules', name)); };

/** Ruta de un Chrome/Chromium utilizable, o undefined. Orden: CHROME_PATH → navegador del sistema → caché de Playwright. */
export function findChrome() {
  const home = os.homedir(); const c = [process.env.CHROME_PATH];
  if (process.platform === 'darwin') c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium');
  else if (process.platform === 'win32') for (const b of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]) if (b) c.push(path.join(b, 'Google/Chrome/Application/chrome.exe'), path.join(b, 'Chromium/Application/chrome.exe'));
  else c.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium');
  if (process.platform === 'win32') c.push(...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].filter(k => process.env[k]).flatMap(k => [path.join(process.env[k], 'Google/Chrome/Application/chrome.exe')]));
  const caches = [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(home, 'Library/Caches/ms-playwright'), path.join(home, '.cache/ms-playwright'), process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright')].filter(Boolean);
  const rel = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-win/chrome.exe'];
  for (const cache of caches) if (fs.existsSync(cache)) for (const d of fs.readdirSync(cache).filter(x => /^chromium-\d+$/.test(x)).sort().reverse()) for (const r of rel) c.push(path.join(cache, d, r));
  return c.find(p => p && fs.existsSync(p));
}

export const NO_CHROME = 'No se encontró Chrome/Chromium. Instálelo, defina CHROME_PATH, o ejecute: node ' + path.join(SCRIPTS, 'node_modules/playwright-core/cli.js') + ' install chromium';
