#!/usr/bin/env node
// drupal-tech-doc — convierte el .md de documentación técnica en un PDF con el diseño de references/pdf-design.md.
// Uso: node build-pdf.mjs <doc.md> [-o salida.pdf] [--brand theme/brand.json] [--html-only]
// Requiere: Node >= 18 y un Chrome/Chromium (las dependencias de Node se instalan solas la primera vez).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dep, findChrome, NO_CHROME } from './lib/runtime.mjs';
import { figureWidth } from './lib/png.mjs';
import { brandFile } from './lib/brand.mjs';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const { marked } = require(path.join(SKILL, 'assets/vendor/marked.umd.js'));

// ── CLI ──────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const input = args.find(a => !a.startsWith('-') && a.endsWith('.md'));
if (!input) { console.error('Uso: node build-pdf.mjs <doc.md> [-o salida.pdf] [--brand brand.json] [--html-only]'); process.exit(1); }
const mdPath = path.resolve(input);
const outPdf = path.resolve(opt('-o', mdPath.replace(/\.md$/, '.pdf')));
const brand = JSON.parse(fs.readFileSync(path.resolve(opt('--brand', brandFile(path.join(SKILL, 'theme')))), 'utf8'));
const htmlOnly = args.includes('--html-only');
const MD_DIR = path.dirname(mdPath);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const strip = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ── Lectura del .md: portada (cabecera) y cuerpo ─────────────────────────────
let src = fs.readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');
const lines = src.split('\n');
const h1i = lines.findIndex(l => /^# /.test(l));
const rawTitle = h1i >= 0 ? lines[h1i].replace(/^# /, '').trim() : path.basename(mdPath, '.md');
const title = rawTitle.replace(/^Documentaci[oó]n T[eé]cnica\s*:\s*/i, '').replace(/`/g, '');
const meta = []; let bodyStart = h1i + 1;
for (let i = h1i + 1; i < lines.length; i++) {
  const m = lines[i].match(/^\*\*(.+?):\*\*\s*(.*?)\s*$/);
  if (m) { meta.push([m[1], m[2].replace(/`/g, '')]); bodyStart = i + 1; }
  else if (lines[i].trim() === '' || /^---+$/.test(lines[i].trim())) { bodyStart = i + 1; if (/^---+$/.test(lines[i].trim())) break; }
  else break;
}
const body = lines.slice(bodyStart).join('\n');
const project = (meta.find(([k]) => /proyecto/i.test(k)) || ['', ''])[1];
const hdrBrand = brand.headerBrand || project.split(/\s+[—–(-]\s*/)[0].trim() || 'Documentación';

// ── Render Markdown → HTML con componentes del diseño ────────────────────────
const toc = []; let secN = 0; let curKey = '0'; const figLetter = {};
// Secciones cortas no fuerzan página nueva (evita hojas casi vacías); las largas sí, como capítulos.
const SHORT_SECTION_CHARS = 3200;
const secSize = Object.fromEntries(body.split(/^## /m).slice(1).map(t => [(t.match(/^(\d+)\./) || [])[1], t.length]));
const renderer = new marked.Renderer();
renderer.heading = (text, level, raw) => {
  const id = `h-${toc.length}-${slug(strip(raw || text))}`.slice(0, 80);
  if (level === 2) { curKey = (strip(text).match(/^(\d+)\./) || [, String(secN + 1)])[1]; toc.push({ l: 1, id, text: strip(text) }); const num = (strip(text).match(/^(\d+)\./) || [])[1]; const short = secN > 0 && (secSize[num] ?? Infinity) < SHORT_SECTION_CHARS; return `<h1 class="sec${secN++ === 0 ? ' first' : ''}${short ? ' flow' : ''}" id="${id}">${text}</h1>\n`; }
  if (level === 3) { curKey = (strip(text).match(/^(\d+\.\d+)/) || [, curKey])[1]; toc.push({ l: 2, id, text: strip(text) }); return `<h2 class="sub" id="${id}">${text}</h2>\n`; }
  if (level === 4) return `<h3 class="subsub">${text}</h3>\n`;
  return `<h4 class="subsub4">${text}</h4>\n`;
};
renderer.blockquote = quote => {
  const m = quote.match(/^\s*<p>\s*<strong>\s*(Nota|Importante|Advertencia|Tip|Aviso)\b/i);
  const kind = m ? { nota: 'nota', aviso: 'nota', importante: 'importante', advertencia: 'importante', tip: 'tip' }[m[1].toLowerCase()] : 'nota';
  return `<div class="callout ${kind}">${quote}</div>\n`;
};
renderer.image = (href, title, text) => {
  const abs = /^(https?:|file:|data:)/.test(href) ? href : pathToFileURL(path.resolve(MD_DIR, decodeURI(href))).href;
  const n = figLetter[curKey] = (figLetter[curKey] ?? -1) + 1;
  const code = `F${curKey}${String.fromCharCode(97 + (n % 26))}`;
  const width = /^(https?:|file:|data:)/.test(href) ? null : figureWidth(path.resolve(MD_DIR, decodeURI(href)));
  return `<figure><img src="${abs}" alt="${esc(text)}"${width ? ` width="${width}"` : ''}><figcaption><b>${code}<em>${title ? esc(title) : ''}</em></b>${text ? `<span>${esc(text)}</span>` : ''}</figcaption></figure>`;
};
const highlight = (code, lang) => {
  let out = esc(code);
  if (/^(ya?ml|php|js|javascript|ts|json|twig|bash|sh|shell|css|html|sql|ini|)$/i.test(lang || '')) {
    out = out.replace(/(^|\n)(\s*)(#[^\n]*|\/\/[^\n]*)/g, '$1$2<span class="tok-c">$3</span>')
             .replace(/(&quot;[^&\n]{0,80}&quot;|'[^'\n]{0,80}')/g, '<span class="tok-s">$1</span>')
             .replace(/(^|\n)(\s*-?\s*)([A-Za-z_][\w.\-]*)(:)(?=\s|$)/g, (m, a, b, k, c) => `${a}${b}<span class="tok-n">${k}</span>${c}`);
  }
  return out;
};
// ── D2 (opcional): ```d2 se compila con el binario `d2` (PATH o D2_PATH) y se inserta como <img> con el SVG embebido ──
const dgCfg = JSON.parse(fs.readFileSync(path.join(SKILL, 'theme/diagrams.json'), 'utf8'));
const d2Head = fs.readFileSync(path.join(SKILL, 'theme/d2-classes.d2'), 'utf8').replace(/\{primary\}/g, brand.primary);
function renderD2(src) {
  const bin = process.env.D2_PATH || 'd2'; const o = dgCfg.d2 || {};
  try {
    const svg = execFileSync(bin, [`--layout=${o.layout || 'elk'}`, `--theme=${o.theme ?? 0}`, `--pad=${o.pad ?? 24}`, '-', '-'], { input: d2Head + '\n' + src, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 60000 });
    const vb = (svg.match(/viewBox="([^"]+)"/) || [, '0 0 600 400'])[1].trim().split(/\s+/).map(Number); const [vw, vh] = [vb[2], vb[3]];
    const w = Math.min(dgCfg.maxWidthPx, dgCfg.maxHeightPx * vw / vh, vw);
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return `<div class="mermaid-wrap"><img class="mmd" alt="Diagrama" src="${uri}" style="width:${w.toFixed(0)}px;height:${(w * vh / vw).toFixed(0)}px"></div>`;
  } catch (e) {
    console.error('[d2] no se pudo generar el diagrama (¿está instalado `d2`? define D2_PATH):', String(e.message).split('\n')[0]);
    return `<div class="callout importante"><p><strong>Importante:</strong> diagrama D2 no generado (falta el binario <code>d2</code>).</p></div>`;
  }
}
renderer.code = (code, info) => {  // eslint-disable-line
  const lang = (info || '').trim().split(/\s+/)[0].toLowerCase();
  if (lang === 'd2') return renderD2(code);
  if (lang === 'mermaid') return `<div class="mermaid-wrap"><pre class="mermaid" data-src="${esc(code)}">${esc(code)}</pre></div>`;
  const treeChars = /[├└│─┌┐┘┬┴┼▼►▶╔╗╚╝═║]/.test(code);
  if ((!lang || lang === 'text' || lang === 'ascii' || lang === 'diagram' || lang === 'tree') && treeChars) {
    const label = lang === 'tree' ? 'Estructura de carpetas y archivos' : lang === 'diagram' ? 'Diagrama' : (/[┌╔]/.test(code) ? 'Diagrama de componentes' : 'Diagrama de flujo');
    const maxLen = Math.max(...code.split('\n').map(l => l.length));
    const fs8 = Math.min(8, Math.max(5.2, 460 / (0.6 * maxLen))).toFixed(2);
    return `<div class="diagram"><div class="diagram-bar">${label}</div><pre style="font-size:${fs8}pt">${esc(code)}</pre></div>`;
  }
  const first = code.split('\n')[0];
  const lm = first.match(/^(?:#|\/\/|<!--|\/\*)\s*([\w./\-@{}\[\]*]+\.[\w]+|[\w./\-]+\/[\w./\-]+)\s*(?:-->|\*\/)?\s*$/);
  const label = lm ? lm[1] : (lang || 'código');
  if (lm) code = code.split('\n').slice(1).join('\n');
  const long = code.split('\n').length > 40 ? ' long' : '';
  return `<div class="ide${long}"><div class="ide-bar"><i></i><i></i><i></i>${esc(label)}</div><pre><code>${highlight(code, lang)}</code></pre></div>`;
};
// Código en línea: en rutas largas se permite cortar tras «/», «_» y «.» (si no, parte palabras por la mitad).
// Una imagen sola en un párrafo generaba <p><figure>: el navegador cierra el <p> y deja un <p> vacío entre el título y la figura (rompe break-after: avoid).
renderer.paragraph = text => text.trimStart().startsWith('<figure') ? text + '\n' : `<p>${text}</p>\n`;
renderer.codespan = text => `<code>${text.length > 24 ? text.replace(/([/_.])(?=\w)/g, '$1<wbr>') : text}</code>`;
renderer.table = (header, body) => `<table${(body.match(/<tr>/g) || []).length <= 9 ? ' class="keep"' : ''}><thead>${header}</thead><tbody>${body}</tbody></table>`;
marked.use({ renderer, gfm: true, breaks: true });  // ruta de menú y URL en líneas consecutivas se muestran en líneas separadas
let bodyHtml = marked.parse(body);
bodyHtml = bodyHtml.replace(/\[(F\d+(?:\.\d+)?[a-z])\]/g, '<span class="figref">[$1]</span>');
// Un título (o dos seguidos) nunca queda solo al pie de página: se agrupa con el diagrama o la figura que le sigue.
bodyHtml = bodyHtml.replace(/((?:<h1 class="sec[^"]*"[^>]*>.*<\/h1>\n)?(?:<h2 class="sub"[^>]*>.*<\/h2>\n)?(?:<h3 class="subsub">.*<\/h3>\n)?)(<div class="mermaid-wrap">[\s\S]*?<\/div>|<figure[\s\S]*?<\/figure>|<table[^>]*>[\s\S]*?<\/table>|<p>.*<\/p>)/g, (m, head, blk) => head ? `<div class="kw">${head}${blk}</div>` : m);

// ── Portada y TOC ────────────────────────────────────────────────────────────
const metaOf = re => (meta.find(([k]) => re.test(k)) || ['', ''])[1];
const drupalMajor = (metaOf(/drupal/i).match(/^\d+/) || [''])[0];
const metaHtml = meta.filter(([k]) => !/responsable/i.test(k)).map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join('');
const dateTxt = metaOf(/fecha/i);
const cover = `<section class="cover"><div class="c-brand">${esc(hdrBrand)}<small>Documentación técnica</small></div>${drupalMajor ? `<div class="c-wm">${drupalMajor}</div>` : ''}
<div class="c-body"><div class="c-author">${esc(metaOf(/responsable/i))}</div><h1>${esc(title)}</h1><div class="c-sub">Documentación Técnica</div><div class="c-meta">${metaHtml}</div></div>
<div class="c-squares"><i></i><i class="a"></i><i></i><i></i><i></i><i class="b"></i></div>
<div class="c-band"><div class="v">${esc(dateTxt)}</div><div class="u">${esc(hdrBrand)}</div><div class="c">${esc(brand.footerText || '')}</div></div></section>`;
const tocHtml = `<section class="toc"><h1>Tabla de contenidos</h1><ul>${toc.map(t => `<li class="l${t.l}"><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></section>`;

const cssVars = `:root{--primary:${brand.primary};--secondary:${brand.secondary};--ink:${brand.ink};--muted:${brand.muted};--border:${brand.border};--surface:${brand.surface};--note-bg:${brand.noteBg};--note-border:${brand.noteBorder};--code-bg:${brand.codeBg};--font-body:${brand.fontBody};--font-mono:${brand.fontMono};}`;
const theme = fs.readFileSync(path.join(SKILL, 'theme/theme.css'), 'utf8');
const dgRaw = fs.readFileSync(path.join(SKILL, 'theme/diagrams.json'), 'utf8').replace(/\{primary\}/g, brand.primary).replace(/\{secondary\}/g, brand.secondary);
const dg = JSON.parse(dgRaw);
const vendor = f => pathToFileURL(path.join(SKILL, 'assets/vendor', f)).href;
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(rawTitle)}</title>
<style>${cssVars}\n${theme}</style></head><body>${cover}${tocHtml}<main>${bodyHtml}</main>
<script>window.PagedConfig = { auto: false };</script>
<script src="${vendor('paged.polyfill.js')}"></script>
<script type="module">
import mermaid from '${vendor('mermaid12/mermaid.esm.min.mjs')}';
import elk from '${vendor('elk/mermaid-layout-elk.esm.min.mjs')}';
const DG = ${JSON.stringify(dg)};
window.addEventListener('load', async () => {
  try {
    mermaid.registerLayoutLoaders(elk);
    mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'loose', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: DG.fontSizePx, layout: DG.layout,
      elk: DG.elk, flowchart: DG.flowchart, sequence: DG.sequence, themeCSS: DG.themeCSS,
      themeVariables: { ...DG.themeVariables, fontSize: DG.fontSize } });
    const classDefs = Object.entries(DG.classDefs).map(([k, v]) => '  classDef ' + k + ' ' + v).join('\\n');
    let n = 0;
    for (const el of [...document.querySelectorAll('pre.mermaid')]) {
      try {
        let src = el.dataset.src;
        if (/^\\s*(flowchart|graph)\\b/.test(src) && !/\\bclassDef\\b/.test(src)) src += '\\n' + classDefs;  // clases semánticas de marca
        const { svg } = await mermaid.render('mmd-' + (n++), src);
        const wrap = document.createElement('div'); wrap.innerHTML = svg; const sv = wrap.firstElementChild;
        const vb = (sv.getAttribute('viewBox') || '0 0 600 400').split(/\\s+/).map(Number); const [vw, vh] = [vb[2], vb[3]];
        const w = Math.min(DG.maxWidthPx, DG.maxHeightPx * vw / vh, vw);  // nunca más alto/ancho que la página y sin ampliar
        // <img> con el SVG embebido: sigue siendo vectorial y Paged.js lo trata como bloque atómico
        sv.setAttribute('width', vw); sv.setAttribute('height', vh);
        const img = document.createElement('img'); img.className = 'mmd'; img.alt = 'Diagrama';
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv));
        img.style.cssText = 'width:' + w.toFixed(0) + 'px;height:' + (w * vh / vw).toFixed(0) + 'px';
        el.replaceWith(img);
      } catch (e) { console.error('mermaid (diagrama ' + n + '):', e.message.slice(0, 160)); }
    }
  } catch (e) { console.error('mermaid:', e.message); }
  await window.PagedPolyfill.preview();
  // Paged.js no resuelve target-counter en todas las versiones: se calcula la página de cada título y se escribe en el TOC.
  document.querySelectorAll('.toc a').forEach(a => {
    const el = document.getElementById(a.getAttribute('href').slice(1));
    const pg = el && el.closest('.pagedjs_page');
    const n = pg ? pg.getAttribute('data-page-number') : '';
    const s = document.createElement('span'); s.className = 'pg'; s.textContent = n; a.appendChild(s);
  });
  const pages = [...document.querySelectorAll('.pagedjs_page')];
  const BR = ${JSON.stringify(hdrBrand)}, TT = ${JSON.stringify('Documentación Técnica — ' + title)}, FT = ${JSON.stringify(brand.footerText || '')}, DT = ${JSON.stringify(title)};
  let cur = '';
  pages.forEach((pg, i) => {
    if (pg.querySelector('.cover')) return;
    const h = pg.querySelector('h1.sec, .toc h1'); if (h) cur = h.textContent.trim();
    const hd = document.createElement('div'); hd.className = 'pghead';
    hd.innerHTML = '<span><b></b><span class="sep">|</span><i style="font-style:normal"></i></span><span class="hr"></span>';
    hd.querySelector('b').textContent = BR; hd.querySelector('i').textContent = TT; hd.querySelector('.hr').textContent = cur;
    pg.appendChild(hd);
    const f = document.createElement('div'); f.className = 'pgfoot';
    f.innerHTML = '<span></span><span><span class="ft"></span><span class="pn"></span></span>';
    f.firstChild.textContent = FT; f.querySelector('.ft').textContent = DT; f.querySelector('.pn').textContent = '| ' + (i + 1) + ' / ' + pages.length;
    pg.appendChild(f);
  });
  document.documentElement.setAttribute('data-ready', '1');
});
</script></body></html>`;

const htmlPath = outPdf.replace(/\.pdf$/, '.build.html');
fs.writeFileSync(htmlPath, html);
if (htmlOnly) { console.log('HTML:', htmlPath); process.exit(0); }

// ── HTML → PDF con Chrome (playwright-core) ──────────────────────────────────
const chrome = findChrome();
if (!chrome) { console.error(NO_CHROME); process.exit(2); }
const { chromium } = dep('playwright-core');
const browser = await chromium.launch({ executablePath: chrome, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text().slice(0, 160)); });
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.waitForSelector('html[data-ready="1"]', { timeout: 180000 });
await page.pdf({ path: outPdf, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
await browser.close();
fs.rmSync(htmlPath, { force: true });
console.log('PDF:', outPdf, `(${(fs.statSync(outPdf).size / 1024).toFixed(0)} KB)`);
