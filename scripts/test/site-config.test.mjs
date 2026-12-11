import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readBundle } from '../lib/site-config.mjs';

const FIX = fileURLToPath(new URL('./fixtures/sync', import.meta.url));

test('reads bundle, fields and only the views that filter it', () => {
  const s = readBundle(FIX, 'evento');
  assert.equal(s.bundle.label, 'Evento');
  assert.equal(s.bundle.url, '/admin/structure/types/manage/evento');
  assert.deepEqual(s.fields.map(f => f.name), ['field_fecha', 'field_roto']);
  assert.equal(s.fields[0].required, true);
  assert.equal(s.fields[0].cardinality, 1);
  assert.equal(s.fields[0].widget, 'datetime_default');
  assert.deepEqual(s.views.map(v => v.id), ['eventos']);
  assert.equal(s.views[0].displays.find(d => d.plugin === 'page').path, '/eventos');
});

test('reports incomplete configuration instead of inventing it', () => {
  const s = readBundle(FIX, 'evento');
  assert.equal(s.fields[1].cardinality, null);
  assert.match(s.warnings.join(), /field_roto/);
});

test('unknown bundle names the available ones', () => {
  assert.throws(() => readBundle(FIX, 'nada'), /evento/);
});
