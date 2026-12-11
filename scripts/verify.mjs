#!/usr/bin/env node
// drupal-tech-doc — verificador: contrasta el manual .md con el dossier (código real) y con la guía de redacción.
// Uso: node verify.mjs <manual.md> --dossier <carpeta del dossier> [--audience developer,mantenedor,administrador,auditor] [--out informe.md]
// Reglas: solo el CÓDIGO es evidencia (el propio manual no cuenta). Sale con código 1 si hay errores; las advertencias no fallan.
import fs from 'node:fs';
import path from 'node:path';
import { opt } from './lib/cli.mjs';
import { checkTutorial } from './lib/tutorial-checks.mjs';

const args = process.argv.slice(2);
const mdPath = path.resolve(args.find(a => !a.startsWith('-')) || '');
const dosDir = path.resolve(opt(args, '--dossier', '.'));
if (!fs.existsSync(mdPath) || !fs.existsSync(path.join(dosDir, 'dossier.json'))) { console.error('Uso: verify.mjs <manual.md> --dossier <carpeta con dossier.json>'); process.exit(2); }
const D = JSON.parse(fs.readFileSync(path.join(dosDir, 'dossier.json'), 'utf8'));
const md = fs.readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');
const mdDir = path.dirname(mdPath);
const audience = (opt(args, '--audience', 'developer,mantenedor,administrador,auditor')).split(',').map(s => s.trim().toLowerCase());

const E = [], W = [], I = [];   // errores, advertencias, información
const add = (arr, area, msg) => arr.push({ area, msg });

// ── Texto del manual sin bloques de código (para extraer afirmaciones) ───────
const fenceRe = /^```[\s\S]*?^```/gm;
const prose = md.replace(fenceRe, m => m.replace(/[^\n]/g, ' '));
const lines = md.split('\n');

