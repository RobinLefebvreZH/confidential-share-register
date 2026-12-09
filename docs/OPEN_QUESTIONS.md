# Open questions and bottlenecks

This list is meant to be read before each milestone. Items are removed only when answered with a source.

## Legal

- Is the Zama KMS a 'third party' within Art. 973d para. 2 no. 4 CO? The purposive reading says no, but no court has decided. The issuer bears the risk under Art. 973i CO.
- Which wording of the registration agreement best documents the KMS dependency and the fallback procedure? The CMTA model clauses are the starting point.
- Once the company becomes subject to disclosure of significant shareholdings, how do confidential balances coexist with notification duties?
- Art. 697j to 697m CO (list of beneficial owners) were repealed with effect from 1 October 2026 by the Federal Act on the Transparency of Legal Entities (LTPM). The paper now treats the new duties (Art. 4, 7 to 9 LTPM): the issuer, as observer of every registered balance, can identify holders above 25 % and report them. Automating that reconciliation remains open.

## Technical

- The pilot can run on v0.3.0, the audited commit, or on v1.0.0, which carries the fixes reviewed by OpenZeppelin (report of 9 July 2026). In both, CMTAT v3.3.0-rc1, the RuleEngine, OpenZeppelin Confidential Contracts and Zama's FHEVM were outside the audit's scope.
- **Zama's commercial patent licence** is needed before any commercial use, including a commercial mainnet deployment. Free for research and prototyping.
- The interface moved from the deprecated `@zama-fhe/relayer-sdk` 0.4.5 to `@zama-fhe/sdk` 3.9.2; the contracts are unchanged and Zama's Sepolia addresses are the same in both libraries. CMTAT-Confidential v0.3.0 was tested with the old library, so each version of the new SDK must be pinned and re-tested on Sepolia before it is used. The SDK changes quickly (3.0 to 3.9 in 2026).
- A transfer above the sender's balance moves zero instead of reverting, by design of ERC-7984. Holders must check balances after each transfer; the interface says so.
- Deploying the token costs much more gas on Sepolia since Glamsterdam (EIP-8037); the mainnet budget must be recalculated once it is scheduled there.
- Snapshots of encrypted balances (needed for general meetings and dividends) are not in the audited scope.
- The KMS relies on an honest majority of MPC nodes. What is the plan if it becomes unavailable for a long period?
- Transaction graphs stay public even when amounts are hidden.

## Common to all six projects

- **Audit before any real use.** Own code is small on purpose so that a Swiss audit stays affordable, but it has not been audited.
- **Legislation moves.** The legal texts in `LEGAL_BASIS.md` are dated. Re-check them on Fedlex and EUR-Lex before relying on them.
- **No personal data in this repository, ever,** including in tests, issues and pull requests.
- **Terms under Swiss law.** A choice of law and forum binds a person only if it was agreed. Publishing terms next to an open-source licence may not bind every user, in particular consumers and users domiciled in the EU or EFTA, where international conventions can apply. To be confirmed in the legal opinion of Phase 2.
- **Authorities.** No contact yet. Usual routes: an advance tax ruling requested in writing from the ESTV; the FDPIC for data protection questions; for Lex Koller, the authority designated by the canton where the property lies; FINMA's FinTech desk for licensing questions. Ideally through the law firm that writes the Phase 2 opinion.
- **Mainnet and licensing.** Running a pilot with third-party participants or assets can make the operator a financial intermediary under the AMLA or require a FINMA licence. The pilot stays on own test assets until this is clarified.
- **Attribution.** Apache-2.0 allows commercial reuse. It protects authorship through the NOTICE file, the ban on using the author's name for endorsement, and Swiss moral rights (Art. 9 URG). A clause forbidding sale outright would make the project no longer open source.
