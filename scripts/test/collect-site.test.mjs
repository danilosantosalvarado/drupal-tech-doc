import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));

test('writes a site building dossier', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'dossier-'));
  execFileSync(process.execPath, [here('../collect-site.mjs'), here('./fixtures/sync'), '--bundle', 'evento', '--out', out]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'dossier.json'), 'utf8')).kind, 'site-building');
  const md = fs.readFileSync(path.join(out, 'dossier.md'), 'utf8');
  assert.ok(md.includes('A \\| B'));
  assert.match(md, /## Avisos[\s\S]*field_roto/);
});
