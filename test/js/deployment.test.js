import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { selectedVersion, loadRegister, recordRegister } from '../../app/deployment.js';

const V03 = '0x8576b8659F0C7867DF012Bca40a78C0eE3242736';
const V1 = `0x${'ab'.repeat(20)}`;

function project({ broadcast } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'csr-dep-'));
  mkdirSync(join(root, 'deployments'));
  writeFileSync(join(root, 'deployments', 'sepolia.json'), JSON.stringify({ chainId: 11155111, registers: { 'v0.3.0': { address: V03 } } }));
  if (broadcast) {
    const dir = join(root, 'broadcast', 'Deploy.s.sol', '11155111');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'run-latest.json'), JSON.stringify(broadcast));
  }
  return root;
}

test('the version is v0.3.0 unless v1.0.0 is asked for; anything else is refused', () => {
  assert.equal(selectedVersion({}), 'v0.3.0');
  assert.equal(selectedVersion({ CMTAT_VERSION: 'v1.0.0' }), 'v1.0.0');
  assert.throws(() => selectedVersion({ CMTAT_VERSION: '1.0' }), /v0.3.0 or v1.0.0/);
});

test('each version has its own register; v1.0.0 is taken from a mined deployment, then recorded', () => {
  const root = project();
  try {
    assert.deepEqual(loadRegister('v0.3.0', root), { address: V03, recorded: true });
    assert.throws(() => loadRegister('v1.0.0', root), /npm run deploy:v1/);
  } finally { rmSync(root, { recursive: true, force: true }); }

  const failed = project({ broadcast: {
    transactions: [{ hash: '0x01', transactionType: 'CREATE', contractName: 'CMTATConfidentialWhitelist', contractAddress: V1 }],
    receipts: [{ status: '0x0', contractAddress: V1, blockNumber: '0x10' }],
  } });
  try { assert.throws(() => loadRegister('v1.0.0', failed), /No v1.0.0 share register/); } finally { rmSync(failed, { recursive: true, force: true }); }

  const ok = project({ broadcast: {
    transactions: [{ hash: '0x02', transactionType: 'CREATE', contractName: 'CMTATConfidentialWhitelist', contractAddress: V1 }],
    receipts: [{ status: '0x1', contractAddress: V1, blockNumber: '0xbb0a40' }],
  } });
  try {
    const found = loadRegister('v1.0.0', ok);
    assert.deepEqual(found, { address: V1, recorded: false, tx: '0x02', block: 12_257_856 });
    recordRegister('v1.0.0', found, ok, new Date('2026-12-08T12:00:00Z'));
    const d = JSON.parse(readFileSync(join(ok, 'deployments', 'sepolia.json'), 'utf8'));
    assert.equal(d.registers['v0.3.0'].address, V03, 'the v0.3.0 record is kept');
    assert.equal(d.registers['v1.0.0'].address, V1);
    assert.equal(d.registers['v1.0.0'].deployedAt, '2026-12-08');
    assert.deepEqual(loadRegister('v1.0.0', ok), { address: V1, recorded: true });
  } finally { rmSync(ok, { recursive: true, force: true }); }
});
