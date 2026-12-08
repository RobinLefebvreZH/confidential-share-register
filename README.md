# Confidential Share Register

Ledger-based securities register with selective visibility under Art. 973d CO, built on CMTAT-Confidential.

> **Status:** research prototype. Not audited. Synthetic data and test networks only. Nothing in this repository is legal, tax or investment advice.

## Why this exists

Swiss law lets a company issue its shares as ledger-based securities (Art. 973d CO). On a public blockchain, that register becomes visible to everyone, although a paper share register never was. This project shows that the law asks for transparency towards each holder about its own entries, not towards the world. It builds the register on CMTAT-Confidential, where balances are encrypted with fully homomorphic encryption, and adds the small off-chain service the issuer needs.

The design follows the working paper *Selective Visibility in Ledger-Based Securities Registers* by Robin Lefebvre (November 2026), included in [docs/paper/](docs/paper/) as PDF and Word files.

## Goal

A working proof of concept on Ethereum Sepolia, then a limited mainnet proof of concept once the audit and legal gates are passed. See [docs/PILOT.md](docs/PILOT.md).

## What is in this repository

- `contracts/vendor/`: the audited CMTAT-Confidential v0.3.0 (default) and v1.0.0 (kept for a later comparison), unmodified. No custom token contract is written.
- `script/Deploy.s.sol`: deploys the v0.3.0 allowlist variant on Sepolia with the audited compiler settings and switches the allowlist on.
- `app/`: the local interface (`npm run ui`): register holders, issue and transfer encrypted amounts, let each holder read its own entry, let the issuer read the register and sign position statements.
- `registrar/src/statement.js`: signed position statements for holders (Ed25519), the fallback if decryption through the Zama key management service is unavailable.
- `test/js/` and `registrar/test/`: tests with a simulated token and a simulated Zama client, synthetic data only.

## What is deliberately not here (yet)

- Any change to CMTAT-Confidential itself. The audited code is used as is: compiled with its own settings, our build matches the vendor's own build byte for byte, apart from the metadata hash.
- The v1.0.0 comparison on Sepolia. v1.0.0 stays vendored; its audit status is not confirmed.
- Reconciliation with the share register of Art. 686 CO and with the new transparency register for beneficial owners (next milestone).
- On-chain voting. Encrypted tallying is possible but unaudited in a securities context.

## Layout

```
contracts/vendor/     audited CMTAT-Confidential v0.3.0 and v1.0.0 (git submodules, unmodified)
script/Deploy.s.sol   Sepolia deployment of the v0.3.0 allowlist variant
app/                  local interface: Zama encryption and decryption, calls through Foundry's cast
registrar/            signed position statements (own code, Apache-2.0)
test/js/              Node.js tests with a simulated token and Zama client
deployments/          deployed addresses (public data only)
docs/                 architecture, legal basis, sources, open questions
```

## Quick start

