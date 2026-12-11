import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BUILD = fileURLToPath(new URL('../build-pdf.mjs', import.meta.url));

// PNG blanco de 4x4
function png() {
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([len, b, crc]); };
  const head = Buffer.from([0, 0, 0, 4, 0, 0, 0, 4, 8, 2, 0, 0, 0]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.alloc(4 * 13, 255).map((v, i) => i % 13 ? v : 0))), chunk('IEND', Buffer.alloc(0))]);
}

test('builds a PDF from a manual with a screenshot', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-'));
  fs.writeFileSync(path.join(dir, 'a.png'), png());
  fs.writeFileSync(path.join(dir, 'm.md'), '# Manual\n\n## 1. Uno\n\nTexto.\n\n![Una imagen](a.png)\n');
  execFileSync(process.execPath, [BUILD, path.join(dir, 'm.md')], { stdio: 'pipe', timeout: 300000 });
  assert.ok(fs.statSync(path.join(dir, 'm.pdf')).size > 1000);
});
