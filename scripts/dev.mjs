// Local preview with live reload: `npm run dev`, then open http://localhost:5173
// - rebuilds js/garden.js whenever a file in src/ changes
// - reloads the browser whenever the page, the styles, the scripts or the bundle change
import * as esbuild from 'esbuild';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.env.PORT || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf',
  '.glb': 'model/gltf-binary', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

// the browser listens here and reloads when told to
const clients = new Set();
const reload = (why) => { console.log('  reload:', why); for (const res of clients) res.write('data: reload\n\n'); };
const SNIPPET = `<script>new EventSource('/__reload').onmessage = () => location.reload();</script>`;

// rebuild the 3D bundle from src/ on every change
const ctx = await esbuild.context({
  entryPoints: [path.join(ROOT, 'src/garden.js')], bundle: true, minify: true, format: 'iife', legalComments: 'eof',
  outfile: path.join(ROOT, 'js/garden.js'), logLevel: 'info',
  plugins: [{ name: 'reload', setup(b) { let first = true; b.onEnd(r => { if (!first && !r.errors.length) reload('3D scene rebuilt'); first = false; }); } }]
});
await ctx.watch();

// watch the page, styles and scripts (the bundle reloads itself, above)
let timer;
for (const dir of ['', 'css', 'js']) {
  fs.watch(path.join(ROOT, dir), (ev, file) => {
    if (!file || (dir === '' && file !== 'index.html') || file === 'garden.js') return;
    clearTimeout(timer); timer = setTimeout(() => reload(path.join(dir, file)), 120);
  });
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (ext === '.html') res.end(fs.readFileSync(file, 'utf8').replace('</body>', SNIPPET + '</body>'));
  else fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`\n  Portfolio running at http://localhost:${PORT}  (Ctrl+C to stop)\n`));
