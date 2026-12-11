import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTutorial, inflesz } from '../lib/tutorial-checks.mjs';

const site = { bundle: { id: 'evento', label: 'Evento' }, fields: [{ name: 'field_fecha', label: 'Fecha' }], views: [] };
const good = `# Evento

## 1. Crear un evento

1. Pulse **Añadir contenido**.
2. Rellene **Fecha** (\`field_fecha\`).

Resultado: el evento queda guardado.
`;
const errors = md => checkTutorial(md, site).errors.join('\n');
const warnings = md => checkTutorial(md, site).warnings.join('\n');

test('a correct tutorial has no errors', () => assert.deepEqual(checkTutorial(good, site).errors, []));
test('no numbered steps is an error', () => assert.match(errors('# Evento\n\nLa Fecha es un campo.\n'), /ningún paso/));
test('steps without image or result are an error', () => assert.match(errors(good.replace(/^Resultado:.*$/m, '')), /sin captura ni resultado/));
test('an image closes the steps', () => assert.deepEqual(checkTutorial(good.replace(/^Resultado:.*$/m, '![Formulario del evento](a.png)'), site).errors, []));
test('invented field is an error', () => assert.match(errors(good + '\nUse `field_lugar`.\n'), /field_lugar/));
test('undocumented field is an error', () => assert.match(errors(good.replace(/\*\*Fecha\*\* \(`field_fecha`\)/, 'el formulario')), /Fecha/));
test('long sentence warns', () => assert.match(warnings(good + `\n${'palabra '.repeat(31)}fin.\n`), /frase de/));
test('unexplained acronym warns', () => assert.match(warnings(good + '\nRevise el SEO.\n'), /SEO/));
test('explained acronym does not warn', () => assert.doesNotMatch(warnings(good + '\nRevise el SEO (posicionamiento en buscadores).\n'), /SEO/));
test('hard prose warns about readability', () => assert.match(warnings(good + '\nLa parametrización institucionalizada condiciona automáticamente las configuraciones administrativas correspondientes, imposibilitando interpretaciones simplificadas.\n'.repeat(6)), /legibilidad/));
test('simple sentence is very readable', () => assert.ok(inflesz('El sol sale.') > 80));
