// Which share register the interface works on, and the public record of the deployments.
//
// Two versions of CMTAT-Confidential can be used, each deployed as its own token:
//   v0.3.0  the commit audited by OpenZeppelin (463087c); the register used by the 08 pilot
//   v1.0.0  the release with the audit fixes, reviewed by OpenZeppelin (285ed93)
// CMTAT_VERSION selects one (default v0.3.0). The address of each is kept in
// deployments/sepolia.json. After `npm run deploy:v1`, the first `npm run ui:v1` reads the new
// address from Foundry's broadcast record; start.js checks on-chain that it is the right version
// before it is written to the record.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const CONTRACT = 'CMTATConfidentialWhitelist';

export const VERSIONS = {
  'v0.3.0': { onChain: '0.3.0', label: 'CMTAT-Confidential v0.3.0 (commit 463087c, audited by OpenZeppelin), allowlist variant, unmodified', deploy: 'npm run deploy -- --account <name>' },
  'v1.0.0': { onChain: '1.0.0', label: 'CMTAT-Confidential v1.0.0 (commit 285ed93, audit fixes reviewed by OpenZeppelin), allowlist variant, unmodified', deploy: 'npm run deploy:v1 -- --account <name>' },
};

export function selectedVersion(env = process.env) {
  const v = env.CMTAT_VERSION || 'v0.3.0';
  if (!VERSIONS[v]) throw new Error(`CMTAT_VERSION must be ${Object.keys(VERSIONS).join(' or ')}, not ${v}`);
  return v;
}

function readRecord(root) {
  return JSON.parse(readFileSync(join(root, 'deployments', 'sepolia.json'), 'utf8'));
}

// { address, recorded } for the chosen version. recorded is false when the address comes from the
// broadcast record and still has to be checked and written with recordRegister().
export function loadRegister(version, root = ROOT) {
  const entry = readRecord(root).registers?.[version];
  if (entry && ADDRESS.test(entry.address ?? '')) return { address: entry.address, recorded: true };
  const run = join(root, 'broadcast', 'Deploy.s.sol', '11155111', 'run-latest.json');
  const hint = `No ${version} share register yet. Deploy it first: ${VERSIONS[version].deploy}`;
  if (!existsSync(run)) throw new Error(hint);
  // Only a creation that was mined successfully: a broadcast that stopped half-way lists
  // addresses that hold no code.
  const record = JSON.parse(readFileSync(run, 'utf8'));
  const mined = new Map((record.receipts ?? []).filter((r) => r.status === '0x1' && r.contractAddress).map((r) => [r.contractAddress.toLowerCase(), r]));
  const tx = (record.transactions ?? []).find((t) => t.transactionType === 'CREATE' && t.contractName === CONTRACT && mined.has(String(t.contractAddress).toLowerCase()));
  if (!tx) throw new Error(hint);
  const receipt = mined.get(tx.contractAddress.toLowerCase());
  return { address: tx.contractAddress, recorded: false, tx: tx.hash, block: Number(BigInt(receipt.blockNumber)) };
}

export function recordRegister(version, { address, tx, block }, root = ROOT, now = new Date()) {
  const file = join(root, 'deployments', 'sepolia.json');
  const d = readRecord(root);
  d.registers ??= {};
  d.registers[version] = { contract: CONTRACT, version: VERSIONS[version].label, address, deployedAt: now.toISOString().slice(0, 10), deploymentTx: tx, block };
  writeFileSync(file, `${JSON.stringify(d, null, 2)}\n`);
  return d;
}
