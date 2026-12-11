import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readBundle } from '../lib/site-config.mjs';
import { checkTutorial } from '../lib/tutorial-checks.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url));
// Copia de las fixtures con archivos añadidos o reemplazados
const sync = files => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-'));
  fs.cpSync(at('./fixtures/sync'), dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), text); }
  return dir;
};
const manual = extra => `# Evento\n\n## 1. Crear\n\n1. Rellene **Fecha** y **A | B**.\n\nResultado: guardado.\n\n${extra}\n`;

test('names that exist elsewhere in the site are not invented fields', () => {
  const site = readBundle(sync({ 'field.storage.paragraph.field_texto.yml': 'field_name: field_texto\n', 'core.extension.yml': 'module:\n  field_group: 0\n' }), 'evento');
  assert.deepEqual(checkTutorial(manual('Use `field_texto`, `field_group` y `field_fecha_value`.'), site).errors, []);
  assert.match(checkTutorial(manual('Use `field_lugar`.'), site).errors.join(), /field_lugar/);
});

test('a field is hidden only when the display says so', () => {
  const dir = sync({ 'core.entity_form_display.node.evento.default.yml': 'content: {}\nhidden:\n  field_fecha: true\n' });
  const s = readBundle(dir, 'evento');
  assert.equal(s.fields[0].widget, 'hidden');
  assert.equal(s.fields[1].widget, null);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
  execFileSync(process.execPath, [at('../collect-site.mjs'), dir, '--bundle', 'evento', '--out', out]);
  const row = fs.readFileSync(path.join(out, 'dossier.md'), 'utf8').split('\n').find(l => l.includes('field_roto'));
  assert.match(row, /no determinado/);
});

test('uses the Spanish translation of labels', () => {
  const s = readBundle(sync({
    'node.type.evento.yml': 'langcode: en\ntype: evento\nname: Event\n',
    'language/es/node.type.evento.yml': 'name: Evento\n',
    'field.field.node.evento.field_fecha.yml': 'langcode: en\nfield_name: field_fecha\nlabel: Date\nfield_type: datetime\n',
    'language/es/field.field.node.evento.field_fecha.yml': 'label: Fecha\n',
  }), 'evento');
  assert.equal(s.bundle.label, 'Evento');
  assert.equal(s.fields[0].label, 'Fecha');
});

test('warns when a label has no Spanish translation', () => {
  const s = readBundle(sync({ 'field.field.node.evento.field_fecha.yml': 'langcode: en\nfield_name: field_fecha\nlabel: Date\nfield_type: datetime\n' }), 'evento');
  assert.match(s.warnings.join(), /field_fecha.*pantalla/);
});

test('a view that excludes the bundle does not list it', () => {
  const view = 'id: sin\nlabel: Sin eventos\ndisplay:\n  default:\n    id: default\n    display_plugin: default\n    display_options:\n      filters:\n        type:\n          field: type\n          entity_type: node\n          operator: \'not in\'\n          value:\n            evento: evento\n';
  assert.deepEqual(readBundle(sync({ 'views.view.sin.yml': view }), 'evento').views.map(v => v.id), ['eventos']);
});

test('unfilled template placeholders are errors', () => {
  const site = readBundle(at('./fixtures/sync'), 'evento');
  const errors = checkTutorial(manual('**Proyecto:** <dominio>\n\n| <término> | x |'), site).errors.join();
  assert.match(errors, /<dominio>/);
  assert.match(errors, /<término>/);
  assert.deepEqual(checkTutorial(manual('Línea<br>nueva, `<div>` y <https://drupal.org>.'), site).errors, []);
});
