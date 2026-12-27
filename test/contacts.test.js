import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Run from an empty directory so the sample never loads local credentials.
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'simplysend-sample-test-')));
process.env.SIMPLYSEND_ACCOUNT_ID = 'test-account';
process.env.SIMPLYSEND_WAPI_KEY = 'test-key';
process.env.SIMPLYSEND_WAPI_URL = 'https://api.example.test/web-setup/';
delete process.env.SIMPLYSEND_REGION;
const calls = [];
let upstreamResponse = { success: true, data: {} };
globalThis.fetch = async (url, options = {}) => {
  calls.push({ url: String(url), method: options.method || 'GET', body: options.body && JSON.parse(options.body) });
  return new Response(JSON.stringify(upstreamResponse), { status: 200, headers: { 'content-type': 'application/json' } });
};
const { app } = await import('../server.js');
const server = http.createServer(app);
await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
test.after(() => new Promise(resolve => server.close(resolve)));

function request(method, route, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, method, path: route,
      headers: body ? { 'content-type': 'application/json' } : {} }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.end(body ? JSON.stringify(body) : undefined);
  });
}

test('contact and subscription routes use SDK 8 request contracts', async () => {
  const contact = 'ct_example';
  let result = await request('GET', '/api/contacts?search=user%40example.com');
  assert.equal(result.status, 200);
  assert.deepEqual(calls.at(-1), { url: 'https://api.example.test/web-setup/contacts/lookup', method: 'POST', body: { type: 'email', value: 'user@example.com' } });

  result = await request('POST', '/api/contacts', { email: 'user@example.com', firstName: 'Ada', phone: '+1234567890' });
  assert.equal(result.status, 201);
  assert.deepEqual(calls.at(-1).body, { emails: ['user@example.com'], firstName: 'Ada', phones: ['+1234567890'] });
  await request('PATCH', `/api/contacts/${contact}`, { firstName: 'Grace', lastName: 'Hopper' });
  assert.deepEqual(calls.at(-1), { url: `https://api.example.test/web-setup/contacts/${contact}`, method: 'PATCH', body: { firstName: 'Grace', lastName: 'Hopper' } });

  upstreamResponse = { success: true, data: { results: [{ contactId: contact, deleted: true }] } };
  assert.equal((await request('DELETE', `/api/contacts/${contact}`)).status, 200);
  assert.deepEqual(calls.at(-1).body, { contactIds: [contact] });
  upstreamResponse = { success: true, data: { results: [{ contactId: contact, deleted: false, error: 'Conflict' }] } };
  assert.equal((await request('DELETE', `/api/contacts/${contact}`)).status, 409);
  upstreamResponse = { success: true, data: { results: [] } };
  assert.equal((await request('DELETE', `/api/contacts/${contact}`)).status, 409);

  upstreamResponse = { success: true, data: {} };
  result = await request('POST', '/api/groups/group1/subscribers', { contactId: contact, email: 'user@example.com', consentMethod: 'web_form', consentDetails: 'Checked the signup box' });
  assert.equal(result.status, 201);
  assert.deepEqual(calls.at(-1).body, { contactId: contact, email: 'user@example.com', consent: { method: 'web_form', details: 'Checked the signup box' } });
  await request('DELETE', '/api/groups/group1/subscribers/user%40example.com');
  assert.deepEqual(calls.at(-1).body, { type: 'email', value: 'user@example.com' });
  result = await request('GET', '/api/groups/group1/subscribers?isActive=false');
  assert.equal(result.status, 200);
  assert.match(calls.at(-1).url, /isActive=false/);
  assert.equal((await request('GET', '/api/contacts?search=user')).status, 400);
  assert.equal((await request('GET', '/api/groups/group1/subscribers?isActive=invalid')).status, 400);
});
