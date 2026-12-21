/**
 * src/wallet.js
 * 
 * Cryptographic Wallet Module for Blockchain Technology (BCT) Project.
 * Demonstrates Asymmetric Cryptography (Public/Private Key pairs) and Digital Signatures
 * using Node.js built-in `crypto` library.
 * 
 * Key Concepts Demonstrated:
 * 1. Asymmetric Key Pair Generation:
 *    - Uses Elliptic Curve Digital Signature Algorithm (ECDSA) on the `secp256k1` curve.
 *    - `secp256k1` is the exact standard curve used in Bitcoin and Ethereum.
 *    - Private Key: Kept secret by owner; used to sign transactions (proves identity/intent).
 *    - Public Key: Distributed freely; acts as wallet address; used by anyone to verify signatures.
 * 
 * 2. Digital Signing:
 *    - The data string (transaction details) is first hashed using SHA-256 to produce a fixed-length digest.
 *    - The hash digest is encrypted using the sender's Private Key.
 *    - Why hash before signing? Hashing reduces arbitrary-sized transaction data to a fixed length,
 *      making signature computation faster and cryptographically secure.
 * 
 * 3. Signature Verification:
 *    - Anyone with the sender's Public Key can decrypt the digital signature to obtain the original hash.
 *    - The verifier re-calculates the SHA-256 hash of the transaction data.
 *    - If both hashes match perfectly, it proves 3 critical properties:
 *      a) Authenticity: Only the owner of the private key could have created the signature.
 *      b) Integrity: The transaction data was not altered after signing.
 *      c) Non-Repudiation: The sender cannot deny originating the transaction.
 */

const crypto = require('crypto');

/**
 * Generate an ECDSA public/private key pair on the secp256k1 curve.
 * @returns {{ publicKey: string, privateKey: string }} Key pair formatted as PEM strings.
 */
function generateKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem'
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem'
    }
  });

  return { publicKey, privateKey };
}

/**
 * Signs arbitrary text data using a private key.
 * 
 * @param {string} privateKeyPem - The sender's private key in PEM format.
 * @param {string} dataString - The message or transaction payload hash digest string.
 * @returns {string} Hex-encoded digital signature.
 */
function sign(privateKeyPem, dataString) {
  const signer = crypto.createSign('SHA256');
  signer.update(dataString);
  signer.end();

  // Sign with the private key and return signature in hexadecimal string format
  const signatureHex = signer.sign(privateKeyPem, 'hex');
  return signatureHex;
}

/**
 * Verifies a signature against data and a public key.
 * 
 * @param {string} publicKeyPem - The sender's public key in PEM format.
 * @param {string} dataString - The original message or transaction payload data.
 * @param {string} signatureHex - The signature in hexadecimal string format.
 * @returns {boolean} True if the signature is valid; false if tampered or invalid key.
 */
function verify(publicKeyPem, dataString, signatureHex) {
  if (!signatureHex || !publicKeyPem) {
    return false;
  }

  try {
    const verifier = crypto.createVerify('SHA256');
    verifier.update(dataString);
    verifier.end();

    return verifier.verify(publicKeyPem, signatureHex, 'hex');
  } catch (err) {
    // If the key is malformed or invalid format, verification fails safely
    return false;
  }
}

/**
 * Helper utility to display shortened public key strings for clean console output.
 * @param {string} pem - Full PEM key string.
 * @returns {string} Clean compact single-line key representation.
 */
function shortenKey(pem) {
  if (!pem) return 'SYSTEM';
  const cleanStr = pem
    .replace(/-----BEGIN [A-Z ]+-----/, '')
    .replace(/-----END [A-Z ]+-----/, '')
    .replace(/\s+/g, '');
  return `${cleanStr.substring(0, 16)}...${cleanStr.substring(cleanStr.length - 8)}`;
}

module.exports = {
  generateKeyPair,
  sign,
  verify,
  shortenKey
};
