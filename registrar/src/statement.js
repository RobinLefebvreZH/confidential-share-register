// Periodic signed position statement for a holder of a confidential ledger-based security.
//
// Purpose: a fallback for Art. 973d para. 2 no. 4 CO. If decryption through the key management
// service becomes unavailable, the holder still has a signed record of its entries from the issuer.
// The statement goes to the holder only. Only its SHA-256 digest may be anchored on-chain.

import { signDocument, verifyDocument, digest } from './signing.js';

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const UINT = /^(0|[1-9][0-9]*)$/;

export function buildPositionStatement({ issuer, security, holderAddress, balance, asOfBlock, chainId, issuedAt }) {
  if (!issuer?.name || !issuer?.uid) throw new TypeError('issuer.name and issuer.uid (Swiss UID) are required');
  if (!security?.tokenAddress || !ADDRESS.test(security.tokenAddress)) throw new TypeError('security.tokenAddress must be an EVM address');
  if (!ADDRESS.test(holderAddress ?? '')) throw new TypeError('holderAddress must be an EVM address');
  if (!UINT.test(String(balance))) throw new TypeError('balance must be a non-negative integer string (smallest unit)');
  if (!UINT.test(String(asOfBlock))) throw new TypeError('asOfBlock must be a non-negative integer string');
  if (!Number.isSafeInteger(chainId)) throw new TypeError('chainId must be an integer');
  return {
    type: 'position-statement',
    version: 1,
    issuer: { name: issuer.name, uid: issuer.uid },
    security: { name: security.name ?? null, isin: security.isin ?? null, standard: security.standard ?? null, tokenAddress: security.tokenAddress.toLowerCase(), chainId },
    holderAddress: holderAddress.toLowerCase(),
    balance: String(balance),
    asOfBlock: String(asOfBlock),
    issuedAt: (issuedAt ?? new Date()).toISOString(),
  };
}

export const signStatement = signDocument;
export const verifyStatement = verifyDocument;
export const statementDigest = digest;
