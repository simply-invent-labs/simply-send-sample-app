import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/contacts.html', import.meta.url), 'utf8');
const script = html.split('<script>').at(-1).split('</script>')[0];

test('contact and subscriber forms send SDK 8 data through sample routes', async () => {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, { value: '', disabled: false, textContent: '', dataset: {},
      classList: { add() {}, remove() {} }, reset() {} });
    return elements.get(id);
  };
  const calls = [];
  const context = vm.createContext({
    document: { getElementById: element },
    window: { addEventListener() {} },
    fetch: async (url, options) => { calls.push({ url, options }); return { ok: true, json: async () => ({}) }; },
    encodeURIComponent, setTimeout, console,
  });
  vm.runInContext(script, context);
  context.showToast = () => {};
  context.loadContacts = () => {};
  context.loadSubscribers = () => {};

  context.openContactModal({ contactId: 'ct_123', firstName: 'Ada', lastName: 'Lovelace',
    details: [{ type: 'email', normalizedValue: 'ada@example.com' }] });
  assert.equal(element('contactEmail').disabled, true);
  element('contactFirstName').value = 'Grace';
  await context.saveContact({ preventDefault() {} });
  assert.equal(calls[0].url, '/api/contacts/ct_123');
  assert.equal(calls[0].options.method, 'PATCH');
  assert.equal(JSON.parse(calls[0].options.body).firstName, 'Grace');

  context.openContactModal();
  assert.equal(element('contactEmail').disabled, false);
  element('contactEmail').value = 'new@example.com';
  await context.saveContact({ preventDefault() {} });
  assert.equal(calls[1].url, '/api/contacts');
  assert.equal(calls[1].options.method, 'POST');

  vm.runInContext("selectedSubscriptionGroupId = 'group1'", context);
  element('subEmail').value = 'ada@example.com';
  element('subEmail').selectedOptions = [{ dataset: { contactId: 'ct_123' } }];
  element('subConsentMethod').value = 'web_form';
  element('subConsentDetails').value = 'Signed up through the form';
  await context.saveSubscriber({ preventDefault() {} });
  assert.equal(calls[2].url, '/api/groups/group1/subscribers');
  assert.deepEqual(JSON.parse(calls[2].options.body), { contactId: 'ct_123', email: 'ada@example.com',
    consentMethod: 'web_form', consentDetails: 'Signed up through the form' });
});
