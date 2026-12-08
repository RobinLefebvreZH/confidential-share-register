// Starts the local interface:  npm run ui
//
// 1. Reads .env (RPC URL, keystore names, issuer name), the CMTAT-Confidential version to use
//    (CMTAT_VERSION, default v0.3.0; `npm run ui:v1` sets v1.0.0) and its address in
//    deployments/sepolia.json.
// 2. Asks once for each keystore password, without echoing it (Enter reuses the previous one).
//    Passwords go to owner-only files in a private temporary folder, read by `cast`, deleted on exit.
// 3. Checks that the issuer keystore is the token's admin, connects to the Zama relayer on Sepolia,
//    then serves the interface on http://127.0.0.1:<UI_PORT>.

import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Cast } from './cast.js';
import { ZamaClient } from './fhe.js';
import { Store, defaultStateDir } from './store.js';
import { RegisterService } from './service.js';
import { createApp } from './server.js';
import { selectedVersion, loadRegister, recordRegister, VERSIONS } from './deployment.js';

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is missing in .env (see .env.example)`);
  return v;
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in a terminal: passwords are typed, never passed as arguments.'));
    stdin.setRawMode(true);
    stdout.write(question);
    stdin.resume();
    let value = '';
    const onData = (buf) => {
      for (const ch of buf.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (ch === '\u007f') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const version = selectedVersion();
const found = loadRegister(version);
const rpcUrl = need('SEPOLIA_RPC_URL');
const issuerAccount = need('ISSUER_ACCOUNT');
const holderAccounts = need('HOLDER_ACCOUNTS').split(',').map((s) => s.trim()).filter(Boolean);

const secretDir = mkdtempSync(join(tmpdir(), 'csr-'));
process.on('exit', () => rmSync(secretDir, { recursive: true, force: true }));
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(0));

const passwordFiles = {};
let previous = '';
for (const account of [issuerAccount, ...holderAccounts]) {
  const typed = await askHidden(`Keystore password for ${account}${previous ? ' (Enter = same as previous)' : ''}: `);
  previous = typed || previous;
  passwordFiles[account] = join(secretDir, account.replace(/[^A-Za-z0-9_-]/g, '_'));
  writeFileSync(passwordFiles[account], previous, { mode: 0o600 });
}

const cast = new Cast({ rpcUrl, passwordFiles });
// Zama's SDK refuses addresses that are not checksummed (EIP-55).
const token = await cast.checksum(found.address);
const onChain = (await cast.call(token, 'version()(string)')).trim().replace(/^"|"$/g, '');
if (onChain !== VERSIONS[version].onChain) throw new Error(`${token} reports CMTAT-Confidential ${onChain || 'no version'}, not ${version}. Check deployments/sepolia.json or deploy again: ${VERSIONS[version].deploy}`);
const addressOf = async (account) => cast.address(account).catch(() => { throw new Error(`Wrong password for ${account}, or no such keystore (cast wallet list).`); });
const issuerAddress = await addressOf(issuerAccount);
const ADMIN_ROLE = `0x${'0'.repeat(64)}`;
const isAdmin = (await cast.call(token, 'hasRole(bytes32,address)(bool)', [ADMIN_ROLE, issuerAddress])).trim() === 'true';
if (!isAdmin) throw new Error(`${issuerAccount} (${issuerAddress}) is not the admin of the token ${token}.`);
if (!found.recorded) {
  recordRegister(version, { address: token, tx: found.tx, block: found.block });
  console.log(`Recorded the ${version} share register ${token} in deployments/sepolia.json (commit it to keep the public record).`);
}
const holders = [];
for (const [i, account] of holderAccounts.entries()) {
  holders.push({ name: `Holder ${String.fromCharCode(65 + i)}`, account, address: await addressOf(account) });
}

console.log('Connecting to the Zama relayer on Sepolia...');
const fhe = await ZamaClient.create({ rpcUrl, cast });

const stateDir = defaultStateDir();
const store = new Store(stateDir);
if (process.platform === 'darwin') { try { execFileSync('tmutil', ['addexclusion', stateDir], { stdio: 'ignore' }); } catch { /* not fatal */ } }

const service = new RegisterService({
  cast, fhe, store, token, version,
  issuer: { name: 'Issuer', account: issuerAccount, address: issuerAddress },
  holders,
  issuerInfo: { name: process.env.ISSUER_NAME || 'Pilot issuer (synthetic)', uid: process.env.ISSUER_UID || 'CHE-000.000.000' },
});
const app = createApp({ service });
const port = await app.listen(Number(process.env.UI_PORT || 8789));
console.log(`\nConfidential Share Register pilot running on http://127.0.0.1:${port}`);
console.log(`Token ${token} (${VERSIONS[version].label})`);
console.log('Synthetic data only. Press Ctrl+C to stop.\n');