Requires Node.js 22 or later and [Foundry](https://getfoundry.sh) 1.10.1 or later.

```bash
git clone https://github.com/RobinLefebvreZH/confidential-share-register.git
cd confidential-share-register
npm run setup:contracts
forge build
npm install
npm test
```

`npm run setup:contracts` fetches the vendored code's own pinned dependencies (its submodules and npm packages), so the audited contracts compile exactly as they were audited.

### Sepolia deployment

From an account that holds Sepolia ETH, its key in Foundry's encrypted keystore, never in `.env`:

```bash
forge script script/Deploy.s.sol --rpc-url sepolia --account <name> --broadcast --slow --skip-simulation --with-gas-price 100000 --priority-gas-price 10000
```

The account becomes the token's admin, that is the issuer. Record the printed address in `deployments/sepolia.json`.

### Local interface

```bash
npm run ui
```

The terminal asks once for each keystore password (issuer, then holders; Enter reuses the previous one), checks that the issuer keystore is the token's admin, connects to the Zama relayer on Sepolia, then prints `http://127.0.0.1:8789`. From that page:

1. **register** a holder: the issuer allowlists it and becomes the observer of its balance;
2. **issue** shares: the amount is encrypted on this computer, then minted;
3. **my balance**: the holder's keystore signs a decryption request and the Zama key management service returns the value to this page only;
4. **read the register**: the issuer decrypts every registered holder's balance, as their observer;
5. **transfer**: an encrypted amount from one holder to another;
6. **sign statement**: the issuer signs a holder's position (Ed25519), the fallback if the key management service is down.

## Configuration

Copy `.env.example` to `.env` if you need local settings. `.env` is ignored by git and must never contain a private key or any other secret value. See [SECURITY.md](SECURITY.md).

## Sepolia deployment

| Contract | Address |
|---|---|
| CMTATConfidentialWhitelist (CMTAT-Confidential v0.3.0) | [0x8576b8659F0C7867DF012Bca40a78C0eE3242736](https://sepolia.etherscan.io/address/0x8576b8659F0C7867DF012Bca40a78C0eE3242736) |

Deployed on 3 December 2026, allowlist switched on. Details in [deployments/sepolia.json](deployments/sepolia.json). Test network only; no personal data is written to this contract.

## Known limitations

- **Zama's patent licence.** Zama's libraries are BSD-3-Clause-Clear, which grants no patent rights. Zama allows free use for development, research, prototyping and experimentation; commercial use needs Zama's commercial patent licence. This pilot is research on a test network.
- **Dependence on the Zama key management service.** Every decryption goes through it. If it is unavailable, holders cannot read their entries on-chain; the signed position statements are the fallback.
- **The transaction graph stays public.** Amounts are hidden, but who transfers to whom, and when, is visible.
- **A transfer above the balance moves zero instead of failing.** This hides the balance, but a holder must check balances after each transfer.
- **Decryption grants cannot be withdrawn.** An observer who is removed keeps access to the values it could already read (finding of the OpenZeppelin audit).
- **The local interface keeps keystore passwords in owner-only temporary files while it runs**, deleted when it stops, and the registrar's Ed25519 key in `~/.local/share/confidential-share-register` (owner-only, excluded from Time Machine on macOS).

## Legal basis

Every provision below is reproduced **in full, in French and German**, with links to the official source, in [docs/LEGAL_BASIS.md](docs/LEGAL_BASIS.md).

| Provision | Why it matters here |
|---|---|
| Art. 973d para. 2 no. 4 CO | Each creditor must be able to view its own entries and check their integrity without a third party. The key management service is the delicate point; signed statements are the fallback. |
| Art. 973d para. 2 no. 3 CO | The registration agreement must document how the ledger works, including the confidentiality model and the KMS dependency. |
| Art. 973i CO | The issuer is liable if the ledger does not meet the requirements, unless it proves due diligence. Hence the care in design and documentation. |
| Art. 6, 7 and 8 FADP | Proportionality, privacy by design and data security favour a confidential register. |
| Art. 25 GDPR | Same principle for EU holders. |

## Documentation

- [Paper](docs/paper/): the working paper behind this project
- [Pilot plan](docs/PILOT.md): Sepolia, then mainnet, with gates
- [Architecture](docs/ARCHITECTURE.md): components, flows, trade-offs
- [Legal basis](docs/LEGAL_BASIS.md): full legal texts (FR/DE) with sources
- [Sources](docs/SOURCES.md): every reused component and reference, with links, versions and licences
- [Open questions](docs/OPEN_QUESTIONS.md): legal uncertainties and technical bottlenecks

## Licence and attribution

Code and documentation are licensed under the [Apache License 2.0](LICENSE). The working paper in `docs/paper/` is licensed under [CC BY-ND 4.0](docs/paper/LICENSE.md): it may be shared with attribution, but not altered. Keep the [NOTICE](NOTICE) file and credit the author in any copy or derivative work. [TERMS.md](TERMS.md) sets out the attribution rules, Swiss law and the jurisdiction of the courts of Zurich. Contact: robin.lefebvre.zh@gmail.com. Third-party components keep their own licences ([docs/SOURCES.md](docs/SOURCES.md)).

## Author

Robin Lefebvre, Zurich. [github.com/RobinLefebvreZH](https://github.com/RobinLefebvreZH)
