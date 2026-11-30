// Zero-dependency static file server for Railway.
// Optional password: set BASIC_AUTH_USER and BASIC_AUTH_PASS in Railway variables.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const { execFileSync } = require('child_process');
const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, 'public');

// Unpack the site on startup so the repo only needs 4 files:
// package.json, server.js, index.html, assets.tar.gz
try {
  fs.mkdirSync(ROOT, { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(ROOT, 'index.html'));
  execFileSync('tar', ['-xzf', path.join(__dirname, 'assets.tar.gz'), '-C', ROOT]);
  console.log('Unpacked site into ' + ROOT);
} catch (e) {
  console.log('STARTUP ERROR while unpacking: ' + e.message + ' (are index.html and assets.tar.gz in the repo root?)');
}
const USER = process.env.BASIC_AUTH_USER;
const PASS = process.env.BASIC_AUTH_PASS;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};

function authorized(req) {
  if (!USER || !PASS) return true;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, ...p] = Buffer.from(h.slice(6), 'base64').toString().split(':');
  return u === USER && p.join(':') === PASS;
}

http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (!authorized(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="ADT+ Training Wiki"' });
    return res.end('Authentication required');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }

  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch { res.writeHead(400); return res.end(); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { console.log('404 ' + rel); res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found by wiki server: ' + rel); }
    const ext = path.extname(file).toLowerCase();
    const headers = {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400'
    };
    const gz = ext === '.html' && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) { headers['Content-Encoding'] = 'gzip'; headers['Vary'] = 'Accept-Encoding'; }
    else headers['Content-Length'] = st.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    const s = fs.createReadStream(file);
    (gz ? s.pipe(zlib.createGzip()) : s).pipe(res);
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log('ADT+ Training Wiki listening on ' + PORT);
  const idx = path.join(ROOT, 'index.html');
  console.log(fs.existsSync(idx) ? 'public/index.html found' : 'WARNING: public/index.html is MISSING (check the upload)');
  try { console.log('public/img files: ' + fs.readdirSync(path.join(ROOT, 'img')).length + ' (expected 128)'); } catch { console.log('WARNING: public/img is MISSING'); }
  try { console.log('public/dev files: ' + fs.readdirSync(path.join(ROOT, 'dev')).length + ' (expected 37)'); } catch { console.log('WARNING: public/dev is MISSING'); }
});
