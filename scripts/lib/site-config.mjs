// Lee de config/sync lo que forma un tipo de contenido y las vistas que lo listan. Solo lectura.
import fs from 'node:fs';
import path from 'node:path';
import { dep } from './runtime.mjs';

export function readBundle(syncDir, bundle) {
  const YAML = dep('yaml');
  const names = fs.readdirSync(syncDir).filter(f => f.endsWith('.yml')).sort();
  const warnings = [];
  const parse = file => {
    try { return YAML.parse(fs.readFileSync(path.join(syncDir, file), 'utf8'), { logLevel: 'error' }) || {}; }
    catch (e) { warnings.push(`${file} no se pudo leer: ${e.message.split('\n')[0]}`); return null; }
  };
  const load = name => names.includes(`${name}.yml`) ? parse(`${name}.yml`) : null;
  // Texto como se ve en la interfaz en español: la traducción manda sobre el idioma base
  const translated = (name, config, keys) => {
    const file = path.join('language', 'es', `${name}.yml`);
    const es = fs.existsSync(path.join(syncDir, file)) ? parse(file) : null;
    if (config.langcode && config.langcode !== 'es' && !es) warnings.push(`${name}: sin traducción al español; el texto en pantalla puede diferir`);
    return { ...config, ...Object.fromEntries(keys.filter(k => es?.[k]).map(k => [k, es[k]])) };
  };
  const matching = prefix => names.filter(f => f.startsWith(prefix)).map(f => f.slice(0, -4));

  let type = load(`node.type.${bundle}`);
  if (!type) throw new Error(`No existe el tipo de contenido «${bundle}». Disponibles: ${matching('node.type.').map(n => n.slice('node.type.'.length)).join(', ') || 'ninguno'}`);

  type = translated(`node.type.${bundle}`, type, ['name', 'description']);

  const form = load(`core.entity_form_display.node.${bundle}.default`);
  const view = load(`core.entity_view_display.node.${bundle}.default`);
  if (!form) warnings.push('falta la configuración del formulario (entity_form_display)');
  if (!view) warnings.push('falta la configuración de presentación (entity_view_display)');

  const control = (display, name) => display?.content?.[name]?.type ?? (display?.hidden?.[name] ? 'hidden' : null);
  const fields = matching(`field.field.node.${bundle}.`).map(n => { const f = load(n); return f && translated(n, f, ['label', 'description']); }).filter(Boolean).map(f => {
    const storage = load(`field.storage.node.${f.field_name}`);
    if (!storage) warnings.push(`${f.field_name}: falta field.storage; cardinalidad desconocida`);
    return {
      name: f.field_name, label: f.label, type: f.field_type, required: !!f.required,
      cardinality: storage?.cardinality ?? null, help: f.description || '',
      widget: control(form, f.field_name),
      formatter: control(view, f.field_name),
    };
  });

  const filtersBundle = v => Object.values(v.display || {}).some(d =>
    Object.values(d.display_options?.filters || {}).some(x => x.field === 'type' && x.entity_type === 'node' && (x.operator ?? 'in') === 'in' && x.value?.[bundle]));
  const views = matching('views.view.').map(n => [n, load(n)]).filter(([, v]) => v && filtersBundle(v)).map(([n, v]) => translated(n, v, ['label'])).map(v => ({
    id: v.id, label: v.label, url: `/admin/structure/views/view/${v.id}`, enabled: v.status !== false,
    displays: Object.values(v.display).map(d => ({
      id: d.id, title: d.display_title, plugin: d.display_plugin,
      path: d.display_options?.path ? `/${d.display_options.path}` : null,
    })),
  }));

  // Nombres que existen en el sitio aunque no sean campos de este tipo (paragraphs, media, módulos field_*)
  const knownNames = [...matching('field.storage.').map(n => n.split('.').pop()), ...Object.keys(load('core.extension')?.module || {})];

  return {
    bundle: { id: bundle, label: type.name, description: type.description || '', url: `/admin/structure/types/manage/${bundle}` },
    fields, views, knownNames, warnings,
  };
}
