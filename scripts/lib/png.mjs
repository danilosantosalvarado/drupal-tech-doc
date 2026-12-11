import fs from 'node:fs';

// Las capturas salen a densidad ×2; en la página se muestran al 75 % de su tamaño en pantalla.
const SCALE = 0.75 / 2;

/** Ancho en px CSS con que el PDF muestra una captura PNG, o null si no se puede saber. */
export function figureWidth(file) {
  try {
    const b = fs.readFileSync(file);
    return b.toString('latin1', 1, 4) === 'PNG' ? Math.round(b.readUInt32BE(16) * SCALE) : null;
  } catch { return null; }
}

// Caja disponible en la página del PDF (A4): ancho de texto y max-height de `figure img`, en px CSS
const PAGE_W = 657, PAGE_H = 454;

/** Cuánto se encoge además la captura para caber en la página (1 = nada), o null si no se puede saber. */
export function figureShrink(file) {
  const width = figureWidth(file);
  if (!width) return null;
  const height = Math.round(fs.readFileSync(file).readUInt32BE(20) * SCALE);
  return Math.min(1, PAGE_W / width, PAGE_H / height);
}
