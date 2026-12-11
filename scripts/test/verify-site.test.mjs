import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const VERIFY = fileURLToPath(new URL('../verify.mjs', import.meta.url));
const run = md => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-'));
  fs.writeFileSync(path.join(dir, 'dossier.json'), JSON.stringify({ kind: 'site-building', bundle: { id: 'evento' }, fields: [{ name: 'field_fecha', label: 'Fecha' }], views: [] }));
  fs.writeFileSync(path.join(dir, 'm.md'), md);
  return spawnSync(process.execPath, [VERIFY, path.join(dir, 'm.md'), '--dossier', dir], { encoding: 'utf8' });
};

test('site building manual: passes without module checks', () => {
  const r = run('# Evento\n\n## 1. Crear\n\n1. Rellene **Fecha**.\n\nResultado: guardado.\n');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('site building manual: errors give exit code 1', () => {
  const r = run('# Evento\n\nLa Fecha.\n');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /ningún paso/);
});
