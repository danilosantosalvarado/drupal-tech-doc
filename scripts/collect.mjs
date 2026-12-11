#!/usr/bin/env node
// drupal-tech-doc — recolector: construye el «dossier» de un módulo Drupal a partir del código REAL.
// Uso: node collect.mjs <ruta/al/modulo> [--out <carpeta>] [--doc <manual.md>] [--drush "<comando de Drush del entorno>"] [--uri http://sitio.local]
// Salida: <out>/dossier.json (para verify.mjs) y <out>/dossier.md (resumen legible). Solo lectura: no modifica el módulo ni la base de datos.
import fs from 'node:fs';
import path from 'node:path';
import { opt } from './lib/cli.mjs';
import { execFileSync } from 'node:child_process';
import { dep } from './lib/runtime.mjs';
const YAML = dep('yaml');

const args = process.argv.slice(2);
const dir = path.resolve(args.find(a => !a.startsWith('-')) || '.');
if (!fs.existsSync(dir)) { console.error('No existe:', dir); process.exit(1); }
const mod = path.basename(dir);
const out = path.resolve(opt(args, '--out', `dossier-${mod}`));
fs.mkdirSync(out, { recursive: true });

const SKIP = /(^|\/)(node_modules|vendor|\.git)(\/|$)/;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name); const rel = path.relative(dir, p);
  if (SKIP.test(rel)) return [];
  return e.isDirectory() ? walk(p) : [p];
});
const files = walk(dir);
const rel = p => path.relative(dir, p);
const read = p => fs.readFileSync(p, 'utf8');
const lines = p => { try { return read(p).split('\n').length; } catch { return 0; } };
const yml = p => { try { return YAML.parse(read(p)) || {}; } catch (e) { return { _error: e.message }; } };
const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;
const git = (...a) => { try { return execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };

const D = { module: mod, path: dir, generated: new Date().toISOString().slice(0, 10), categories: {} };

// ── Archivos y árbol ─────────────────────────────────────────────────────────
const cat = f => {
  const r = rel(f);
  if (/^tests\//.test(r)) return 'tests';
  if (/^src\/Plugin\//.test(r)) return 'plugins';
  if (/^src\/Controller\//.test(r)) return 'controllers';
  if (/^src\/Form\//.test(r)) return 'forms';
  if (/^src\/Service\//.test(r) || /^src\/[A-Za-z]+\.php$/.test(r)) return 'services';
  if (/^src\/(Drush|Commands)\//.test(r)) return 'drush';
  if (/^src\/(EventSubscriber|Event)\//.test(r)) return 'events';
  if (/^src\/Entity\//.test(r)) return 'entities';
  if (/^src\/Access\//.test(r)) return 'access';
  if (/^src\//.test(r)) return 'src-otros';
  if (/^templates\//.test(r)) return 'twig';
  if (/\.js$/.test(r)) return 'js';
  if (/\.css$/.test(r)) return 'css';
  if (/^config\//.test(r)) return 'config';
  if (/\.(module|install|theme|inc)$/.test(r)) return 'hooks';
  if (/\.yml$/.test(r)) return 'yaml-modulo';
  return 'otros';
};
D.files = files.filter(f => !/\.(png|jpg|gif|mp3|svg|wasm|map)$/.test(f)).map(f => ({ path: rel(f), lines: lines(f), category: cat(f) })).sort((a, b) => a.path.localeCompare(b.path));
for (const f of D.files) (D.categories[f.category] ||= []).push(f.path);

// ── YAML de Drupal ───────────────────────────────────────────────────────────
const find = re => files.filter(f => re.test(path.basename(f)));
const infoF = find(/\.info\.yml$/)[0];
D.info = infoF ? yml(infoF) : {};
D.dependencies = (D.info.dependencies || []).map(String);

D.services = find(/\.services\.yml$/).flatMap(f => Object.entries(yml(f).services || {}).map(([id, s]) => ({ id, class: s.class || s.parent || '', arguments: s.arguments || [], tags: (s.tags || []).map(t => t.name || t) })));
D.routes = find(/\.routing\.yml$/).flatMap(f => Object.entries(yml(f)).filter(([k]) => !k.startsWith('_')).map(([name, r]) => ({
  name, path: r.path, methods: r.methods || [], handler: r.defaults?._controller || r.defaults?._form || r.defaults?._entity_form || '', title: r.defaults?._title || '',
  requirements: r.requirements || {}, permission: r.requirements?._permission || '', csrf: !!r.requirements?._csrf_token,
})));
D.permissions = find(/\.permissions\.yml$/).flatMap(f => Object.entries(yml(f)).filter(([k]) => k !== 'permission_callbacks').map(([id, p]) => ({ id, title: p.title, description: p.description || '', restricted: !!p['restrict access'] })));
D.menu = find(/\.links\.(menu|task|action)\.yml$/).flatMap(f => Object.entries(yml(f)).map(([id, l]) => ({ id, title: l.title, route: l.route_name, parent: l.parent || '' })));
D.libraries = find(/\.libraries\.yml$/).flatMap(f => Object.entries(yml(f)).map(([name, l]) => ({ name, version: l.version || '', js: Object.keys(l.js || {}), css: Object.values(l.css || {}).flatMap(o => Object.keys(o)), dependencies: l.dependencies || [] })));
D.configInstall = files.filter(f => /^config\/install\//.test(rel(f))).map(f => ({ name: path.basename(f, '.yml'), values: yml(f) }));
D.configSchema = files.filter(f => /^config\/schema\//.test(rel(f))).flatMap(f => Object.keys(yml(f)));
D.ckeditor5 = find(/\.ckeditor5\.yml$/).flatMap(f => Object.entries(yml(f)).map(([id, p]) => ({ id, label: p.drupal?.label, toolbar: Object.keys(p.drupal?.toolbar_items || {}), conditions: p.drupal?.conditions || {} })));

// ── PHP: clases, atributos, métodos y constantes ─────────────────────────────
D.classes = files.filter(f => f.endsWith('.php') && !/^tests\//.test(rel(f))).map(f => {
  const t = read(f); const ns = (t.match(/^namespace\s+([^;]+);/m) || [, ''])[1];
  const m = t.match(/^(?:abstract\s+|final\s+)*(class|interface|trait|enum)\s+(\w+)(?:\s+extends\s+([\w\\]+))?(?:\s+implements\s+([\w\\,\s]+))?/m);
  if (!m) return null;
  const attrs = [...t.matchAll(/#\[([A-Za-z\\]+)\(([\s\S]*?)\)\]\s*\n(?=[a-z\s]*(?:class|interface))/g)].map(a => ({ name: a[1], args: a[2].replace(/\s+/g, ' ').slice(0, 200) }));
  const annots = [...t.matchAll(/@(QueueWorker|FieldFormatter|FieldWidget|Block|Filter|CKEditor5Plugin|ConfigEntityType|ContentEntityType)\(([\s\S]*?)\n\s*\*\s*\)/g)].map(a => ({ name: a[1], args: a[2].replace(/\s*\*\s*/g, ' ').replace(/\s+/g, ' ').slice(0, 200) }));
  const consts = [...t.matchAll(/^\s*(?:public|protected|private)?\s*(?:final\s+)?const\s+(\w+)\s*=\s*([^;]+);/gm)].map(c => ({ name: c[1], value: c[2].trim().slice(0, 120), line: lineOf(t, c.index) }));
  const docBefore = idx => { const head = t.slice(0, idx); const st = head.lastIndexOf('/**'); if (st < 0) return ''; const en = head.indexOf('*/', st); if (en < 0 || head.slice(en + 2).replace(/#\[[^\n]*\]/g, '').trim() !== '') return ''; return head.slice(st + 3, en).split('\n').map(l => l.replace(/^\s*\*\s?/, '').trim()).filter(l => l && !l.startsWith('@')).join(' ').split(/(?<=\.)\s/)[0].slice(0, 220); };
  const methods = [...t.matchAll(/^[ \t]*(public|protected|private)\s+(static\s+)?(?:final\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*([?\w\\|]+))?/gm)].map(x => ({ name: x[3], visibility: x[1], static: !!x[2], line: lineOf(t, x.index), _i: x.index + x[0].length, params: x[4].replace(/\s+/g, ' ').trim().slice(0, 200), returns: x[5] || '', doc: docBefore(x.index) })).filter(x => x.name !== '__construct');
  for (const m of methods) {   // línea final y tamaño del cuerpo (emparejando llaves; ignora llaves dentro de cadenas)
    const o = t.indexOf('{', m._i), sc = t.indexOf(';', m._i);
    if (o < 0 || (sc >= 0 && sc < o)) { m.end = m.line; m.bodyLines = 0; delete m._i; continue; }
    let d = 0, k = o; for (; k < t.length; k++) { const ch = t[k]; if (ch === '{') d++; else if (ch === '}' && --d === 0) break; }
    m.end = lineOf(t, k); m.bodyLines = m.end - lineOf(t, o) - 1; delete m._i;
  }
  const classDoc = docBefore(t.search(/^(?:abstract\s+|final\s+)*(class|interface|trait|enum)\s/m));
  const props = Object.fromEntries([...t.matchAll(/(?:protected|private|public)\s+(?:readonly\s+)?\??([\w\\]+)\s+\$(\w+)/g)].map(p => [p[2], p[1].split('\\').pop()]));
  const collaborators = [...new Set([...t.matchAll(/\$this->(\w+)->(\w+)\(/g)].filter(c => props[c[1]]).map(c => `${props[c[1]]}::${c[2]}`))].slice(0, 25);
  const commands = [...t.matchAll(/#\[CLI\\Command\(\s*name:\s*'([^']+)'|@command\s+([\w:-]+)/g)].map(c => c[1] || c[2]);
  const options = [...t.matchAll(/#\[CLI\\Option\(\s*name:\s*'([^']+)'/g)].map(c => c[1]);
  const ctorDeps = (t.match(/__construct\(([\s\S]*?)\)\s*[{:]/) || [, ''])[1].match(/(?:protected|private|public)?\s*(?:readonly\s+)?[\w\\]+\s+\$\w+/g)?.map(s => s.trim().replace(/\s+/g, ' ')) || [];
  return { file: rel(f), lines: t.split('\n').length, namespace: ns, kind: m[1], name: m[2], extends: m[3] || '', implements: (m[4] || '').split(',').map(s => s.trim()).filter(Boolean), attributes: attrs.concat(annots), constants: consts, doc: classDoc, methods, collaborators, commands, options, constructor: ctorDeps };
}).filter(Boolean);
const allText = files.filter(f => /\.(php|module|install|inc|yml|twig|js)$/.test(f) && !/^tests\//.test(rel(f))).map(f => [rel(f), read(f)]);
for (const c of D.classes) c.usedBy = allText.filter(([p, tx]) => p !== c.file && (tx.includes(c.namespace + '\\' + c.name) || new RegExp('\\b' + c.name + '::').test(tx))).map(([p]) => p).slice(0, 12);
D.drushCommands = D.classes.flatMap(c => c.commands.map(name => ({ name, class: c.name, file: c.file })));
D.plugins = D.classes.flatMap(c => c.attributes.filter(a => /Formatter|QueueWorker|Filter|Widget|Block|CKEditor5Plugin/.test(a.name)).map(a => ({ type: a.name, class: c.name, id: (a.args.match(/id\s*[:=]\s*["']([\w-]+)["']/) || [, ''])[1], args: a.args })));

// ── Hooks y funciones procedurales ───────────────────────────────────────────
D.hooks = files.filter(f => /\.(module|install|theme|inc)$/.test(f)).flatMap(f => {
  const t = read(f);
  return [...t.matchAll(/^function\s+(\w+)\s*\(/gm)].map(m => {
    const doc = t.slice(Math.max(0, m.index - 300), m.index); const impl = (doc.match(/Implements\s+(hook_\w+)/) || [, ''])[1];
    return { function: m[1], implements: impl, helper: m[1].startsWith('_'), file: rel(f), line: lineOf(t, m.index) };
  });
});

// ── Twig, JS ─────────────────────────────────────────────────────────────────
D.twig = files.filter(f => f.endsWith('.twig')).map(f => { const t = read(f); return { file: rel(f), variables: [...new Set([...t.matchAll(/\{\{\s*(\w+)/g), ...t.matchAll(/\{%\s*if\s+(\w+)/g)].map(m => m[1]))] }; });
D.js = files.filter(f => /\.(js|mjs)$/.test(f) && !/^js\/build\//.test(rel(f)) && !/^tests\//.test(rel(f))).map(f => { const t = read(f); return { file: rel(f), lines: t.split('\n').length, exports: [...t.matchAll(/export\s+(?:async\s+)?(?:function|const|class|default class)\s+(\w+)/g)].map(m => m[1]), imports: [...t.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m => m[1]) }; });
D.buildArtifacts = files.filter(f => /^js\/build\//.test(rel(f))).map(rel);

// ── Límites y umbrales (constantes numéricas y llamadas a ini_set/set_time_limit) ─
D.limits = D.classes.flatMap(c => c.constants.filter(k => /(^|_)(MAX|LIMIT|BYTES|TIMEOUT|SECONDS|TIME|SIZE|MEMORY|RATIO)(_|$)/i.test(k.name) || /\d+\s*\*\s*1024/.test(k.value)).map(k => ({ symbol: `${c.name}::${k.name}`, value: k.value, file: c.file, line: k.line })));
for (const f of files.filter(f => /\.(php|module|inc|install)$/.test(f) && !/^tests\//.test(rel(f)))) {
  const t = read(f);
  for (const m of t.matchAll(/(set_time_limit|ini_set)\(([^;]+)\)/g)) if (!/memory_limit/.test(m[2])) D.limits.push({ symbol: `${m[1]}(${m[2].trim().slice(0, 60)})`, value: '', file: rel(f), line: lineOf(t, m.index) });
  for (const m of t.matchAll(/memory_limit['"]?\s*,?\s*['"](\d+[MG])['"]/g)) D.limits.push({ symbol: 'memory_limit', value: m[1], file: rel(f), line: lineOf(t, m.index) });
}

// ── Seguridad y datos (para auditoría) ───────────────────────────────────────
const phpAll = files.filter(f => /\.(php|module|inc|install)$/.test(f) && !/^tests\//.test(rel(f))).map(f => ({ f: rel(f), t: read(f) }));
const grepAll = (re, label) => phpAll.flatMap(({ f, t }) => [...t.matchAll(re)].map(m => ({ kind: label, file: f, line: lineOf(t, m.index), match: m[0].slice(0, 90) })));
D.securitySignals = [
  ...grepAll(/->access\(['"]\w+['"]\)/g, 'comprobación de acceso a entidad'),
  ...grepAll(/Xss::filter|Html::escape|Markup::create|check_markup|FilteredMarkup/g, 'saneado/escapado'),
  ...grepAll(/JSON_HEX_\w+/g, 'JSON escapado'),
  ...grepAll(/\\Drupal::database\(\)|->query\(|->insert\(|->merge\(|->delete\(/g, 'acceso a base de datos'),
  ...grepAll(/\\Drupal::logger|LoggerChannel|->logger\(\)/g, 'registro (logger)'),
  ...grepAll(/file_get_contents\(\s*['"]?https?:|curl_|\\Drupal::httpClient|->get\(\s*['"]https?:/g, 'llamada externa'),
  ...grepAll(/\\Drupal::state\(\)|->state\(\)/g, 'estado (State API)'),
  ...grepAll(/getCacheTags|Cache::mergeTags|#cache|getCacheContexts|max-age/g, 'caché'),
  ...grepAll(/\\Drupal::messenger|->messenger\(\)|addWarning|addError/g, 'mensajes al usuario'),
];
D.schemaTables = (() => { const f = files.find(f => /\.install$/.test(f)); if (!f) return []; const t = read(f); return [...t.matchAll(/\$schema\['(\w+)'\]\s*=\s*\[[\s\S]*?'fields'\s*=>\s*\[([\s\S]*?)\n\s{4}\],/g)].map(m => ({ table: m[1], columns: [...m[2].matchAll(/^\s{6}'(\w+)'\s*=>\s*\[/gm)].map(x => x[1]) })); })();

// ── Git: historia, pendientes y estado de tests ──────────────────────────────
const rev = git('rev-parse', '--show-toplevel');
D.git = rev ? {
  branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
  firstCommit: git('log', '--diff-filter=A', '--format=%h %ad %s', '--date=short', '--', '.').split('\n').pop(),
  lastCommit: git('log', '-1', '--format=%h %ad %s', '--date=short', '--', '.'),
  commits: Number(git('rev-list', '--count', 'HEAD', '--', '.')) || 0,
  recent: git('log', '-8', '--format=%h %ad %s', '--date=short', '--', '.').split('\n').filter(Boolean),
  uncommitted: git('status', '--porcelain', '--', '.').split('\n').filter(Boolean),
  testsTracked: git('ls-files', '--', 'tests').split('\n').filter(Boolean).length,
  testsOnDisk: (D.categories.tests || []).length,
} : null;
const docPath = opt(args, '--doc');
if (docPath && rev) {
  const d = path.resolve(docPath); const dg = args => { try { return execFileSync('git', ['-C', path.dirname(d), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  const last = dg(['log', '-1', '--format=%H %ad', '--date=short', '--', d]);
  if (last) { const [h, date] = last.split(' '); D.docLag = { docCommit: h.slice(0, 9), docDate: date, commitsSince: Number(git('rev-list', '--count', `${h}..HEAD`, '--', '.')) || 0, changedSince: git('diff', '--name-only', `${h}..HEAD`, '--', '.').split('\n').filter(Boolean) }; }
  else D.docLag = { docCommit: null, note: 'el manual aún no está en git' };
}

// ── Drupal en ejecución (opcional, solo lectura) ─────────────────────────────
const drush = opt(args, '--drush');
if (drush) {
  const ids = { formatters: D.plugins.filter(p => /Formatter/.test(p.type)).map(p => p.id), filters: D.plugins.filter(p => /Filter/.test(p.type)).map(p => p.id), queues: D.plugins.filter(p => /QueueWorker/.test(p.type)).map(p => p.id), ckeditor: D.ckeditor5.map(c => c.id), permissions: D.permissions.map(p => p.id), tables: D.schemaTables.map(t => t.table) };
  const php = `$m=${JSON.stringify(mod)}; $ids=json_decode(${JSON.stringify(JSON.stringify(ids))},true); $o=['drupal'=>\\Drupal::VERSION,'php'=>PHP_VERSION,'enabled'=>\\Drupal::moduleHandler()->moduleExists($m)];
$o['languages']=array_keys(\\Drupal::languageManager()->getLanguages());
$roles=\\Drupal\\user\\Entity\\Role::loadMultiple(); $o['permissionsByRole']=[]; foreach($ids['permissions'] as $p){ $o['permissionsByRole'][$p]=[]; foreach($roles as $r){ if(!$r->isAdmin() && $r->hasPermission($p)) $o['permissionsByRole'][$p][]=$r->id(); } }
$o['adminRoles']=[]; foreach($roles as $r){ if($r->isAdmin()) $o['adminRoles'][]=$r->id(); }
$o['displays']=[]; foreach(\\Drupal::entityTypeManager()->getStorage('entity_view_display')->loadMultiple() as $d){ foreach($d->getComponents() as $f=>$c){ if(in_array($c['type']??'',$ids['formatters'])) $o['displays'][]=['display'=>$d->id(),'field'=>$f,'formatter'=>$c['type'],'settings'=>$c['settings']??[]]; } }
$o['textFormats']=[]; foreach(\\Drupal::entityTypeManager()->getStorage('filter_format')->loadMultiple() as $f){ foreach($ids['filters'] as $fid){ $fl=$f->filters(); if($fl->has($fid) && $fl->get($fid)->status) $o['textFormats'][]=$f->id(); } }
$o['editors']=[]; foreach(\\Drupal::entityTypeManager()->getStorage('editor')->loadMultiple() as $e){ $s=$e->getSettings(); $tb=$s['toolbar']['items']??[]; foreach($ids['ckeditor'] as $c){ if(isset($s['plugins'][$c])) $o['editors'][]=['format'=>$e->id(),'plugin'=>$c,'settings'=>$s['plugins'][$c]]; } }
$o['config']=[]; foreach(\\Drupal::configFactory()->listAll($m) as $n){ $o['config'][$n]=\\Drupal::config($n)->getRawData(); }
$o['queues']=[]; foreach($ids['queues'] as $q){ $o['queues'][$q]=\\Drupal::queue($q)->numberOfItems(); }
$o['tableRows']=[]; foreach($ids['tables'] as $t){ try{ $o['tableRows'][$t]=(int)\\Drupal::database()->select($t)->countQuery()->execute()->fetchField(); }catch(\\Throwable $e){ $o['tableRows'][$t]=null; } }
$o['cronLast']=\\Drupal::state()->get('system.cron_last');
echo json_encode($o);`;
  const parts = drush.split(/\s+/).filter(Boolean); const uri = opt(args, '--uri');
  try {
    const raw = execFileSync(parts[0], [...parts.slice(1), 'php:eval', `eval(base64_decode('${Buffer.from(php).toString('base64')}'));`, ...(uri ? [`--uri=${uri}`] : [])], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 120000 });
    D.drupal = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  } catch (e) { D.drupal = { error: String((e.stderr || e.stdout || e.message)).split('\n').filter(Boolean).slice(0, 3).join(' | ').slice(0, 300) }; }
}


// ── Capas adicionales para el developer: eventos, State, caché, actualizaciones, JS, acceso, Composer ──
const phpFiles = files.filter(f => /\.(php|module|install|inc|theme)$/.test(f) && !/^tests\//.test(rel(f)));
const loc = (f, t, idx) => `${rel(f)}:${lineOf(t, idx)}`;
D.eventSubscribers = D.classes.filter(c => c.implements.some(i => /EventSubscriberInterface/.test(i))).map(c => {
  const t = read(files.find(f => rel(f) === c.file)); const body = (t.match(/getSubscribedEvents\(\)[\s\S]*?\{([\s\S]*?)\n\s{2}\}/) || [, ''])[1];
  return { class: c.name, file: c.file, events: [...body.matchAll(/([\w\\]+::[A-Z_]+|'[\w.]+')\s*=>\s*(?:\[\s*)?'(\w+)'/g)].map(m => ({ event: m[1].replace(/'/g, ''), method: m[2] })) };
});
D.stateKeys = phpFiles.flatMap(f => { const t = read(f); return [...t.matchAll(/(?:state|State|\$this->state|\\Drupal::state\(\))(?:\(\))?->(get|set|delete|getMultiple)\(\s*['"]([\w.<>$-]+)['"]/g)].map(m => ({ op: m[1], key: m[2], at: loc(f, t, m.index) })); });
D.config_calls = phpFiles.flatMap(f => { const t = read(f); return [...t.matchAll(/(?:config|configFactory|\\Drupal::config)\(?\)?(?:->(?:get|getEditable))\(\s*['"]([\w.]+)['"]/g)].map(m => ({ name: m[1], at: loc(f, t, m.index) })); });
D.cacheMetadata = { tags: [], contexts: [], maxAge: [] };
for (const f of phpFiles) { const t = read(f);
  for (const m of t.matchAll(/'#cache'\s*=>\s*\[([\s\S]*?)\]\s*[,;)]/g)) { const b = m[1]; const at = loc(f, t, m.index);
    for (const x of b.matchAll(/'tags'\s*=>\s*\[([^\]]*)\]/g)) D.cacheMetadata.tags.push({ value: x[1].replace(/\s+/g, ' ').trim(), at });
    for (const x of b.matchAll(/'contexts'\s*=>\s*\[([^\]]*)\]/g)) D.cacheMetadata.contexts.push({ value: x[1].replace(/\s+/g, ' ').trim(), at });
    for (const x of b.matchAll(/'max-age'\s*=>\s*([^,\n]+)/g)) D.cacheMetadata.maxAge.push({ value: x[1].trim(), at }); }
  for (const m of t.matchAll(/function\s+cacheTag\([^)]*\)[^{]*\{([\s\S]*?)\}/g)) D.cacheMetadata.tags.push({ value: 'cacheTag(): ' + m[1].replace(/\s+/g, ' ').trim().slice(0, 80), at: loc(f, t, m.index) }); }
D.updateHooks = files.filter(f => /\.install$/.test(f)).flatMap(f => { const t = read(f); return [...t.matchAll(/function\s+(\w+_update_(\d+))\s*\(/g)].map(m => ({ function: m[1], number: +m[2], at: loc(f, t, m.index), doc: (t.slice(0, m.index).match(/\/\*\*([\s\S]*?)\*\/\s*$/) || [, ''])[1].replace(/\s*\*\s*/g, ' ').trim().slice(0, 120) })); });
D.hasUninstallHook = files.some(f => /\.install$/.test(f) && /function\s+\w+_uninstall\s*\(/.test(read(f)));
D.jsBehaviors = files.filter(f => /\.(js|mjs)$/.test(f) && !/^tests\//.test(rel(f)) && !/\/(vendor|libraries)\//.test(rel(f))).flatMap(f => { const t = read(f); return [...t.matchAll(/Drupal\.behaviors\.(\w+)\s*=/g)].map(m => ({ name: m[1], at: loc(f, t, m.index), once: /once\(/.test(t), settings: [...new Set([...t.matchAll(/drupalSettings\.(\w+)/g)].map(x => x[1]))] })); });
D.routeAccess = D.routes.map(r => ({ name: r.name, permission: r.permission || '', csrf: r.csrf || false, custom: r.requirements?._custom_access || r.requirements?._entity_access || r.requirements?._access || '' })).filter(r => r.custom);
D.serviceTags = D.services.flatMap(s => s.tags.map(t => ({ service: s.id, tag: t })));
const comp = files.find(f => path.basename(f) === 'composer.json'); D.composer = comp ? (() => { try { const j = JSON.parse(read(comp)); return { name: j.name, require: j.require || {}, license: j.license || '' }; } catch { return null; } })() : null;
// Diagramas listos para pegar (Mermaid): clases y dependencias entre servicios
const idOf = n => n.replace(/\W/g, '_');
D.diagrams = {
  classes: 'classDiagram\n' + D.classes.map(c => `  class ${idOf(c.name)} {\n${c.methods.filter(m => m.visibility === 'public').slice(0, 6).map(m => `    +${m.name}()`).join('\n')}\n  }`).join('\n') + '\n' + D.classes.flatMap(c => [c.extends && D.classes.some(k => k.name === c.extends.split('\\').pop()) ? `  ${idOf(c.extends.split('\\').pop())} <|-- ${idOf(c.name)}` : '', ...c.implements.filter(i => D.classes.some(k => k.name === i.split('\\').pop())).map(i => `  ${idOf(i.split('\\').pop())} <|.. ${idOf(c.name)}`)]).filter(Boolean).join('\n'),
  dependencies: 'flowchart TD\n' + D.classes.flatMap(c => [...new Set(c.collaborators.map(x => x.split('::')[0]))].filter(x => D.classes.some(k => k.name === x) && x !== c.name).map(x => `  ${idOf(c.name)}[${c.name}]:::mod --> ${idOf(x)}[${x}]:::mod`)).join('\n'),
};
fs.writeFileSync(path.join(out, 'classes.mmd'), D.diagrams.classes + '\n'); fs.writeFileSync(path.join(out, 'dependencias.mmd'), D.diagrams.dependencies + '\n');

// ── Superficie para la comprobación inversa y lista de símbolos conocidos ────
D.surface = {
  routes: D.routes.map(r => r.name), paths: D.routes.map(r => r.path), permissions: D.permissions.map(p => p.id), services: D.services.map(s => s.id),
  drush: D.drushCommands.map(c => c.name), plugins: D.plugins.filter(p => p.id).map(p => p.id), queues: D.plugins.filter(p => /QueueWorker/.test(p.type)).map(p => p.id),
  hooks: D.hooks.filter(h => h.implements).map(h => h.function), libraries: D.libraries.map(l => `${mod}/${l.name}`), tables: D.schemaTables.map(t => t.table),
  config: D.configInstall.map(c => c.name), classes: D.classes.map(c => c.name), eventSubscribers: D.eventSubscribers.map(e => e.class), stateKeys: [...new Set(D.stateKeys.map(k => k.key))], behaviors: D.jsBehaviors.map(b => b.name), updateHooks: D.updateHooks.map(u => u.function),
};
fs.writeFileSync(path.join(out, 'dossier.json'), JSON.stringify(D, null, 2));

// ── Resumen legible ──────────────────────────────────────────────────────────
const tb = (h, rows) => rows.length ? `| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${rows.map(r => `| ${r.map(c => String(c ?? '').replace(/\|/g, '\\|')).join(' | ')} |`).join('\n')}\n` : '_(ninguno)_\n';
const L = [];
L.push(`# Dossier: ${mod}\n\nGenerado ${D.generated} desde \`${dir}\`. Todo dato de este archivo sale del código; lo que no está aquí no está verificado.\n`);
L.push(`## Módulo\n\n- **Nombre:** ${D.info.name || mod} · **Descripción:** ${D.info.description || ''}\n- **Compatibilidad:** ${D.info.core_version_requirement || ''} · **Paquete:** ${D.info.package || ''}\n- **Dependencias:** ${D.dependencies.join(', ') || 'ninguna'}\n- **Configure:** ${D.info.configure || '—'}\n`);
if (D.git) L.push(`## Git\n\n- Rama \`${D.git.branch}\` · ${D.git.commits} commits del módulo · primero: ${D.git.firstCommit} · último: ${D.git.lastCommit}\n- **Sin commit:** ${D.git.uncommitted.length ? D.git.uncommitted.map(x => '`' + x + '`').join(', ') : 'nada'}\n- **Pruebas:** ${D.git.testsOnDisk} archivos en \`tests/\`, ${D.git.testsTracked} versionados\n${D.docLag ? `- **Manual:** último commit ${D.docLag.docCommit || '—'} (${D.docLag.docDate || ''}); ${D.docLag.commitsSince ?? '?'} commits del módulo desde entonces\n` : ''}`);
L.push(`## Archivos (${D.files.length})\n\n` + tb(['Archivo', 'Líneas', 'Categoría'], D.files.map(f => [f.path, f.lines, f.category])));
L.push(`## Anatomía de clases (para developer)\n\n⚑ marca los métodos públicos de 15 líneas o más: en la sección 12 llevan un extracto de código real comentado.\n\n` + D.classes.map(c => `### ${c.name} (${c.file}, ${c.lines} líneas)\n\n${c.doc ? c.doc + '\n\n' : ''}- ${c.kind}${c.extends ? ' extends ' + c.extends : ''}${c.implements.length ? ' implements ' + c.implements.join(', ') : ''}\n- **Dependencias (constructor):** ${c.constructor.join(', ') || 'ninguna'}\n- **Llama a:** ${c.collaborators.join(', ') || '—'}\n- **La usan:** ${c.usedBy.join(', ') || '—'}\n- **Métodos:**\n${c.methods.map(m => `  - \`${m.visibility}${m.static ? ' static' : ''} ${m.name}(${m.params})${m.returns ? ': ' + m.returns : ''}\` L${m.line}-${m.end} (${m.bodyLines} líneas${m.bodyLines >= 15 && m.visibility === 'public' ? ' · ⚑ código clave' : ''})${m.doc ? ' — ' + m.doc : ''}`).join('\n') || '  - (ninguno)'}\n`).join('\n'));
L.push(`## Capas adicionales (para developer)\n`);
L.push(`### Suscriptores de eventos\n\n` + tb(['Clase', 'Evento', 'Método'], D.eventSubscribers.flatMap(e => e.events.length ? e.events.map(v => [e.class, v.event, v.method]) : [[e.class, '—', '—']])));
L.push(`### Claves de State\n\n` + tb(['Clave', 'Operaciones', 'Dónde'], Object.entries(D.stateKeys.reduce((a, k) => { (a[k.key] ||= []).push(k); return a; }, {})).map(([k, v]) => [k, [...new Set(v.map(x => x.op))].join(', '), v.slice(0, 3).map(x => x.at).join(', ')])));
L.push(`### Metadatos de caché\n\n` + tb(['Tipo', 'Valor', 'Dónde'], [...D.cacheMetadata.tags.map(x => ['tags', x.value, x.at]), ...D.cacheMetadata.contexts.map(x => ['contexts', x.value, x.at]), ...D.cacheMetadata.maxAge.map(x => ['max-age', x.value, x.at])]));
L.push(`### Hooks de actualización y desinstalación\n\n` + tb(['Función', 'Dónde', 'Descripción'], D.updateHooks.map(u => [u.function, u.at, u.doc])) + `\n- **hook_uninstall:** ${D.hasUninstallHook ? 'sí' : 'no (las claves de State y la configuración propia no se limpian al desinstalar)'}\n`);
L.push(`### Comportamientos JavaScript\n\n` + tb(['Behavior', 'Dónde', 'Usa once()', 'drupalSettings'], D.jsBehaviors.map(b => [b.name, b.at, b.once ? 'sí' : 'no', b.settings.join(', ')])));
L.push(`### Acceso personalizado por ruta\n\n` + tb(['Ruta', 'Permiso', 'Comprobación'], D.routeAccess.map(r => [r.name, r.permission, r.custom])));
L.push(`### Etiquetas de servicio\n\n` + tb(['Servicio', 'Etiqueta'], D.serviceTags.map(t => [t.service, t.tag])));
L.push(`### Composer\n\n${D.composer ? '`' + D.composer.name + '` · licencia ' + (D.composer.license || '—') + '\n\n' + tb(['Paquete', 'Versión'], Object.entries(D.composer.require)) : '_(el módulo no tiene composer.json)_\n'}`);
L.push(`### Diagramas generados\n\n\`classes.mmd\` (clases, herencia e interfaces) y \`dependencias.mmd\` (qué clase llama a cuál) están junto a este archivo; se pegan como bloque \`\`\`mermaid en 12.1 y 12.3 tras recortarlos a lo relevante (≤ 9 nodos).\n`);
L.push(`## Servicios\n\n` + tb(['Id', 'Clase', 'Argumentos'], D.services.map(s => [s.id, s.class, s.arguments.join(', ')])));
L.push(`## Rutas\n\n` + tb(['Nombre', 'Ruta', 'Métodos', 'Manejador', 'Permiso', 'CSRF'], D.routes.map(r => [r.name, r.path, r.methods.join(','), r.handler, r.permission || Object.keys(r.requirements).join(','), r.csrf ? 'sí' : ''])));
L.push(`## Permisos\n\n` + tb(['Id', 'Título', 'Restringido'], D.permissions.map(p => [p.id, p.title, p.restricted ? 'sí' : ''])));
L.push(`## Plugins\n\n` + tb(['Tipo', 'Clase', 'Id'], D.plugins.map(p => [p.type, p.class, p.id])));
L.push(`## Hooks\n\n` + tb(['Función', 'Implementa', 'Archivo:línea'], D.hooks.map(h => [h.function, h.implements || (h.helper ? '(auxiliar)' : ''), `${h.file}:${h.line}`])));
L.push(`## Comandos Drush\n\n` + tb(['Comando', 'Clase'], D.drushCommands.map(c => [c.name, c.class])));
L.push(`## Límites y umbrales\n\n` + tb(['Símbolo', 'Valor', 'Dónde'], D.limits.map(l => [l.symbol, l.value, `${l.file}:${l.line}`])));
L.push(`## Bibliotecas\n\n` + tb(['Nombre', 'JS', 'CSS', 'Depende de'], D.libraries.map(l => [l.name, l.js.join(', '), l.css.join(', '), l.dependencies.join(', ')])));
L.push(`## Esquema de base de datos\n\n` + tb(['Tabla', 'Columnas'], D.schemaTables.map(t => [t.table, t.columns.join(', ')])));
const sig = {}; for (const s of D.securitySignals) (sig[s.kind] ||= []).push(`${s.file}:${s.line}`);
L.push(`## Señales para auditoría\n\n` + tb(['Señal', 'Ocurrencias', 'Primeras ubicaciones'], Object.entries(sig).map(([k, v]) => [k, v.length, v.slice(0, 4).join(', ')])));
if (D.drupal) L.push(`## Drupal en ejecución\n\n\`\`\`json\n${JSON.stringify(D.drupal, null, 2).slice(0, 6000)}\n\`\`\`\n`);
fs.writeFileSync(path.join(out, 'dossier.md'), L.join('\n'));
console.log(`Dossier: ${out}/dossier.{json,md} — ${D.files.length} archivos, ${D.classes.length} clases, ${D.services.length} servicios, ${D.routes.length} rutas, ${D.permissions.length} permisos, ${D.hooks.length} funciones de hook/auxiliares, ${D.limits.length} límites${D.drupal ? (D.drupal.error ? ' (Drupal: ' + D.drupal.error + ')' : ' + datos de Drupal') : ''}`);
