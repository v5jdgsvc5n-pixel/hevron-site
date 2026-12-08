// Testa o acesso diário ao Supabase, sem chamar o serviço de verdade.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/manter-ativo.js';

function call({ env = {}, headers = {}, ok = true } = {}) {
  const calls = [];
  global.fetch = async (url, opts) => { calls.push({ url, opts }); return { ok, status: ok ? 200 : 500, text: async () => '' }; };
  Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', CRON_SECRET: '' }, env);
  const res = { code: 0, data: null, status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; } };
  return handler({ method: 'GET', headers }, res).then(() => ({ res, calls }));
}

test('lê uma linha da tabela de pedidos, sem gravar nada', async () => {
  const { res, calls } = await call();
  assert.equal(res.code, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://x.supabase.co/rest/v1/leads?select=id&limit=1');
  assert.equal(calls[0].opts.method, undefined);
});

test('com CRON_SECRET, recusa quem não é a Vercel', async () => {
  const { res, calls } = await call({ env: { CRON_SECRET: 's' } });
  assert.equal(res.code, 401);
  assert.equal(calls.length, 0);
});

test('com CRON_SECRET, aceita a chamada da Vercel', async () => {
  const { res } = await call({ env: { CRON_SECRET: 's' }, headers: { authorization: 'Bearer s' } });
  assert.equal(res.code, 200);
});

test('avisa quando o Supabase não responde', async () => {
  const { res } = await call({ ok: false });
  assert.equal(res.code, 502);
});
