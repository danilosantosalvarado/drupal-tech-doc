// Comprobaciones de un manual tutorial contra la configuración leída. Función pura: texto y datos entran, hallazgos salen.
const MAX_WORDS = 30;
const COMMON = new Set(['URL', 'PDF']);
const MIN_INFLESZ = 55;   // shortcut: umbral tomado de fuentes secundarias, confirmar en Barrio-Cantalejo (2008)

// shortcut: sílabas por grupos vocálicos; suficiente para un índice orientativo
const syllables = w => (w.toLowerCase().match(/[aeiouáéíóúü]+/g) || [])
  .reduce((n, g) => n + 1 + (g.match(/[aeoáéóíú](?=[aeoáéóíú])/g) || []).length, 0) || 1;
const wordsOf = t => t.match(/[\p{L}\d]+/gu) || [];
const sentencesOf = t => t.split(/(?<=[.!?:;])\s+|\n+/).filter(s => wordsOf(s).length);

/** Índice de perspicuidad de Szigriszt-Pazos (escala INFLESZ). */
export function inflesz(text) {
  const words = wordsOf(text);
  if (!words.length) return 100;
  return 206.835 - 62.3 * words.reduce((n, w) => n + syllables(w), 0) / words.length - words.length / sentencesOf(text).length;
}

export function checkTutorial(md, site) {
  const errors = [], warnings = [];
  const noFences = md.replace(/^```[\s\S]*?^```/gm, '');

  const sections = noFences.split(/^(?=#{1,6} )/m);
  const withSteps = sections.filter(s => /^\s*\d+\. /m.test(s));
  if (!withSteps.length) errors.push('el manual no tiene ningún paso numerado');
  for (const s of withSteps) {
    const after = s.slice(s.search(/^\s*\d+\. /m));
    if (!/!\[[^\]]*\]\(|^\s*\**Resultado\**\s*:/m.test(after)) errors.push(`pasos sin captura ni resultado en «${s.split('\n')[0].replace(/^#+ /, '')}»`);
  }

  const known = new Set(site.fields.map(f => f.name));
  for (const n of site.knownNames || []) known.add(n);
  for (const name of new Set([...md.matchAll(/`(field_[a-z0-9_]+)`/g)].map(m => m[1]))) {
    if (!known.has(name) && !known.has(name.replace(/(_end)?_(value|target_id)$/, ''))) errors.push(`\`${name}\` no existe en la configuración del sitio`);
  }
  // Huecos de la plantilla sin rellenar; se permiten las etiquetas HTML habituales y los enlaces <https://…>
  const text = noFences.replace(/`[^`\n]*`/g, '');
  for (const p of new Set(text.match(/<(?!\/?(?:br|sub|sup|kbd|em|strong|b|i)\b)\p{L}[^>\n:]*>/gu) || [])) errors.push(`hueco de la plantilla sin rellenar: ${p}`);
  const lower = noFences.toLowerCase();
  for (const f of site.fields) if (!lower.includes(String(f.label).toLowerCase())) errors.push(`el campo «${f.label}» (${f.name}) no se explica`);

  // Prosa: sin imágenes, enlaces, código, tablas ni encabezados
  const prose = noFences.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\]\([^)]*\)/g, ']').replace(/`[^`\n]*`/g, 'x')
    .split('\n').filter(l => !/^\s*(#|\||\*\*[^*]+:\*\*)/.test(l)).join('\n');
  for (const s of sentencesOf(prose)) { const n = wordsOf(s).length; if (n > MAX_WORDS) warnings.push(`frase de ${n} palabras: «${s.trim().slice(0, 60)}…»`); }
  const glossary = (md.split(/^## .*Glosario.*$/m)[1] || '');
  for (const a of new Set(prose.replace(/\[F[\d.]+[a-z]\]/g, '').match(/(?<![\p{L}\d_])\p{Lu}{2,6}(?![\p{L}\d_])/gu) || [])) {
    if (!COMMON.has(a) && !new RegExp(`\\(${a}\\)|\\b${a}\\s*\\(`).test(md) && !glossary.includes(a)) warnings.push(`sigla sin explicar: ${a}`);
  }
  const score = inflesz(prose);
  if (score < MIN_INFLESZ) warnings.push(`legibilidad INFLESZ ${Math.round(score)} (menos de ${MIN_INFLESZ}: algo difícil)`);
  return { errors, warnings };
}
