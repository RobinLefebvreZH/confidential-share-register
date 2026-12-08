// Workflow and interface with a simulated token and a simulated Zama client: registration,
// encrypted issue and transfer, who may decrypt what, signed statements, request protection.
// Synthetic data only, no network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPublicKey } from 'node:crypto';
import { request } from 'node:http';
import { Store } from '../../app/store.js';
import { RegisterService } from '../../app/service.js';
import { createApp } from '../../app/server.js';
import { verifyStatement } from '../../registrar/src/statement.js';

const ISSUER = '0x73B0134a20878907aE646ae7445D4A9BbD19790B';
const A = '0xD629Fe69B0a3B8Fce5f190f690B3E8E81179cBf9';
const B = '0x94620CC4104Bb58dc74Eb3cAe43f1A2F31c30A60';
const TOKEN = `0x${'7'.repeat(40)}`;
const ZERO = `0x${'0'.repeat(64)}`;
const ACCOUNTS = { issuer: ISSUER, a: A, b: B };

// A token that keeps clear balances internally and exposes only handles and an access list.
class FakeChain {
  allow = new Set(); observer = {}; bal = { [A]: 0n, [B]: 0n }; handles = {}; acl = {}; sent = []; n = 0;
  #handleFor(addr) {
    const h = `0x${(++this.n).toString(16).padStart(64, '0')}`;
    this.handles[h] = this.bal[addr];
    this.acl[h] = new Set([addr, this.observer[addr]].filter(Boolean).map((x) => x.toLowerCase()));
    this.current = { ...this.current, [addr]: h };
    return h;
  }
  current = {};
  async call(to, sig, args = []) {
    const [x, y] = args;
    if (sig.startsWith('isAllowlisted')) return String(this.allow.has(x));
    if (sig.startsWith('canReceive')) return String(this.allow.has(x));
    if (sig.startsWith('canTransfer')) return String(this.allow.has(x) && this.allow.has(y));
    if (sig.startsWith('roleObserver')) return this.observer[x] ?? `0x${'0'.repeat(40)}`;
    if (sig.startsWith('confidentialBalanceOf')) return this.current[x] ?? ZERO;
    throw new Error(`unexpected call ${sig}`);
  }
  async blockNumber() { return '12345'; }
  async send(account, to, sig, args) {
    this.sent.push({ account, sig });
    const [who, second] = args;
    if (sig.startsWith('setAddressAllowlist')) this.allow.add(who);
    if (sig.startsWith('setRoleObserver')) { this.observer[who] = second; if (this.current[who]) this.#handleFor(who); }
    if (sig.startsWith('mint')) { this.bal[who] += BigInt(this.pending); this.#handleFor(who); }
    if (sig.startsWith('confidentialTransfer')) {
      const from = ACCOUNTS[account];
      const amt = BigInt(this.pending);
      const moved = this.bal[from] >= amt ? amt : 0n;
      this.bal[from] -= moved; this.bal[who] += moved;
      this.#handleFor(from); this.#handleFor(who);
    }
    return `0x${String(this.sent.length).padStart(64, '0')}`;
  }
}

class FakeFhe {
  constructor(chain) { this.chain = chain; this.decrypts = []; }
  async encrypt64(contract, sender, amount) { this.chain.pending = amount; return { handle: `0x${'e'.repeat(64)}`, proof: '0x01' }; }
  async decrypt64(account, address, contract, handle) {
    this.decrypts.push(account);
    if (handle === ZERO) return 0n;
    if (!this.chain.acl[handle]?.has(address.toLowerCase())) throw new Error('not allowed to decrypt');
    return this.chain.handles[handle];
  }
}

async function start() {
  const chain = new FakeChain();
  const fhe = new FakeFhe(chain);
  const dir = mkdtempSync(join(tmpdir(), 'csr-test-'));
  const service = new RegisterService({
    cast: chain, fhe, store: new Store(dir), token: TOKEN, version: 'v1.0.0',
    issuer: { name: 'Issuer', account: 'issuer', address: ISSUER },
    holders: [{ name: 'Holder A', account: 'a', address: A }, { name: 'Holder B', account: 'b', address: B }],
    issuerInfo: { name: 'Pilot issuer (synthetic)', uid: 'CHE-000.000.000' },
  });
  const app = createApp({ service });
  const port = await app.listen(0);
  const call = async (path, body, headers = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Session-Token': app.token, 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  return { app, call, chain, fhe, dir, port };
}

test('register, issue, read own entry, read register, transfer, sign a statement', async () => {
  const { app, call, chain, dir } = await start();
  try {
    const config = await call('/api/config');
    assert.deepEqual(config.body.register, { address: TOKEN, version: 'v1.0.0' }, 'the page and statements name the version in use');
    assert.match((await call('/api/issue', { to: A, amount: 100 })).body.blocked, /not registered/);
    assert.equal(chain.sent.length, 0);

    for (const h of [A, B]) assert.equal((await call(`/api/holders/${h}/register`, {})).body.txs.length, 2);
    assert.equal((await call(`/api/holders/${A}/register`, {})).body.txs.length, 0);

    assert.match((await call('/api/issue', { to: A, amount: 100 })).body.tx, /^0x/);
    assert.deepEqual((await call(`/api/holders/${A}/balance`, {})).body, { balance: '100' });
    assert.deepEqual((await call(`/api/holders/${B}/balance`, {})).body, { balance: '0' });

    await call('/api/transfer', { from: A, to: B, amount: 30 });
    const reg = (await call('/api/register-view', {})).body;
    assert.deepEqual(reg.map((r) => r.balance), ['70', '30']);

    const pub = (await call('/api/holders')).body;
    assert.ok(pub.every((h) => !('balance' in h)));

    const s = (await call(`/api/holders/${B}/statement`, {})).body;
    assert.equal(s.signed.document.balance, '30');
    assert.equal(verifyStatement(s.signed, createPublicKey(s.publicKeyPem)), true);
    assert.equal((await call('/api/statements')).body.length, 1);
    assert.equal(statSync(join(dir, 'registrar-ed25519.pem')).mode & 0o777, 0o600);
  } finally { await app.close(); }
});

test('a transfer above the balance moves nothing and reveals nothing', async () => {
  const { app, call } = await start();
  try {
    for (const h of [A, B]) await call(`/api/holders/${h}/register`, {});
    await call('/api/issue', { to: A, amount: 5 });
    assert.match((await call('/api/transfer', { from: A, to: B, amount: 50 })).body.tx, /^0x/);
    assert.deepEqual((await call('/api/register-view', {})).body.map((r) => r.balance), ['5', '0']);
  } finally { await app.close(); }
});

test('the issuer cannot read a holder it does not observe', async () => {
  const { app, call, chain } = await start();
  try {
    chain.allow.add(A);
    await call('/api/issue', { to: A, amount: 10 });
    assert.equal((await call('/api/register-view', {})).body[0].balance, null);
    assert.deepEqual((await call(`/api/holders/${A}/balance`, {})).body, { balance: '10' });
  } finally { await app.close(); }
});

test('invalid amounts and unknown holders are refused before anything is sent', async () => {
  const { app, call, chain } = await start();
  try {
    for (const amount of [0, -1, 1.5, '1e3', 'abc', 10_000_000_000]) {
      assert.equal((await call('/api/issue', { to: A, amount })).status, 400);
    }
    assert.equal((await call(`/api/holders/0x${'9'.repeat(40)}/register`, {})).status, 400);
    assert.equal(chain.sent.length, 0);
  } finally { await app.close(); }
});

test('requests without the session token, or for another host, are refused', async () => {
  const { app, call, port } = await start();
  try {
    assert.equal((await call('/api/holders', undefined, { 'X-Session-Token': 'x' })).status, 403);
    const status = await new Promise((resolve, reject) => {
      request({ host: '127.0.0.1', port, path: '/api/holders', headers: { Host: 'evil.example', 'X-Session-Token': app.token } }, (r) => { r.resume(); resolve(r.statusCode); }).on('error', reject).end();
    });
    assert.equal(status, 421);
  } finally { await app.close(); }
});
