const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_VERCEL = Boolean(process.env.VERCEL);

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SEED_DATA_DIR = path.join(ROOT_DIR, 'data');
const RUNTIME_DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), 'estimador-data') : SEED_DATA_DIR;

const CATALOG_SEED_FILE = path.join(SEED_DATA_DIR, 'catalog.json');
const AGENCIAS_SEED_FILE = path.join(SEED_DATA_DIR, 'agencias.json');
const CATALOG_RUNTIME_FILE = path.join(RUNTIME_DATA_DIR, 'catalog.json');
const ESTIMATE_RUNTIME_FILE = path.join(RUNTIME_DATA_DIR, 'estimate.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function ensureRuntimeDir() {
  if (!fs.existsSync(RUNTIME_DATA_DIR)) {
    fs.mkdirSync(RUNTIME_DATA_DIR, { recursive: true });
  }
}

function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Erro ao ler ${filePath}:`, err.message);
    return fallback;
  }
}

function writeJsonFile(filePath, data) {
  ensureRuntimeDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function readCatalog() {
  if (IS_VERCEL && fs.existsSync(CATALOG_RUNTIME_FILE)) {
    return readJsonFile(CATALOG_RUNTIME_FILE, []);
  }
  return readJsonFile(CATALOG_SEED_FILE, []);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    if (typeof req.body === 'string') {
      try {
        return resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        return reject(new Error('Invalid JSON'));
      }
    }

    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveFile(res, filePath, cacheHeader = 'no-cache') {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Arquivo não encontrado');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': cacheHeader,
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Erro ao ler arquivo');
    });
    stream.pipe(res);
  });
}

async function handleRequest(req, res) {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // API: GET /api/catalog
  if (req.method === 'GET' && pathname === '/api/catalog') {
    const catalog = readCatalog();
    return sendJson(res, 200, { items: catalog });
  }

  // API: GET /api/agencias
  if (req.method === 'GET' && pathname === '/api/agencias') {
    const agencias = readJsonFile(AGENCIAS_SEED_FILE, []);
    return sendJson(res, 200, { items: agencias });
  }

  // API: PUT /api/catalog/:id/description
  const descMatch = pathname.match(/^\/api\/catalog\/([a-z0-9-]+)\/description$/);
  if (req.method === 'PUT' && descMatch) {
    try {
      const id = descMatch[1];
      const body = await parseBody(req);
      const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
      const catalog = readCatalog();
      const idx = catalog.findIndex((item) => item.id === id);

      if (idx === -1) {
        return sendJson(res, 404, { error: 'Objeto não encontrado' });
      }

      catalog[idx].description = description;
      writeJsonFile(CATALOG_RUNTIME_FILE, catalog);
      return sendJson(res, 200, { item: catalog[idx] });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // API: GET /api/estimate
  if (req.method === 'GET' && pathname === '/api/estimate') {
    const estimate = readJsonFile(ESTIMATE_RUNTIME_FILE, { title: '', agency: null, entries: [], updatedAt: null });
    return sendJson(res, 200, estimate);
  }

  // API: PUT /api/estimate
  if (req.method === 'PUT' && pathname === '/api/estimate') {
    try {
      const body = await parseBody(req);
      const estimate = {
        title: typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '',
        agency: body.agency && typeof body.agency === 'object' ? body.agency : null,
        entries: Array.isArray(body.entries) ? body.entries : [],
        updatedAt: new Date().toISOString(),
      };
      writeJsonFile(ESTIMATE_RUNTIME_FILE, estimate);
      return sendJson(res, 200, estimate);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Serve static files from PUBLIC_DIR (including /images/* and /icons/*)
  if (req.method === 'GET') {
    const safeRelative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, safeRelative);

    if (!resolved.startsWith(PUBLIC_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Acesso negado');
      return;
    }

    const isAsset = pathname.startsWith('/images/') || pathname.startsWith('/icons/');
    return serveFile(res, resolved, isAsset ? 'public, max-age=86400' : 'no-cache');
  }

  res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Método não permitido');
}

function getLocalNetworkUrls(port) {
  const interfaces = os.networkInterfaces();
  const urls = [];
  for (const list of Object.values(interfaces)) {
    if (!list) continue;
    for (const iface of list) {
      if (iface.family === 'IPv4' && !iface.internal) {
        urls.push(`http://${iface.address}:${port}`);
      }
    }
  }
  return urls;
}

if (require.main === module) {
  const server = http.createServer(handleRequest);
  server.listen(PORT, HOST, () => {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║        ESTIMADOR DE CAIXAS — SERVIDOR ATIVO      ║');
    console.log('╚══════════════════════════════════════════════════╝');
    console.log(`  Computador: http://localhost:${PORT}`);
    const networkUrls = getLocalNetworkUrls(PORT);
    if (networkUrls.length > 0) {
      networkUrls.forEach((u) => console.log(`  Celular (Wi-Fi): ${u}`));
    }
    console.log('  Pressione Ctrl+C para encerrar.\n');
  });
}

module.exports = handleRequest;
