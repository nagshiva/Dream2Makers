import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync, watch, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { extname, join, relative, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import {
  readRecord,
  saveRecord,
  readApplicants,
  addApplicant,
  deleteApplicant,
  readEnquiries,
  addEnquiry,
  deleteEnquiry,
  adminAuthStatus,
  claimAdminPassword,
  verifyAdminPassword
} from './cms-store.mjs';
import { adminAPI, json, sameHostOrigin, validateApplication, validateEnquiry } from '../src/cms/api.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');
const adminDir = resolve(root, 'admin');
const mediaDir = resolve(root, 'public', 'uploads');
const production = process.argv.includes('--production');
const build = () => spawnSync(process.execPath, [join(root, 'scripts', 'build.mjs')], { stdio: 'inherit' }).status === 0;
if ((!production || !existsSync(join(dist, 'index.html'))) && !build()) process.exit(1);
if (!production) {
  let timer;
  for (const dir of ['src', 'public']) {
    watch(join(root, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(build, 200);
    });
  }
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt',
  '.woff2': 'font/woff2'
};

// In-memory admin sessions (Authorization: Bearer) & basic IP rate limiting.
const sessions = new Map();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
function issueSession() {
  const now = Date.now();
  for (const [k, exp] of sessions) if (exp <= now) sessions.delete(k);
  const token = randomBytes(32).toString('hex');
  sessions.set(token, now + SESSION_TTL_MS);
  return token;
}
function getBearerToken(req) {
  const header = String(req.headers.authorization || '');
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}
function isAuthorized(req) {
  const token = getBearerToken(req);
  if (!token) return false;
  const exp = sessions.get(token);
  if (!exp || exp <= Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

const rateBuckets = new Map();
function allowRate(key, limit, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || [];
  const fresh = bucket.filter(ts => now - ts < windowMs);
  if (fresh.length >= limit) {
    rateBuckets.set(key, fresh);
    return false;
  }
  fresh.push(now);
  rateBuckets.set(key, fresh);
  if (rateBuckets.size > 500) {
    for (const [k, arr] of rateBuckets) {
      const keep = arr.filter(ts => now - ts < windowMs);
      if (keep.length) rateBuckets.set(k, keep);
      else rateBuckets.delete(k);
    }
  }
  return true;
}
function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
}

function requestUrl(req) {
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || req.headers.host || 'localhost:3000';
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() === 'https' ? 'https' : 'http';
  return new URL(req.url, proto + '://' + host);
}
function toWebRequest(req, url) {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach(item => headers.append(k, item));
    else if (v !== undefined) headers.set(k, String(v));
  }
  const options = { method: req.method, headers };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    options.body = Readable.toWeb(req);
    options.duplex = 'half';
  }
  return new Request(url, options);
}
async function sendWebResponse(res, response) {
  const outHeaders = {};
  response.headers.forEach((v, k) => { outHeaders[k] = v; });
  res.writeHead(response.status, outHeaders);
  res.end(Buffer.from(await response.arrayBuffer()));
}
async function readJsonBody(req, maxBytes = 65536) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Error('Request body is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const store = {
  read: readRecord,
  save: (state, expected) => saveRecord(state, expected).revision,
  listApplicants: readApplicants,
  removeApplicant: deleteApplicant,
  listEnquiries: readEnquiries,
  removeEnquiry: deleteEnquiry,
  upload(id, bytes) {
    mkdirSync(mediaDir, { recursive: true });
    writeFileSync(join(mediaDir, id), new Uint8Array(bytes), { flag: 'wx' });
  }
};

