// Dependency-free loopback-only static server. No external network services.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.argv[2] ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Usage: node serve.mjs [port from 1 to 65535]');
  process.exit(1);
}
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/worker.js', ['worker.js', 'text/javascript; charset=utf-8']],
  ['/raptor-bacsim-v1.0.6-source.zip', ['raptor-bacsim-v1.0.6-source.zip', 'application/zip']],
  ['/THIRD-PARTY-NOTICES.txt', ['THIRD-PARTY-NOTICES.txt', 'text/plain; charset=utf-8']],
]);
const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  // Only explicitly enumerated static assets are served, never other local files.
  const asset = assets.get((req.url ?? '/').split('?')[0]);
  if (!asset) { res.writeHead(404).end('Not found'); return; }
  try {
    const data = await readFile(new URL('./dist/' + asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1], 'Content-Length': data.length, 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(500).end('Static asset unavailable');
  }
});
server.on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Raptor BACsim: http://127.0.0.1:' + port + '/');
  console.log('Press Ctrl+C to stop. Listening only on this computer.');
});
