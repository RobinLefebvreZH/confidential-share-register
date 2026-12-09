# Confidential Share Register

Ledger-based securities register with selective visibility under Art. 973d CO, built on CMTAT-Confidential.

> **Status:** research prototype. Not audited. Synthetic data and test networks only. Nothing in this repository is legal, tax or investment advice.

## Why this exists

Swiss law lets a company issue its shares as ledger-based securities (Art. 973d CO). On a public blockchain, that register becomes visible to everyone, although a paper share register never was. This project shows that the law asks for transparency towards each holder about its own entries, not towards the world. It builds the register on CMTAT-Confidential, where balances are encrypted with fully homomorphic encryption, and adds the small off-chain service the issuer needs.

The design follows the working paper *Selective Visibility in Ledger-Based Securities Registers* by Robin Lefebvre, included in [docs/paper/](docs/paper/) as PDF and Word files, with the provisions it cites in full in French. It is an ongoing working paper, updated as regulation and technology evolve. It reports both Sepolia runs, on v0.3.0 and v1.0.0.

## Goal

A working proof of concept on Ethereum Sepolia, then a limited mainnet proof of concept once the audit and legal gates are passed. See [docs/PILOT.md](docs/PILOT.md).

## What is in this repository

- `contracts/vendor/`: CMTAT-Confidential v0.3.0 and v1.0.0, unmodified. No custom token contract is written. You choose the version (see [Choosing a version](#choosing-a-version)).
- `script/Deploy.s.sol`: deploys the allowlist variant of the chosen version on Sepolia with the vendor's own compiler settings and switches the allowlist on.
- `app/`: the local interface (`npm run ui` or `npm run ui:v1`): register holders, issue and transfer encrypted amounts, let each holder read its own entry, let the issuer read the register and sign position statements.
- `registrar/src/statement.js`: signed position statements for holders (Ed25519), the fallback if decryption through the Zama key management service is unavailable.
- `test/js/` and `registrar/test/`: tests with a simulated token and a simulated Zama client, synthetic data only.

## What is deliberately not here (yet)

- Any change to CMTAT-Confidential itself. The audited code is used as is: compiled with its own settings, our build matches the vendor's own build byte for byte, apart from the metadata hash.
- Reconciliation with the share register of Art. 686 CO and with the new transparency register for beneficial owners (next milestone).
- On-chain voting. Encrypted tallying is possible but unaudited in a securities context.

## Layout

```
contracts/vendor/     CMTAT-Confidential v0.3.0 and v1.0.0 (git submodules, unmodified)
script/Deploy.s.sol   Sepolia deployment of the allowlist variant (version set by the Foundry profile)
app/                  local interface: Zama encryption and decryption, calls through Foundry's cast
registrar/            signed position statements (own code, Apache-2.0)
test/js/              Node.js tests with a simulated token and Zama client
deployments/          deployed addresses, one per version (public data only)
docs/                 architecture, legal basis, sources, open questions
```

## Quick start

Requires Node.js 22 or later and [Foundry](https://getfoundry.sh) 1.10.1 or later.

```bash
git clone https://github.com/RobinLefebvreZH/confidential-share-register.git
cd confidential-share-register
npm run setup:contracts
npm run build:contracts
npm install
npm test
```

`npm run setup:contracts` fetches each vendored version's own pinned dependencies (its submodules and npm packages), so both compile exactly as their authors built them. `npm run build:contracts` compiles both versions, v0.3.0 into `out/` and v1.0.0 into `out-v1/`.

## Choosing a version

Two versions of CMTAT-Confidential can be used. Each one is a separate token with its own address; nothing is migrated from one to the other.

| | v0.3.0 | v1.0.0 |
|---|---|---|
| Commit | `463087c` | `285ed93` |
| Audit | The exact commit audited by OpenZeppelin (12 to 24 June 2026) | The fixes to that audit, reviewed by OpenZeppelin (final report of 9 July 2026) |
| Audit findings | The 8 findings (1 medium, 2 low, 5 notes) are not fixed in this version | 7 of 8 resolved according to the report; one low (supply disclosures) addressed by documentation as residual risk |
| OpenZeppelin Confidential Contracts | v0.4.1 | v0.5.1 |
| Sending from an account that never received tokens | Reverts | Moves zero, without an error |
| Deployed on Sepolia | Yes, used by the [08 pilot](https://github.com/RobinLefebvreZH/confidential-dividends) | When you run `npm run deploy:v1` |
| Deploy | `npm run deploy -- --account <name>` | `npm run deploy:v1 -- --account <name>` |
| Interface | `npm run ui` | `npm run ui:v1` |

Use **v1.0.0** for anything new: it carries the audit fixes. Keep **v0.3.0** to reproduce the pilot as recorded and to run the [08 pilot](https://github.com/RobinLefebvreZH/confidential-dividends), whose dividend contract is bound to the v0.3.0 register. In both versions the audit covered only the CMTAT-Confidential contracts: the underlying CMTAT library (v3.3.0-rc1, a release candidate), the RuleEngine, OpenZeppelin Confidential Contracts and Zama's FHEVM were not audited ([CMTAT-Confidential, Security](https://github.com/CMTA/CMTAT-Confidential#security)).

### Sepolia deployment

From an account that holds Sepolia ETH, its key in Foundry's encrypted keystore, never in `.env`:

```bash
npm run deploy -- --account <name>      # v0.3.0
npm run deploy:v1 -- --account <name>   # v1.0.0
```

The account becomes the token's admin, that is the issuer. The script prints the version and the address. For v1.0.0, the first `npm run ui:v1` reads the address from Foundry's broadcast record, checks on-chain that the token reports version 1.0.0, and writes it to `deployments/sepolia.json`; commit that file to keep the public record.

### Local interface

```bash
npm run ui      # v0.3.0 register
npm run ui:v1   # v1.0.0 register
```

The page shows which version it works on, and every signed statement names it. The terminal asks once for each keystore password (issuer, then holders; Enter reuses the previous one), checks that the issuer keystore is the token's admin, connects to the Zama relayer on Sepolia, then prints `http://127.0.0.1:8789`. From that page:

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
| CMTATConfidentialWhitelist, CMTAT-Confidential v0.3.0 | [0x8576b8659F0C7867DF012Bca40a78C0eE3242736](https://sepolia.etherscan.io/address/0x8576b8659F0C7867DF012Bca40a78C0eE3242736#code) |
| CMTATConfidentialWhitelist, CMTAT-Confidential v1.0.0 | [0x2dbFa639F5FcCEE4b3FD3208c7E03c0a3CCe2147](https://sepolia.etherscan.io/address/0x2dbFa639F5FcCEE4b3FD3208c7E03c0a3CCe2147#code) |

v0.3.0 deployed on 3 December 2026, allowlist switched on; v1.0.0 deployed on 8 December 2026. Details in [deployments/sepolia.json](deployments/sepolia.json). Test network only; no personal data is written to these contracts.

The source code of both contracts is verified on Etherscan: each link opens the **Contract** tab, where the published source can be read and compared with this repository.

## Known limitations

- **Zama's patent licence.** Zama's libraries are BSD-3-Clause-Clear, which grants no patent rights. Zama allows free use for development, research, prototyping and experimentation; commercial use needs Zama's commercial patent licence. This pilot is research on a test network.
- **Dependence on the Zama key management service.** Every decryption goes through it. If it is unavailable, holders cannot read their entries on-chain; the signed position statements are the fallback.
- **The transaction graph stays public.** Amounts are hidden, but who transfers to whom, and when, is visible.
- **A transfer above the balance moves zero instead of failing.** This hides the balance, but a holder must check balances after each transfer. In v1.0.0 this also applies to an account that never received tokens.
- **Two versions, two registers.** Shares issued on the v0.3.0 token do not appear on the v1.0.0 token. Moving a real register from one to the other would need a documented migration (burn and re-issue, with the holders informed), which this pilot does not provide.
- **Unaudited dependencies in both versions**, as set out in [Choosing a version](#choosing-a-version).
- **Zama's client library.** The interface uses `@zama-fhe/sdk` 3.9.2, the supported SDK, which replaced the deprecated `@zama-fhe/relayer-sdk` in December 2026 ([Zama SDK documentation](https://docs.zama.org/protocol/sdk)). The contracts did not change. Decryption permits are signed by the keystore through `cast`, kept in memory only and valid for one day; no usage data is sent to Zama's relayer (telemetry off).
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
