import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import test from 'node:test';
import { makeAgentServer } from '../agent-service.mjs';
import { bank, fixtures } from '../bank.mjs';
import { makeWebServer } from '../server.mjs';
import { newState } from '../workspace.mjs';

async function listen(server, t) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test('public demo serves UI, workspace, mock transactions and local chat', async t => {
  const token = randomBytes(32).toString('hex');
  const agentURL = await listen(makeAgentServer({ dbPath: ':memory:', token }), t);
  const base = await listen(makeWebServer({ agentURL, token }), t);
  const read = async path => {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    return response.json();
  };
  assert.match(await (await fetch(base)).text(), /<title>Saldo/);
  assert.equal((await read('/healthz')).ready, true);
  const workspace = await read('/api/workspace');
  assert.equal(workspace.client.id, 91001);
  assert.equal(workspace.companies.length, 2);
  assert.ok(workspace.accounts.every(account => account.balance > 0));
  const ledger = await read('/api/v1/clients/91001/documents?docType=PAYDOCBY&statusId=17041');
  assert.ok(ledger.total > 20);
  const response = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Покажи остатки на счетах', requestId: randomUUID() }),
  });
  assert.equal(response.status, 200);
  const chat = await response.json();
  assert.ok(chat.messages.some(message => message.role === 'assistant' && message.content));
});

test('mock bank refuses signing without a confirmed draft', () => {
  const state = newState();
  const ctx = { client: fixtures[91001], state, sid: randomUUID() };
  const root = '/api/v1/clients/91001/documents';
  const draft = bank(ctx, 'POST', root);
  assert.throws(() => bank(ctx, 'POST', `${root}/${draft.id}/sign`), { status: 403 });
  assert.equal(state.documents[0].status.name, 'Черновик');
});
