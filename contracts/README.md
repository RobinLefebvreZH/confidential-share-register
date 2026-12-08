# Contracts

No custom token contract is written. The pilot deploys the **CMTAT-Confidential** library of the Capital Markets and Technology Association, unmodified, in one of two versions vendored side by side:

| Version | Commit | Status | Use |
|---|---|---|---|
| `v0.3.0` | `463087c` | The commit audited by OpenZeppelin ([report](https://www.openzeppelin.com/news/cmtat-confidential-audit)), findings open | Sepolia pilot of 3 December 2026; register of the 08 pilot. Foundry profile `default` |
| `v1.0.0` | `285ed93` | Audit fixes made and reviewed by OpenZeppelin (final report of 9 July 2026, in the vendor's `doc/audit/v1.0.0/`) | Recommended for anything new. Foundry profile `v1` |

Both are git submodules under `contracts/vendor/` (see `versions.json`). `npm run setup:contracts` fetches their own pinned dependencies, and `npm run build:contracts` compiles both with their own settings (solc 0.8.34, optimizer 200 runs, EVM prague): v0.3.0 into `out/`, v1.0.0 into `out-v1/` (`FOUNDRY_PROFILE=v1`). For v0.3.0 the runtime bytecode is identical to the vendor's own build, apart from the metadata hash.

In both versions the audit covered only CMTAT-Confidential's own contracts. CMTAT v3.3.0-rc1, the RuleEngine, OpenZeppelin Confidential Contracts and Zama's FHEVM were not in scope.

Deployment: `script/Deploy.s.sol`, Sepolia only, through `npm run deploy` (v0.3.0) or `npm run deploy:v1` (v1.0.0). The broadcaster becomes the admin (issuer) and the allowlist is switched on. Addresses of the Zama Protocol on Sepolia: https://docs.zama.org/protocol/protocol-apps/addresses/testnet/sepolia

Licence of the vendored code: MPL-2.0, used unmodified. It depends on Zama's `@fhevm/solidity` (BSD-3-Clause-Clear, no patent grant; commercial use needs Zama's patent licence).
