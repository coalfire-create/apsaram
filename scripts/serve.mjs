import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('../dist/', import.meta.url).pathname, port = Number(process.env.PORT ?? 4173);
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer(async (q, s) => {
  let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html';
  try { const b = await readFile(join(root, p)); s.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end('없는 주소예요'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
