import assert from 'node:assert';

const API_BASE = process.env.API_BASE || 'http://127.0.0.1:13000/api/v1';

let passed = 0;
let failed = 0;

function check(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function post(path, body, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function get(path, token) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  return { status: res.status, body: await res.json() };
}

// Registration must never hand out a session for an account it did not create.
// A duplicate address is a conflict, not a login.
async function runRegisterSuite() {
  console.log('='.repeat(72));
  console.log('  AUTH / REGISTER - DUPLICATE ADDRESS MUST NOT RETURN A TOKEN');
  console.log(`  Target: ${API_BASE}`);
  console.log('='.repeat(72));

  const stamp = Date.now();
  const email = `register-guard-${stamp}@pixeltopieces.test`;
  const password = 'Str0ngPassw0rd';

  console.log('\n1. First registration creates the account');
  const first = await post('/auth/register', { email, password, contactPerson: 'Register Guard' });
  check(first.status === 201, `expected 201 for a new address, got ${first.status}`);
  check(typeof first.body.token === 'string' && first.body.token.length > 0, 'a token is issued for the new account');

  const token = first.body.token;

  console.log('\n2. The issued token authenticates the new account');
  const me = await get('/auth/me', token);
  check(me.status === 200, `expected 200 from /auth/me, got ${me.status}`);
  check((me.body.email || '').toLowerCase() === email.toLowerCase(), 'token resolves to the registered email');

  console.log('\n3. Re-registering the same address is rejected');
  const duplicate = await post('/auth/register', {
    email,
    password: 'DifferentPassw0rd',
    contactPerson: 'Someone Else',
  });
  check(duplicate.status === 409, `expected 409 for the taken address, got ${duplicate.status}`);
  check(!duplicate.body.token, 'no token is returned for the taken address');
  check(
    typeof duplicate.body.error === 'string' && duplicate.body.error.toLowerCase().includes('already'),
    'the error message explains that the address is already registered'
  );

  console.log('\n4. Re-registering with the correct password is still a conflict');
  const correctPassword = await post('/auth/register', { email, password });
  check(correctPassword.status === 409, `expected 409 even with the right password, got ${correctPassword.status}`);
  check(!correctPassword.body.token, 'register does not act as a second login');

  console.log('\n5. The account is intact and /login still issues a token');
  const login = await post('/auth/login', { email, password });
  check(login.status === 200, `expected 200 from /auth/login, got ${login.status}`);
  check(typeof login.body.token === 'string' || login.body.id, 'login still works for the owner');

  console.log('\n6. A second account with a different address is unaffected');
  const other = await post('/auth/register', {
    email: `register-guard-other-${stamp}@pixeltopieces.test`,
    password,
  });
  check(other.status === 201, `expected 201 for a fresh address, got ${other.status}`);
  check(Boolean(other.body.token), 'a token is issued for the second new account');

  console.log(`\n${'='.repeat(72)}`);
  console.log(`  passed: ${passed}   failed: ${failed}`);
  console.log('='.repeat(72));

  assert.strictEqual(failed, 0, `${failed} check(s) failed`);
}

runRegisterSuite().catch((err) => {
  console.error('\nSuite aborted:', err.message);
  process.exit(1);
});
