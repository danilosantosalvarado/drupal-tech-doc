#!/usr/bin/env node
// drupal-tech-doc — índice del conjunto de manuales: una línea por manual (para lectores y para agentes).
// Uso: node index.mjs <docs/technical> [--out INDEX.md]
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const root = path.resolve(args.find(a => !a.startsWith('-')) || '.');
const out = args.includes('--out') ? path.resolve(args[args.indexOf('--out') + 1]) : path.join(root, 'INDEX.md');
const rows = [];
for (const d of fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory() && !/dossier|prueba/.test(e.name))) {
  const dir = path.join(root, d.name);
  const md = fs.readdirSync(dir).find(f => f.endsWith('.md') && !/^(INDEX|README)/i.test(f)); if (!md) continue;
  const t = fs.readFileSync(path.join(dir, md), 'utf8');
  const meta = k => (t.match(new RegExp(`^\\*\\*${k}:\\*\\*\\s*(.+)$`, 'm')) || [, ''])[1].replace(/`/g, '').trim();
  const title = (t.match(/^# (.+)$/m) || [, md])[1].replace(/^Documentaci[oó]n T[eé]cnica:\s*/i, '');
  const goal = ((t.match(/^### 1\.1 [^\n]*\n+(?:[-*] )?([^\n]+)/m) || [, ''])[1]).replace(/\*\*/g, '').slice(0, 140);
  const pdf = fs.readdirSync(dir).find(f => f.endsWith('.pdf'));
  rows.push([`[${title}](${d.name}/${md})`, goal, meta('Estado del documento') || '—', meta('Versión del documento') || '—', pdf ? `[PDF](${d.name}/${pdf})` : '—']);
}
fs.writeFileSync(out, `# Documentación técnica\n\nÍndice de manuales. Cada fila indica qué documenta, su estado y su versión.\n\n| Manual | Qué documenta | Estado | Versión | PDF |\n|--------|---------------|--------|---------|-----|\n${rows.map(r => `| ${r.join(' | ')} |`).join('\n')}\n`);
console.log(`${rows.length} manuales → ${out}`);
