// The pilot's workflow, independent of the web layer.
// Issuer: register a holder (allowlist + issuer as balance observer), issue shares, read the
// register, sign position statements. Holder: read its own balance, transfer to another holder.
// Amounts never appear on-chain in clear: they are encrypted before sending and decrypted only
// for an account the token's access list allows.

import { firstInt } from './cast.js';
import { buildPositionStatement, signStatement } from '../registrar/src/statement.js';

const MAX_AMOUNT = 1_000_000_000n;

function amountOf(value) {
  if (!/^[1-9][0-9]{0,9}$/.test(String(value))) throw new Error('Amount: a whole number of shares, at least 1');
  const n = BigInt(value);
  if (n > MAX_AMOUNT) throw new Error('Amount too large for the pilot');
  return n;
}

const yes = (out) => String(out).trim() === 'true';

export class RegisterService {
  #cast; #fhe; #store; #token; #version; #issuer; #holders; #issuerInfo; #chainId;

  // issuer: { name, account, address }; holders: [{ name, account, address }]
  constructor({ cast, fhe, store, token, version = 'v0.3.0', issuer, holders, issuerInfo, chainId = 11155111 }) {
    this.#cast = cast;
    this.#fhe = fhe;
    this.#store = store;
    this.#token = token;
    this.#version = version;
    this.#issuer = issuer;
    this.#holders = holders;
    this.#issuerInfo = issuerInfo;
    this.#chainId = chainId;
  }

  // Which token this interface works on: shown in the interface and in every statement.
  registerInfo() {
    return { address: this.#token, version: this.#version };
  }

  #holder(address) {
    const h = this.#holders.find((x) => x.address.toLowerCase() === String(address).toLowerCase());
    if (!h) throw new Error('Unknown holder');
    return h;
  }

  async #handle(address) {
    return (await this.#cast.call(this.#token, 'confidentialBalanceOf(address)(bytes32)', [address])).trim();
  }

  // What anyone can read on-chain: registration and an encrypted handle, never an amount.
  async status() {
    const out = [];
    for (const h of this.#holders) {
      const registered = yes(await this.#cast.call(this.#token, 'isAllowlisted(address)(bool)', [h.address]));
      const observer = (await this.#cast.call(this.#token, 'roleObserver(address)(address)', [h.address])).trim();
      out.push({
        name: h.name,
        address: h.address,
        registered,
        issuerObserves: observer.toLowerCase() === this.#issuer.address.toLowerCase(),
        handle: await this.#handle(h.address),
      });
    }
    return out;
  }

  async register(address) {
    const h = this.#holder(address);
    const txs = [];
    if (!yes(await this.#cast.call(this.#token, 'isAllowlisted(address)(bool)', [h.address]))) {
      txs.push(await this.#cast.send(this.#issuer.account, this.#token, 'setAddressAllowlist(address,bool)', [h.address, true]));
    }
    const observer = (await this.#cast.call(this.#token, 'roleObserver(address)(address)', [h.address])).trim();
    if (observer.toLowerCase() !== this.#issuer.address.toLowerCase()) {
      txs.push(await this.#cast.send(this.#issuer.account, this.#token, 'setRoleObserver(address,address)', [h.address, this.#issuer.address]));
    }
    return { txs };
  }

  async issue(address, amount) {
    const h = this.#holder(address);
    const n = amountOf(amount);
    if (!yes(await this.#cast.call(this.#token, 'canReceive(address)(bool)', [h.address]))) {
      return { blocked: `${h.name} is not registered in the share register.` };
    }
    const { handle, proof } = await this.#fhe.encrypt64(this.#token, this.#issuer.address, n);
    return { tx: await this.#cast.send(this.#issuer.account, this.#token, 'mint(address,bytes32,bytes)', [h.address, handle, proof]) };
  }

  // A holder's encrypted transfer. If the balance is too low, ERC-7984 moves 0 instead of failing,
  // so that a failed transfer does not reveal the balance: check balances afterwards.
  async transfer(from, to, amount) {
    const a = this.#holder(from);
    const b = this.#holder(to);
    if (a.address === b.address) throw new Error('Choose two different holders');
    const n = amountOf(amount);
    if (!yes(await this.#cast.call(this.#token, 'canTransfer(address,address,uint256)(bool)', [a.address, b.address, 0]))) {
      return { blocked: 'Both holders must be registered in the share register.' };
    }
    const { handle, proof } = await this.#fhe.encrypt64(this.#token, a.address, n);
    return { tx: await this.#cast.send(a.account, this.#token, 'confidentialTransfer(address,bytes32,bytes)', [b.address, handle, proof]) };
  }

  // Art. 973d para. 2 no. 4 CO: the holder reads its own entry.
  async balanceAsHolder(address) {
    const h = this.#holder(address);
    const value = await this.#fhe.decrypt64(h.account, h.address, this.#token, await this.#handle(h.address));
    return { balance: value.toString() };
  }

  // The issuer reads the whole register, as role observer of each registered holder.
  async registerView() {
    const rows = [];
    for (const h of this.#holders) {
      const handle = await this.#handle(h.address);
      const observer = (await this.#cast.call(this.#token, 'roleObserver(address)(address)', [h.address])).trim();
      if (observer.toLowerCase() !== this.#issuer.address.toLowerCase()) {
        rows.push({ name: h.name, address: h.address, balance: null });
        continue;
      }
      const value = await this.#fhe.decrypt64(this.#issuer.account, this.#issuer.address, this.#token, handle);
      rows.push({ name: h.name, address: h.address, balance: value.toString() });
    }
    return rows;
  }

  // Signed position statement, the fallback if the key management service is unavailable.
  async statement(address) {
    const h = this.#holder(address);
    const handle = await this.#handle(h.address);
    const block = firstInt(await this.#cast.blockNumber());
    const balance = await this.#fhe.decrypt64(this.#issuer.account, this.#issuer.address, this.#token, handle);
    const { privateKey, publicKeyPem } = this.#store.signingKey();
    const document = buildPositionStatement({
      issuer: this.#issuerInfo,
      security: { name: 'Confidential Share Pilot', tokenAddress: this.#token, standard: `CMTAT-Confidential ${this.#version}` },
      holderAddress: h.address,
      balance: balance.toString(),
      asOfBlock: block.toString(),
      chainId: this.#chainId,
    });
    const signed = signStatement(document, privateKey);
    this.#store.saveStatement(signed);
    return { signed, publicKeyPem };
  }

  statements() {
    return this.#store.statements();
  }
}
