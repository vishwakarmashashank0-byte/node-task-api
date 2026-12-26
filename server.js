// Node Task API — advanced learning project (no external dependencies)
// I am currently learning backend development. Features: JWT auth concept,
// validation, pagination/search, consistent error handling.
// Run: node server.js  ->  http://localhost:3000/health
// Demo login: POST /api/auth/login {"email":"demo@example.com","password":"demo1234"}
const http = require('http');
const crypto = require('crypto');
const { URL } = require('url');

const SECRET = process.env.JWT_SECRET || 'dev-learning-secret-change-me';
const DEMO = { id: 1, email: 'demo@example.com', password: 'demo1234', name: 'Demo User' };
let tasks = [
  { id: 1, title: 'Learn Node basics', done: false, priority: 'medium', createdAt: new Date().toISOString() },
  { id: 2, title: 'Practice JWT auth', done: false, priority: 'high', createdAt: new Date().toISOString() }
];
let nextId = 3;

const b64 = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
function signJwt(payload) {
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64({ ...payload, exp: Math.floor(Date.now() / 1000) + 3600 });
  const sig = crypto.createHmac('sha256', SECRET).update(header + '.' + body).digest('base64url');
  return header + '.' + body + '.' + sig;
}
function verifyJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(parts[0] + '.' + parts[1]).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
}
function send(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' });
  res.end(JSON.stringify(data));
}
const fail = (res, code, message, details) => send(res, code, { error: { code, message, details: details || null } });
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 100000) reject(new Error('Body too large')); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('Invalid JSON')); } });
  });
}
function validateTask(body, partial) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 100)
      errors.push('title must be 3-100 characters');
  }
  if (body.done !== undefined && typeof body.done !== 'boolean') errors.push('done must be boolean');
  if (body.priority !== undefined && !['low', 'medium', 'high'].includes(body.priority))
    errors.push('priority must be low, medium or high');
  return errors;
}
function requireAuth(req, res) {
  const header = req.headers.authorization || '';
  const user = verifyJwt(header.replace('Bearer ', ''));
  if (!user) { fail(res, 401, 'Unauthorized: valid Bearer JWT required'); return null; }
  return user;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.pathname === '/health') return send(res, 200, { status: 'UP', stack: 'Node' });
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await readBody(req);
      if (body.email !== DEMO.email || body.password !== DEMO.password)
        return fail(res, 401, 'Invalid email or password');
      return send(res, 200, { token: signJwt({ sub: DEMO.id, email: DEMO.email }), user: { id: DEMO.id, email: DEMO.email, name: DEMO.name } });
    }
    if (parts[0] !== 'api' || parts[1] !== 'tasks') return fail(res, 404, 'Route not found');
    const id = Number(parts[2]);
    if (req.method === 'GET' && !id) {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      const done = url.searchParams.get('done');
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 10));
      let list = tasks.filter(t => (!q || t.title.toLowerCase().includes(q)) && (done === null || String(t.done) === done));
      const total = list.length;
      list = list.slice((page - 1) * limit, page * limit);
      return send(res, 200, { data: list, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    }
    if (req.method === 'GET') {
      const task = tasks.find(t => t.id === id);
      return task ? send(res, 200, task) : fail(res, 404, 'Task not found');
    }
    if (!requireAuth(req, res)) return;
    if (req.method === 'POST') {
      const body = await readBody(req);
      const errors = validateTask(body, false);
      if (errors.length) return fail(res, 422, 'Validation failed', errors);
      const task = { id: nextId++, title: body.title.trim(), done: !!body.done, priority: body.priority || 'medium', createdAt: new Date().toISOString() };
      tasks.push(task);
      return send(res, 201, task);
    }
    const task = tasks.find(t => t.id === id);
    if (!task) return fail(res, 404, 'Task not found');
    if (req.method === 'PUT') {
      const body = await readBody(req);
      const errors = validateTask(body, true);
      if (errors.length) return fail(res, 422, 'Validation failed', errors);
      if (body.title !== undefined) task.title = body.title.trim();
      if (body.done !== undefined) task.done = body.done;
      if (body.priority !== undefined) task.priority = body.priority;
      return send(res, 200, task);
    }
    if (req.method === 'DELETE') {
      tasks = tasks.filter(t => t.id !== id);
      return send(res, 200, { deleted: id });
    }
    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    return fail(res, 400, err.message || 'Bad request');
  }
});
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log('Node Task API on http://localhost:' + PORT));
}
module.exports = { server, signJwt, verifyJwt, validateTask };
