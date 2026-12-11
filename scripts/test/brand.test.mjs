import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { brandFile } from '../lib/brand.mjs';

test('a local brand file replaces the default one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-'));
  assert.equal(brandFile(dir), path.join(dir, 'brand.json'));
  fs.writeFileSync(path.join(dir, 'brand.local.json'), '{}');
  assert.equal(brandFile(dir), path.join(dir, 'brand.local.json'));
});
