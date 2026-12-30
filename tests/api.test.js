// Smoke test dokumentasi, routing, autentikasi JWT, RBAC, dan validasi tanpa database sungguhan.
const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_DATABASE = 'mangarent_test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.OPENROUTER_API_KEY = '';

let databaseCalls = 0;
const dbPath = require.resolve('../config/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {
    databaseCalls += 1;
  },
};

const app = require('../index');
const apiRouter = require('../routes/api');

test('Chatbot UI, Swagger, OpenAPI parity (26 endpoint), JWT, RBAC, dan validasi', async () => {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // 1. Chatbot UI & Swagger UI harus 200 tanpa memanggil DB
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /MangaBot/);

    const docs = await fetch(`${base}/api-docs`);
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /SwaggerUIBundle/);

    const specRes = await fetch(`${base}/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/api');
    assert.equal(databaseCalls, 0);

    // 2. Kecocokan 1-to-1 antara routes/api.js dan docs/openapi.json (26 operasi)
    const actual = apiRouter.stack
      .filter((l) => l.route)
      .flatMap((l) =>
        Object.keys(l.route.methods).map(
          (m) => `${m} ${l.route.path.replace(/:(\w+)/g, '{$1}')}`
        )
      )
      .sort();
    const documented = Object.entries(spec.paths)
      .flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m} ${p}`))
      .sort();
    assert.deepEqual(documented, actual);
    assert.equal(documented.length, 28);

    // Pastikan seluruh $ref di openapi.json valid
    const verifyRefs = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.$ref) {
        const [, category, name] = node.$ref.replace('#/', '').split('/');
        assert.ok(spec.components?.[category]?.[name], `Missing ref: ${node.$ref}`);
      }
      for (const child of Object.values(node)) verifyRefs(child);
    };
    verifyRefs(spec);

    // 3. Endpoint terproteksi harus mengembalikan 401 tanpa Bearer token
    for (const p of ['/api/auth/api-key', '/api/genres', '/api/mangas', '/api/volumes', '/api/rentals', '/api/wishlists']) {
      const res = await fetch(`${base}${p}`);
      assert.equal(res.status, 401, `Expected 401 for ${p}`);
    }
    assert.equal(databaseCalls, 1);

    // 4. Endpoint khusus admin harus menolak token ber-role member dengan 403
    const memberToken = jwt.sign(
      { id: 2, nama: 'Member', email: 'member@test.com', role: 'member' },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '1h' }
    );
    for (const p of ['/api/genres', '/api/mangas', '/api/volumes']) {
      const res = await fetch(`${base}${p}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: '{}',
      });
      assert.equal(res.status, 403, `Expected 403 for POST ${p}`);
    }

    // 5. Validasi body kosong -> 400
    for (const p of ['/api/auth/register', '/api/auth/login', '/api/chat']) {
      const res = await fetch(`${base}${p}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      assert.equal(res.status, 400, `Expected 400 for POST ${p}`);
    }

    // 6. POST /api/chat tanpa OPENROUTER_API_KEY -> 503
    const chatRes = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Halo MangaBot' }),
    });
    assert.equal(chatRes.status, 503);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