function serveFile(req, res, file, ok = true, cacheControl = 'no-cache') {
  res.writeHead(ok ? 200 : 404, {
    'Content-Type': mime[extname(file)] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': cacheControl
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

const server = createServer(async (req, res) => {
  let url, pathname;
  try {
    url = requestUrl(req);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (pathname.includes('\\') || pathname.includes('\0')) {
    res.writeHead(400).end();
    return;
  }

  try {
    // Public job application submission
    if (pathname === '/api/applications') {
      if (req.method !== 'POST') {
        await sendWebResponse(res, json({ error: 'Method unavailable.' }, 405));
        return;
      }
      if (!allowRate('apply:' + clientIp(req), 20, 10 * 60 * 1000)) {
        await sendWebResponse(res, json({ error: 'Too many submissions. Please wait a few minutes.' }, 429));
        return;
      }
      try {
        const payload = await readJsonBody(req, 65536);
        const { state } = readRecord();
        const entry = validateApplication(payload, state.data.jobs);
        addApplicant(entry);
        await sendWebResponse(res, json({ ok: true, id: entry.id }, 201));
      } catch (err) {
        await sendWebResponse(res, json({ error: err.message || 'Could not submit application.' }, 400));
      }
      return;
    }

    // Public contact enquiry submission
    if (pathname === '/api/enquiries') {
      if (req.method !== 'POST') {
        await sendWebResponse(res, json({ error: 'Method unavailable.' }, 405));
        return;
      }
      if (!allowRate('enquiry:' + clientIp(req), 20, 10 * 60 * 1000)) {
        await sendWebResponse(res, json({ error: 'Too many submissions. Please wait a few minutes.' }, 429));
        return;
      }
      try {
        const payload = await readJsonBody(req, 65536);
        const { state } = readRecord();
        const entry = validateEnquiry(payload, state.data.contact?.categories || []);
        addEnquiry(entry);
        await sendWebResponse(res, json({ ok: true, id: entry.id }, 201));
      } catch (err) {
        await sendWebResponse(res, json({ error: err.message || 'Could not submit enquiry.' }, 400));
      }
      return;
    }

    // Admin authentication endpoints
    if (pathname.startsWith('/admin/api/auth/')) {
      const webReq = toWebRequest(req, url);
      if (pathname === '/admin/api/auth/status' && req.method === 'GET') {
        const status = adminAuthStatus();
        await sendWebResponse(res, json({ authenticated: isAuthorized(req), ...status }));
        return;
      }
      if (req.method !== 'POST') {
        await sendWebResponse(res, json({ error: 'Method unavailable.' }, 405));
        return;
      }
      if (!sameHostOrigin(webReq, url) || req.headers['x-d2m-editor'] !== '1') {
        await sendWebResponse(res, json({ error: 'Open the editor in its own window.' }, 403));
        return;
      }
      if (pathname === '/admin/api/auth/logout') {
        const token = getBearerToken(req);
        if (token) sessions.delete(token);
        await sendWebResponse(res, json({ ok: true }));
        return;
      }
      if (!allowRate('auth:' + clientIp(req), 15, 10 * 60 * 1000)) {
        await sendWebResponse(res, json({ error: 'Too many attempts. Please wait a few minutes.' }, 429));
        return;
      }
      try {
        const body = await readJsonBody(req, 4096);
        if (pathname === '/admin/api/auth/setup') {
          claimAdminPassword(body?.password);
          const token = issueSession();
          await sendWebResponse(res, json({ token }));
          return;
        }
        if (pathname === '/admin/api/auth/login') {
          if (!verifyAdminPassword(body?.password)) {
            await sendWebResponse(res, json({ error: 'Incorrect password.' }, 401));
            return;
          }
          const token = issueSession();
          await sendWebResponse(res, json({ token }));
          return;
        }
      } catch (err) {
        await sendWebResponse(res, json({ error: err.message || 'Authentication failed.' }, 400));
        return;
      }
      await sendWebResponse(res, json({ error: 'Not found.' }, 404));
      return;
    }

    // Protected Admin API routes
    if (pathname.startsWith('/admin/api/')) {
      if (!isAuthorized(req)) {
        await sendWebResponse(res, json({ error: 'Please sign in to the site editor.' }, 401));
        return;
      }
      const response = await adminAPI(toWebRequest(req, url), store);
      await sendWebResponse(res, response);
      return;
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    // Admin static UI shell
    if (url.hostname.startsWith('admin.') && pathname === '/') {
      res.writeHead(302, { Location: '/admin/' }).end();
      return;
    }
    if (pathname === '/admin') {
      res.writeHead(302, { Location: '/admin/' }).end();
      return;
    }
    if (pathname.startsWith('/admin/')) {
      const sub = pathname.slice('/admin/'.length) || 'index.html';
      const target = resolve(adminDir, sub);
      if (target !== adminDir && !target.startsWith(adminDir + sep)) {
        res.writeHead(403).end();
        return;
      }
      if (!existsSync(target) || !statSync(target).isFile()) {
        res.writeHead(404).end('Not found');
        return;
      }
      serveFile(req, res, target, true, 'no-store');
      return;
    }

    // Serve freshly uploaded media before rebuild
    if (pathname.startsWith('/uploads/')) {
      const uploadName = pathname.slice('/uploads/'.length);
      const liveUpload = resolve(mediaDir, uploadName);
      if (liveUpload.startsWith(mediaDir + sep) && existsSync(liveUpload) && statSync(liveUpload).isFile()) {
        serveFile(req, res, liveUpload, true, 'no-cache');
        return;
      }
    }

    // Public static website from dist/
    let file = resolve(dist, '.' + pathname);
    if (file !== dist && !file.startsWith(dist + sep)) {
      res.writeHead(403).end();
      return;
    }
    const workerPath = relative(join(dist, 'server'), file);
    if (workerPath !== '..' && !workerPath.startsWith('..' + sep)) {
      res.writeHead(404).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const ok = existsSync(file) && statSync(file).isFile();
    if (!ok) file = join(dist, '404.html');
    serveFile(req, res, file, ok, 'no-cache');
  } catch (err) {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal server error.');
  }
});

const port = Number(process.env.PORT || 3000);
const host = '0.0.0.0';
server.listen(port, host, () => console.log('Dream2Makers: http://' + host + ':' + server.address().port + '/'));
