import fs from 'node:fs';
import path from 'node:path';

/** Marca a usar: theme/brand.local.json (privada, sin versionar) si existe; si no, brand.json. */
export function brandFile(themeDir) {
  const local = path.join(themeDir, 'brand.local.json');
  return fs.existsSync(local) ? local : path.join(themeDir, 'brand.json');
}
