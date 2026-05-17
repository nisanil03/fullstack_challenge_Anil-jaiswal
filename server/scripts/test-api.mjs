/**
 * Quick API smoke test. Run when server is up: node scripts/test-api.mjs
 */
const BASE = process.env.API_URL || 'http://localhost:5000/api';
const email = `test_${Date.now()}@example.com`;
const password = 'testpass123';

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${options.method || 'GET'} ${path} → ${res.status}: ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

async function run() {
  console.log('1. Health...');
  const healthRes = await fetch(`${BASE.replace(/\/api$/, '')}/api/health`);
  if (!healthRes.ok) throw new Error('Health check failed');
  console.log('   OK');

  console.log('2. Signup (no token)...');
  const signup = await req('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'Test User', email, password }),
  });
  if (signup.token) throw new Error('Signup should not return a token');
  console.log('   OK');

  console.log('3. Login...');
  const auth = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const token = auth.token;
  if (!token) throw new Error('Login should return a token');
  console.log('   OK');

  const headers = { Authorization: `Bearer ${token}` };

  console.log('4. Create note...');
  const note = await req('/notes', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: 'Test Note',
      content: 'Sprint planning: prepare mockups and review API.',
      tags: ['work', 'test'],
    }),
  });
  const id = note.note_id;
  console.log('   OK', id);

  console.log('5. List & search...');
  await req('/notes?search=sprint', { headers });
  console.log('   OK');

  console.log('6. AI summary...');
  await req(`/notes/${id}/generate-summary`, { method: 'POST', headers });
  console.log('   OK');

  console.log('7. Public share...');
  const shared = await req(`/notes/${id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ isPublic: true }),
  });
  if (!shared.shareId) throw new Error('Share ID missing after making public');
  const pub = await fetch(`${BASE}/shared/${shared.shareId}`);
  if (!pub.ok) throw new Error('Public share failed');
  console.log('   OK');

  console.log('8. Dashboard...');
  await req('/dashboard/stats', { headers });
  console.log('   OK');

  console.log('\nAll tests passed.');
}

run().catch((e) => {
  console.error('\nTest failed:', e.message);
  process.exit(1);
});
