import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SHOTS = fileURLToPath(new URL('../shots.mjs', import.meta.url));

test('screenshots never send data to the site', async () => {
  const methods = [];
  const server = http.createServer((req, res) => {
    methods.push(req.method);
    res.setHeader('content-type', 'text/html');
    res.end('<form method="post" action="/guardar"><button id="guardar">Guardar</button></form>');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-'));
  fs.writeFileSync(path.join(dir, 'shots.json'), JSON.stringify({
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    shots: [{ name: '01.png', url: '/', actions: [{ click: '#guardar' }] }],
  }));
  const out = await new Promise(r => execFile(process.execPath, [SHOTS, path.join(dir, 'shots.json')], (err, stdout) => r({ code: err?.code ?? 0, stdout })));
  server.close();
  assert.ok(!methods.includes('POST'), `peticiones: ${methods}`);
  assert.match(out.stdout, /solo lectura/);
  assert.equal(out.code, 1);
});
