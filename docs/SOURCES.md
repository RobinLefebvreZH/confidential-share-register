# Sources

Only primary or highly reputable sources are used: official legal portals, regulators, standard bodies, the maintainers of audited open-source code, and recognised law or audit firms. Legal texts are listed separately, in full, in [LEGAL_BASIS.md](LEGAL_BASIS.md).

| Source | Role in this project | Link |
|---|---|---|
| CMTAT-Confidential v0.3.0 (commit 463087c) | Confidential security token on the Zama Protocol. MPL-2.0. Audited version | [https://github.com/CMTA/CMTAT-Confidential](https://github.com/CMTA/CMTAT-Confidential) |
| CMTAT-Confidential v1.0.0 (commit 285ed93) | Release with the audit fixes. MPL-2.0 | [https://github.com/CMTA/CMTAT-Confidential/tree/285ed93721dfbbc147932bd450aa057126e70e84](https://github.com/CMTA/CMTAT-Confidential/tree/285ed93721dfbbc147932bd450aa057126e70e84) |
| OpenZeppelin, final audit report (9 July 2026) | Audit of commit 463087c, fixes reviewed for v1.0.0 | [https://github.com/CMTA/CMTAT-Confidential/blob/285ed93721dfbbc147932bd450aa057126e70e84/doc/audit/v1.0.0/OpenZeppelin_Audit_Reportv1.0.0.pdf](https://github.com/CMTA/CMTAT-Confidential/blob/285ed93721dfbbc147932bd450aa057126e70e84/doc/audit/v1.0.0/OpenZeppelin_Audit_Reportv1.0.0.pdf) |
| OpenZeppelin, CMTAT-Confidential audit (21 July 2026) | Audit of commit 463087c | [https://www.openzeppelin.com/news/cmtat-confidential-audit](https://www.openzeppelin.com/news/cmtat-confidential-audit) |
| OpenZeppelin Confidential Contracts | ERC-7984 reference implementation | [https://github.com/OpenZeppelin/openzeppelin-confidential-contracts](https://github.com/OpenZeppelin/openzeppelin-confidential-contracts) |
| ERC-7984 | Confidential fungible token standard (draft) | [https://eips.ethereum.org/EIPS/eip-7984](https://eips.ethereum.org/EIPS/eip-7984) |
| Zama, CMTAT Confidential launch | Background on the CMTA and Zama collaboration | [https://www.zama.org/post/cmtat-confidential-launches-on-the-zama-protocol](https://www.zama.org/post/cmtat-confidential-launches-on-the-zama-protocol) |
| Zama Protocol documentation | Key management service and decryption model | [https://docs.zama.org/protocol](https://docs.zama.org/protocol) |
| RFC 8032 | Ed25519 signatures used for statements | [https://www.rfc-editor.org/rfc/rfc8032](https://www.rfc-editor.org/rfc/rfc8032) |
| Node.js crypto module | AES-256-GCM, SHA-256, Ed25519 and secure randomness, backed by OpenSSL; no third-party crypto code | [https://nodejs.org/api/crypto.html](https://nodejs.org/api/crypto.html) |
| @zama-fhe/sdk 3.9.2 (Zama) | Encryption of amounts and user decryption through the Zama relayer on Sepolia. Supported successor of `@zama-fhe/relayer-sdk`. BSD-3-Clause-Clear, no patent grant; free for research and prototyping, commercial use needs Zama's patent licence | [https://github.com/zama-ai/sdk](https://github.com/zama-ai/sdk) |
| @fhevm/sdk 0.13.9 (Zama) | FHE engine used inside `@zama-fhe/sdk`. BSD-3-Clause-Clear | [https://github.com/zama-ai/fhevm](https://github.com/zama-ai/fhevm) |
| ethers 6.16.0 | Read-only connection to Sepolia for the Zama SDK; it holds no key. MIT | [https://github.com/ethers-io/ethers.js](https://github.com/ethers-io/ethers.js) |
| Zama, licensing of its open-source software | Free use for development, research, prototyping and experimentation; commercial licence for commercial use | [https://www.zama.ai/post/open-source](https://www.zama.ai/post/open-source) |
| Zama Protocol, Sepolia addresses | Official list of Zama contracts on Sepolia | [https://docs.zama.org/protocol/protocol-apps/addresses/testnet/sepolia](https://docs.zama.org/protocol/protocol-apps/addresses/testnet/sepolia) |
| forge-std v1.17.0 and Foundry | Deployment script. MIT or Apache-2.0 | [https://github.com/foundry-rs/forge-std](https://github.com/foundry-rs/forge-std) |
| Fedlex | Official publication platform of Swiss federal law; source of every Swiss legal text | [https://www.fedlex.admin.ch/](https://www.fedlex.admin.ch/) |
| EUR-Lex | Official portal of EU law; source of every EU legal text | [https://eur-lex.europa.eu/](https://eur-lex.europa.eu/) |
| Apache License 2.0 | Licence of this repository | [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Developer Certificate of Origin | Sign-off rule for contributions | [https://developercertificate.org/](https://developercertificate.org/) |
| Gitleaks | Secret scanning in CI (MIT licence) | [https://github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) |
| EDPB Guidelines 02/2025 on blockchain, v2.0 (7 July 2026) | Benchmark for keeping personal data off-chain | [https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf](https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf) |

## Licence compatibility

Own code is Apache-2.0. CMTA libraries are MPL-2.0 (file-level copyleft): they are used unmodified as dependencies. If one of their files is ever modified, that file stays under MPL-2.0 and its source must be published. MIT and Apache-2.0 dependencies are compatible as they are.

All links were checked on 2 December 2026.
