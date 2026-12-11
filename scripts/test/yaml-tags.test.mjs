import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url));

test('Drupal !!float values do not print warnings', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-'));
  fs.cpSync(at('./fixtures/sync'), dir, { recursive: true });
  fs.appendFileSync(path.join(dir, 'views.view.eventos.yml'), 'extra:\n  lat: !!float 4\n');
  const r = spawnSync(process.execPath, [at('../collect-site.mjs'), dir, '--bundle', 'evento', '--out', path.join(dir, 'out')], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stderr, '');
});
