#!/usr/bin/env node
// drupal-tech-doc — dossier de site building: un tipo de contenido y sus vistas, desde config/sync. Solo lectura.
// Uso: node collect-site.mjs <config/sync> --bundle <id> [--out <carpeta>]
import fs from 'node:fs';
import path from 'node:path';
import { readBundle } from './lib/site-config.mjs';
import { opt } from './lib/cli.mjs';

const args = process.argv.slice(2);
const bundle = opt(args, '--bundle');
if (!args[0] || args[0].startsWith('-') || !bundle) { console.error('Uso: collect-site.mjs <config/sync> --bundle <id> [--out <carpeta>]'); process.exit(2); }
let site;
try { site = readBundle(path.resolve(args[0]), bundle); } catch (e) { console.error(e.message); process.exit(1); }

const out = path.resolve(opt(args, '--out', `dossier-${bundle}`));
const cell = v => String(v ?? 'no determinado').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ') || '—';
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.map(cell).join(' | ')} |`).join('\n');
const shown = v => v === 'hidden' ? 'oculto' : v;
const { bundle: b, fields, views, warnings } = site;
const md = `# Dossier de site building: ${b.label} (\`${b.id}\`)

${b.description}

URL: \`${b.url}\` · campos: \`${b.url}/fields\` · formulario: \`${b.url}/form-display\` · presentación: \`${b.url}/display\`

## Campos

${table(['Etiqueta', 'Nombre', 'Tipo', 'Obligatorio', 'Valores', 'Control', 'Formato', 'Ayuda'], fields.map(f => [f.label, f.name, f.type, f.required ? 'sí' : 'no', f.cardinality === -1 ? 'ilimitados' : f.cardinality, shown(f.widget), shown(f.formatter), f.help || '—']))}

## Vistas

${views.map(v => `### ${v.label} (\`${v.id}\`)${v.enabled ? '' : ' — desactivada'}\n\nURL: \`${v.url}\`\n\n${table(['Display', 'Tipo', 'Ruta'], v.displays.map(d => [d.title, d.plugin, d.path ?? '—']))}`).join('\n\n') || 'Ninguna vista filtra este tipo de contenido.'}

## Avisos

${warnings.map(w => `- ${w}`).join('\n') || '- ninguno'}
`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'dossier.json'), JSON.stringify({ kind: 'site-building', ...site }, null, 2));
fs.writeFileSync(path.join(out, 'dossier.md'), md);
console.log(`${fields.length} campos, ${views.length} vistas, ${warnings.length} avisos → ${out}`);
