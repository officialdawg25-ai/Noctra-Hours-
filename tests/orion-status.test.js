import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/orion-status.js';

const token = 't'.repeat(40);
const env = { ORION_STATUS_TOKEN: token, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const request = (auth) => new Request('https://noctra.example/api/orion-status', { headers: auth ? { authorization: auth } : {} });

test('is closed until configured and without the token', async () => {
  assert.equal((await onRequestGet({ request: request('Bearer ' + token), env: {} })).status, 503);
  assert.equal((await onRequestGet({ request: request(), env })).status, 401);
  assert.equal((await onRequestGet({ request: request('Bearer wrong'), env })).status, 401);
});

test('returns counts only and flags enquiries left waiting', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.method, 'HEAD');
    const total = String(url).includes('created_at=lt.') ? 2 : String(url).includes('status=') ? 3 : 9;
    return new Response(null, { status: 200, headers: { 'content-range': '0-0/' + total } });
  });
  const body = await (await onRequestGet({ request: request('Bearer ' + token), env })).json();
  assert.deepEqual(body.metrics.map((m) => m.value), [9, 3]);
  assert.equal(body.issues[0].key, 'enquiries_waiting');
});

test('reports a data failure as a failure, not as zero', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 500 }));
  assert.equal((await onRequestGet({ request: request('Bearer ' + token), env })).status, 502);
});
