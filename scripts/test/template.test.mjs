import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkTutorial } from '../lib/tutorial-checks.mjs';
import { readBundle } from '../lib/site-config.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url));

test('the example tutorial passes the checks without warnings', () => {
  const r = checkTutorial(fs.readFileSync(at('./fixtures/manual-evento.md'), 'utf8'), readBundle(at('./fixtures/sync'), 'evento'));
  assert.deepEqual(r, { errors: [], warnings: [] });
});