// ── A. Imágenes y figuras ────────────────────────────────────────────────────
let curKey = '0'; const letter = {}; const figs = [];
let inFence = false;
lines.forEach((l, i) => {
  if (/^```/.test(l)) { inFence = !inFence; return; }
  if (inFence) return;
  let m;
  if ((m = l.match(/^## (\d+)\./))) curKey = m[1];
  else if ((m = l.match(/^### (\d+\.\d+)/))) curKey = m[1];
  for (const im of l.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g)) {
    const n = letter[curKey] = (letter[curKey] ?? -1) + 1;
    figs.push({ code: `F${curKey}${String.fromCharCode(97 + n % 26)}`, alt: im[1], src: im[2], title: im[3] || '', line: i + 1 });
  }
});
const cited = new Set([...prose.matchAll(/\[(F\d+(?:\.\d+)?[a-z])\]/g)].map(m => m[1]));
for (const f of figs) {
  if (!/^https?:/.test(f.src) && !fs.existsSync(path.resolve(mdDir, decodeURI(f.src)))) add(E, 'Imágenes', `línea ${f.line}: no existe \`${f.src}\``);
  if (!f.alt.trim()) add(E, 'Imágenes', `línea ${f.line}: la imagen ${f.code} no tiene texto alternativo`);
  else if (f.alt.trim().split(/\s+/).length < 3) add(W, 'Imágenes', `línea ${f.line}: el texto alternativo de ${f.code} es muy corto («${f.alt}»)`);
  if (!cited.has(f.code)) add(W, 'Imágenes', `la figura ${f.code} (\`${f.src}\`) no se cita en el texto como [${f.code}]`);
}
const codes = new Set(figs.map(f => f.code));
for (const c of cited) if (!codes.has(c)) add(E, 'Imágenes', `se cita [${c}] pero esa figura no existe (los códigos se asignan por orden en cada subsección)`);

if (D.kind === 'site-building') {
  const r = checkTutorial(md, D);
  for (const m of r.errors) add(E, 'Tutorial', m);
  for (const m of r.warnings) add(W, 'Tutorial', m);
} else {
// ── B. Afirmaciones técnicas contra el código ────────────────────────────────
const dossierText = JSON.stringify(D);
const srcText = (() => { // texto del código del módulo, para búsquedas de subcadenas
  const root = D.path; let acc = '';
  for (const f of D.files) { if (/\.(php|module|inc|install|yml|js|mjs|twig|css|json)$/.test(f.path) && !/^js\/build\//.test(f.path) && !/^tests\//.test(f.path)) { try { acc += '\n' + fs.readFileSync(path.join(root, f.path), 'utf8'); } catch {} } }
  return acc;
})();
const inSource = t => srcText.includes(t) || dossierText.includes(t);
const classByName = Object.fromEntries(D.classes.map(c => [c.name, c]));
const tokens = [...prose.matchAll(/`([^`\n]{2,120})`/g)].map(m => m[1].trim());
const seen = new Set(); let checked = 0;
const KNOWN_EXTERNAL = new Set(['JSON', 'HTML', 'CSS', 'PDF', 'XML', 'CKEditor', 'Drupal', 'PHP', 'Twig', 'Drush', 'Composer', 'Node', 'Markdown', 'Mermaid', 'true', 'false', 'NULL', 'null', 'TRUE', 'FALSE']);
for (const t0 of tokens) {
  const t = t0.replace(/\(\)$/, '').replace(/^drush\s+/, '');
  if (seen.has(t)) continue; seen.add(t);
  let m;
  if ((m = t.match(/^([A-Z]\w+)::(\w+)$/))) {                       // Clase::método o Clase::CONSTANTE
    checked++; const c = classByName[m[1]];
    if (!c) { if (!inSource(t)) add(W, 'Símbolos', `\`${t0}\`: la clase ${m[1]} no está en el módulo`); continue; }
    if (!c.methods.some(x => x.name === m[2]) && !c.constants.some(x => x.name === m[2])) add(E, 'Símbolos', `\`${t0}\`: ${m[1]} no tiene método ni constante \`${m[2]}\` (${c.file})`);
  } else if (/^[a-z]+:[a-z-]+(\s|$)/.test(t) && new Set(D.drushCommands.map(c => c.name.split(':')[0])).has(t.split(':')[0])) {  // comando Drush
    checked++; if (!D.drushCommands.some(c => c.name === t.split(/\s+/)[0])) add(W, 'Símbolos', `\`${t0}\`: no coincide con un comando Drush del módulo (${D.drushCommands.map(c => c.name).join(', ')})`);
  } else if (/^--[a-z-]+/.test(t)) {                                // opción de comando
    checked++; const o = t.replace(/^--/, '').split(/[=\s]/)[0]; const known = D.classes.some(c => c.options.includes(o)) || srcText.includes(`'${o}'`) || srcText.includes(`"${o}"`) || /^(force|apply|log|help|verbose|uri|yes|no)$/.test(o);
    if (!known) add(W, 'Símbolos', `\`${t0}\`: la opción --${o} no aparece en el código del módulo`);
  } else if (/[\w.-]+\/[\w./{}<>-]+/.test(t) && !/^https?:|^\/(admin|node|user|ckeditor|publicaciones|memorias|es|en)\b|^(application|text|image|audio|video)\/[\w.+-]+$|^(feature|bugfix|hotfix|release)\//.test(t) && !/\s/.test(t)) {   // ruta de archivo
    const lm = t.match(/:(\d+)(?:-(\d+))?$/); const base = lm ? t.slice(0, lm.index) : t;
    if (!/\.\w+$|\/$/.test(base) && !/^\.?\w/.test('') ) { /* lista de valores (a/b/c), no una ruta */ }
    else {
    checked++; const clean = base.replace(/^\/+/, '').replace(/[{<].*$/, '').replace(/\*$/, '');
    const hitFile = D.files.find(f => f.path === clean || f.path.endsWith('/' + clean) || clean.endsWith(f.path));
    if (hitFile && lm && Math.max(+lm[1], +(lm[2] || 0)) > hitFile.lines) add(W, 'Rutas', `\`${t0}\`: la línea ${Math.max(+lm[1], +(lm[2] || 0))} no existe (el archivo tiene ${hitFile.lines} líneas)`);
    const hit = D.files.some(f => f.path === clean || f.path.endsWith('/' + clean) || clean.endsWith(f.path) || f.path.startsWith(clean.replace(/\/$/, '') + '/')) || /^(web|project|config|public:|private:|vendor|docs|sites|app|\.)/.test(clean) || srcText.includes(clean);
    if (!hit) add(W, 'Rutas', `\`${t0}\`: no se encontró en el módulo ni en su código`);
    }
  } else if (/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(t)) {              // nombre de máquina (snake_case)
    checked++; if (!inSource(t)) add(I, 'Nombres', `\`${t0}\` no aparece en el código del módulo (¿es del core o de otro módulo?)`);
  } else if (/^[A-Z][A-Za-z0-9]{3,}$/.test(t) && !KNOWN_EXTERNAL.has(t)) {   // clase
    checked++; if (!classByName[t] && !inSource(t)) add(I, 'Nombres', `\`${t0}\` no es una clase del módulo`);
  } else if (/^(view|administer|use|access|edit|create|delete)\s[\w\s-]+$/.test(t)) {   // permiso
    checked++; if (!D.permissions.some(p => p.id === t) && !inSource(t)) add(W, 'Permisos', `\`${t0}\` no es un permiso definido por el módulo`);
  }
}
// límites numéricos: 15 MB, 512 MB, 60 s, 120 s…
const lim = { MB: new Set(), s: new Set() };
for (const l of D.limits) {
  const txt = `${l.symbol} ${l.value}`;
  for (const m of txt.matchAll(/(\d+)\s*\*\s*1024\s*\*\s*1024/g)) lim.MB.add(+m[1]);
  for (const m of txt.matchAll(/(\d+)\s*[MG]\b/g)) lim.MB.add(+m[1]);
  for (const m of txt.matchAll(/set_time_limit\((\d+)\)/g)) lim.s.add(+m[1]);
}
for (const c of D.classes) for (const a of c.attributes) for (const m of a.args.matchAll(/["']?time["']?\s*[=:]\s*(\d+)/g)) lim.s.add(+m[1]);
for (const m of srcText.matchAll(/(\d+)\s*\*\s*1024\s*\*\s*1024/g)) lim.MB.add(+m[1]);
for (const m of srcText.matchAll(/set_time_limit\((\d+)\)/g)) lim.s.add(+m[1]);
for (const m of srcText.matchAll(/['"](\d+)M['"]/g)) lim.MB.add(+m[1]);
const numClaims = [...prose.matchAll(/(?<![\w.])(\d+(?:[.,]\d+)?)\s*(MB|s|segundos)\b/g)].map(m => ({ n: +m[1].replace(',', '.'), unit: m[2] === 'MB' ? 'MB' : 's', raw: m[0] }));
const seenN = new Set();
for (const c of numClaims) {
  const k = c.raw; if (seenN.has(k)) continue; seenN.add(k);
  if (c.unit === 'MB' && !lim.MB.has(c.n) && !new RegExp('\\b' + c.n + '\\s*MB\\b|\\b' + c.n + '\\s*\\*\\s*1024').test(srcText)) add(W, 'Límites', `«${c.raw}»: ningún límite del código vale ${c.n} MB (${[...lim.MB].join(', ') || 'sin límites detectados'})`);
  if (c.unit === 's' && !lim.s.has(c.n) && !new RegExp('(?<![\\d.])' + c.n + '(?![\\d.])').test(srcText)) add(W, 'Límites', `«${c.raw}»: ningún tiempo del código vale ${c.n} s (${[...lim.s].join(', ') || 'sin tiempos detectados'})`);
}
add(I, 'Resumen', `${checked} símbolos del manual comprobados contra el código`);

// ── C. Comprobación inversa: lo que el código expone y el manual no menciona ──
const mentioned = t => md.includes(t);
const cover = (label, items, sev = W) => { const miss = [...new Set(items)].filter(x => x && !mentioned(x)); if (miss.length) add(sev, 'Cobertura', `${label} sin mencionar en el manual: ${miss.map(x => '`' + x + '`').join(', ')}`); };
cover('Rutas', D.routes.map(r => r.path));
cover('Permisos', D.surface.permissions);
cover('Servicios', D.surface.services);
cover('Comandos Drush', D.surface.drush);
cover('Plugins', D.surface.plugins);
cover('Colas', D.surface.queues);
cover('Tablas', D.surface.tables);
cover('Archivos de configuración', D.surface.config);
cover('Hooks implementados', D.hooks.filter(h => h.implements).map(h => h.implements.replace(/^hook_/, '') === h.function ? h.implements : h.implements));
cover('Clases', D.classes.map(c => c.name), audience.includes('developer') ? E : I);
cover('Bibliotecas', D.libraries.map(l => l.name), I);

// ── D. Estructura exigida según audiencia ────────────────────────────────────
const has = re => re.test(md);
const need = (cond, msg, sev = E) => { if (!cond) add(sev, 'Estructura', msg); };
need(has(/^# Documentaci[oó]n T[eé]cnica/m), 'falta el título «Documentación Técnica: …»');
for (const k of ['Proyecto', 'Drupal', 'Rama de implementación', 'Estado del documento', 'Versión del documento', 'Responsable técnico']) need(has(new RegExp(`^\\*\\*${k}:\\*\\*`, 'm')), `falta el metadato **${k}:** en la cabecera`, k === 'Rama de implementación' ? W : E);
const sec = (n, title) => need(has(new RegExp(`^## ${n}\\. `, 'm')), `falta la sección ${n}. ${title}`);
sec(1, 'Introducción'); sec(2, 'Arquitectura'); sec(3, 'Componentes'); sec(4, 'Configuración'); sec(5, 'Rutas y endpoints');
if (audience.some(a => ['administrador', 'mantenedor'].includes(a))) { sec(6, 'Guía para administradores'); sec(7, 'Guía de QA'); }
if (audience.includes('mantenedor') || audience.includes('auditor')) { sec(8, 'Operación y mantenimiento'); sec(9, 'Riesgos y deuda técnica'); }
need(has(/^### 1\.\d+ Restricciones/m), 'falta «Restricciones» (apartado de la sección 1)');
need(has(/^### 1\.\d+ Gu[ií]a de lectura/m), 'falta «Guía de lectura por rol» (qué secciones lee cada audiencia)', W);
need(has(/^### 2\.\d+ Decisiones de arquitectura/m), 'falta «Decisiones de arquitectura»', W);
need(has(/^### 2\.\d+ Conceptos transversales/m), 'falta «Conceptos transversales»', W);
if (audience.includes('developer') || audience.includes('mantenedor')) { need(has(/^### 2\.\d+ Estructura de carpetas/m), 'falta «Estructura de carpetas y archivos»'); need(has(/^### 3\.\d+ Archivos importantes/m), 'falta «Archivos importantes»'); }
if (audience.includes('auditor')) need(has(/^### 2\.\d+ Seguridad y auditor[ií]a/m), 'falta «Seguridad y auditoría» (permisos y roles, datos almacenados, registro, llamadas externas, dependencias)');
if (audience.includes('administrador')) need(has(/^### 6\.\d+ /m), 'la sección 6 no tiene tareas (### 6.n) para el administrador');
need(has(/^## 11\. Glosario/m) || has(/^## \d+\. Glosario/m), 'falta el Glosario', W);
need(has(/^\*\*Enfoque:\*\*/m), 'falta el metadato **Enfoque:** (audiencias elegidas en la Fase 0)', W);
if (audience.includes('developer')) {
  need(has(/^## 12\. Gu[ií]a del desarrollador/m), 'falta la sección 12. Guía del desarrollador (obligatoria para el enfoque Developer)');
  const s12 = (md.split(/^## 12\. /m)[1] || '').split(/^## \d+\. /m)[0];
  for (const [n, re] of [['12.1 Modelo mental', /^### 12\.1 /m], ['12.2 Flujos paso a paso', /^### 12\.2 /m], ['12.3 Anatomía de las clases', /^### 12\.3 /m], ['12.4 Modelo de datos', /^### 12\.4 /m], ['12.5 Puntos de extensión', /^### 12\.5 /m], ['12.6 Depuración y pruebas', /^### 12\.6 /m], ['12.7 Convenciones y trampas', /^### 12\.7 /m], ['12.8 Estado, caché y ciclo de vida', /^### 12\.8 /m], ['12.9 Impacto del cambio', /^### 12\.9 /m]]) need(re.test(s12), `la sección 12 no tiene «${n}»`);
  need(/sequenceDiagram/.test(s12), '12.2 debe incluir al menos un `sequenceDiagram` de un flujo real');
  // cada clase con comportamiento aparece en 12.3, y cada método público de servicios/formularios/controladores también
  for (const c of D.classes) {
    if (!c.methods.length && !c.constructor.length) continue;
    if (!new RegExp('#{3,4} .*\\b' + c.name + '\\b').test(s12)) { add(E, 'Guía del desarrollador', `la clase \`${c.name}\` no tiene su apartado (#### \`${c.name}\`) en 12.3`); continue; }
    const block = (s12.split(new RegExp('#{3,4} [^\\n]*\\b' + c.name + '\\b[^\\n]*\\n'))[1] || '').split(/\n#{3,4} /)[0];
    const miss = c.methods.filter(m => m.visibility === 'public' && !block.includes(m.name)).map(m => m.name);
    if (miss.length) add(W, 'Guía del desarrollador', `\`${c.name}\`: métodos públicos sin explicar en 12.3: ${miss.map(x => '`' + x + '`').join(', ')}`);
  }
  for (const k of [...new Set(D.stateKeys.map(x => x.key))]) if (!s12.includes(k)) add(W, 'Guía del desarrollador', `la clave de State \`${k}\` no aparece en la sección 12 (12.8)`);
  if (!D.hasUninstallHook && D.stateKeys.length && !/hook_uninstall|desinstal/i.test(s12)) add(W, 'Guía del desarrollador', 'el módulo usa State pero no tiene hook_uninstall: 12.8 debe decir qué queda sin limpiar');
  for (const e of D.eventSubscribers) if (!s12.includes(e.class)) add(W, 'Guía del desarrollador', `el suscriptor de eventos \`${e.class}\` no aparece en la sección 12`);
  for (const b of D.jsBehaviors) if (!s12.includes(b.name)) add(W, 'Guía del desarrollador', `el behavior JS \`${b.name}\` no aparece en la sección 12`);
  // Código clave comentado: cada extracto con cabecera «// ruta:inicio-fin» debe coincidir línea a línea con el código real
  const norm = x => x.replace(/\s+/g, ' ').trim();
  const snippets = [...md.matchAll(/```(\w*)\n(?:\/\/|#|\/\*|\{#)\s*([\w./-]+\.\w+):(\d+)(?:-(\d+))?[^\n]*\n([\s\S]*?)```/g)];
  const snipFiles = new Set();
  for (const m of snippets) {
    const [, , file, a, b, body] = m; snipFiles.add(file); const abs = path.join(D.path, file);
    if (!fs.existsSync(abs)) { add(E, 'Código clave', `el extracto cita \`${file}\`, que no existe en el módulo`); continue; }
    const src = fs.readFileSync(abs, 'utf8').split('\n'); const from = +a, to = +(b || a) + 0;
    const pool = new Set(src.slice(from - 1, to).map(norm).filter(Boolean));
    const bad = body.split('\n').map(norm).filter(l => l && !/^(\/\/|#|\/\*|\*)?\s*(…|\.\.\.)/.test(l) && !pool.has(l));
    if (bad.length) add(E, 'Código clave', `el extracto de \`${file}:${a}${b ? '-' + b : ''}\` no coincide con el código real (línea: «${bad[0].slice(0, 70)}»${bad.length > 1 ? ` y ${bad.length - 1} más` : ''}); ¿cambió el archivo o se escribió de memoria?`);
  }
  for (const c of D.classes) {
    const big = c.methods.filter(m => m.visibility === 'public' && m.bodyLines >= 15);
    if (!big.length || [...snipFiles].some(f => f === c.file)) continue;
    const huge = big.some(m => m.bodyLines >= 30);
    add(huge ? E : W, 'Código clave', `\`${c.name}\` tiene ${big.length} método(s) público(s) largo(s) (${big.map(m => m.name + ' ' + m.bodyLines + ' líneas').join(', ')}) y ningún extracto de código comentado en la sección 12`);
  }
  const words = s12.split(/\s+/).length; if (words < 600) add(W, 'Guía del desarrollador', `la sección 12 es corta (${words} palabras): un developer necesita más contexto`);
}
// numeración sin saltos
const nums = [...md.matchAll(/^## (\d+)\./gm)].map(m => +m[1]); nums.forEach((n, i) => { if (i && n !== nums[i - 1] + 1) add(E, 'Estructura', `salto de numeración: ${nums[i - 1]} → ${n}`); });

// ── E. Pendientes reales del código que el manual debe reconocer ─────────────
if (D.git) {
  if (D.git.uncommitted.length) need(/sin commit|sin versionar|no está (exportad|commite)/i.test(md), `el código tiene cambios sin commit (${D.git.uncommitted.slice(0, 3).join(', ')}) y el manual no lo reconoce (Riesgos)`, W);
  if (D.git.testsOnDisk && !D.git.testsTracked) need(/tests?\/?` ?.*no se versionan|pruebas.*no se versionan/i.test(md), 'hay pruebas en `tests/` sin versionar y el manual no lo dice', W);
  if (D.docLag?.commitsSince > 0) add(W, 'Actualización', `el código tiene ${D.docLag.commitsSince} commits desde el último commit del manual (${D.docLag.docDate}); revisar: ${D.docLag.changedSince.slice(0, 6).join(', ')}`);
}
if (D.drupal?.queues) for (const [q, n] of Object.entries(D.drupal.queues)) if (n > 0) add(I, 'Estado', `la cola ${q} tiene ${n} elementos pendientes en este entorno`);

}

// ── F. Redacción ─────────────────────────────────────────────────────────────
const BAD = [[/\bal momento de redactar\b/i, 'frase que caduca sola'], [/\bactualmente\b/i, 'frase atada al tiempo («actualmente»)'], [/\bpróximamente\b/i, 'anuncia algo futuro'], [/\bsimplemente\b|\bfácilmente\b|\bobviamente\b|\bsin fisuras\b/i, 'palabra de relleno'], [/\brobust[oa]\b/i, 'palabra vacía («robusto»)'], [/\bclic aquí\b|\bhaga clic aquí\b/i, 'enlace no descriptivo'], [/\bTODO\b|\bFIXME\b/, 'pendiente sin resolver'], [/\[(placeholder|completar)[^\]]*\]/i, 'placeholder sin rellenar'], [/<(Nombre|Componente|fecha|N)[^>\n]*>/, 'plantilla sin rellenar']];
lines.forEach((l, i) => { if (/^```/.test(l)) return; for (const [re, why] of BAD) if (re.test(l) && !/^\s*\|\s*`/.test(l)) add(W, 'Redacción', `línea ${i + 1}: ${why}: «${(l.match(re) || [''])[0]}»`); });
const verify = [...md.matchAll(/\[VERIFY:?\s*([^\]]*)\]/g)].map(m => m[1].trim());
for (const v of verify) add(W, 'Sin verificar', `[VERIFY] ${v || '(sin detalle)'}`);
const imgs = figs.length; if (imgs === 0) add(W, 'Imágenes', 'el manual no tiene capturas');

// ── Informe ──────────────────────────────────────────────────────────────────
const group = arr => Object.entries(arr.reduce((a, x) => ((a[x.area] ||= []).push(x.msg), a), {}));
const sect = (t, arr) => arr.length ? `## ${t} (${arr.length})\n\n` + group(arr).map(([a, ms]) => `**${a}**\n\n${ms.slice(0, 40).map(m => `- ${m}`).join('\n')}${ms.length > 40 ? `\n- … y ${ms.length - 40} más` : ''}\n`).join('\n') : '';
const rep = `# Informe de verificación — ${path.basename(mdPath)}\n\nDossier: \`${D.module ?? D.bundle.id}\`${D.generated ? ` (${D.generated})` : ''} · audiencia: ${audience.join(', ')}\n\n**${E.length} errores · ${W.length} advertencias · ${I.length} avisos**\n\n${sect('Errores', E)}\n${sect('Advertencias', W)}\n${sect('Avisos', I)}`;
fs.writeFileSync(opt(args, '--out', path.join(dosDir, 'verify-report.md')), rep);
console.log(rep.length > 9000 ? rep.slice(0, 9000) + '\n… (informe completo en verify-report.md)' : rep);
process.exit(E.length ? 1 : 0);
