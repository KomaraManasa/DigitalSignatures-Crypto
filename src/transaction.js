/**
 * src/transaction.js
 * 
 * Transaction Class Module.
 * Represents an individual transfer of value on the blockchain.
 * Demonstrates Digital Signatures applied to transaction data.
 */

const crypto = require('crypto');
const wallet = require('./wallet');

class Transaction {
  /**
   * Constructs a new Transaction.
   * 
   * @param {string|null} fromPublicKey - Sender's public key PEM string (null for system/reward transactions).
   * @param {string} toPublicKey - Recipient's public key PEM string.
   * @param {number} amount - Amount being transferred.
   * @param {number} [timestamp] - Unix timestamp (defaults to Date.now()).
   */
  constructor(fromPublicKey, toPublicKey, amount, timestamp = Date.now()) {
    this.fromPublicKey = fromPublicKey;
    this.toPublicKey = toPublicKey;
    this.amount = amount;
    this.timestamp = timestamp;
    this.signature = null;
  }

  /**
   * Calculates the SHA-256 hash digest of the core transaction fields.
   * The signature will be created over this specific hash.
   * 
   * @returns {string} Hexadecimal SHA-256 digest of transaction payload.
   */
  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(
        (this.fromPublicKey || '') +
        (this.toPublicKey || '') +
        this.amount +
        this.timestamp
      )
      .digest('hex');
  }

  /**
   * Signs the transaction with the sender's private key.
   * 
   * @param {string} privateKeyPem - Sender's private key in PEM format.
   * @throws {Error} If attempting to sign a transaction without a sender public key or with an invalid key pair.
   */
  sign(privateKeyPem) {
    if (!this.fromPublicKey) {
      throw new Error('System/Mining reward transactions (fromPublicKey === null) do not require signing.');
    }

    // Verify that the privateKeyPem actually corresponds to fromPublicKey
    try {
      const derivedPublicKey = crypto
        .createPublicKey(privateKeyPem)
        .export({ type: 'spki', format: 'pem' });

      if (derivedPublicKey.trim() !== this.fromPublicKey.trim()) {
        throw new Error('Cannot sign transaction: Private key does not match fromPublicKey!');
      }
    } catch (err) {
      if (err.message.includes('Cannot sign transaction')) {
        throw err;
      }
      throw new Error(`Invalid private key provided for signing: ${err.message}`);
    }

    const hash = this.calculateHash();
    this.signature = wallet.sign(privateKeyPem, hash);
  }

  /**
   * Validates whether the transaction has a valid digital signature.
   * 
   * @returns {boolean} True if the signature matches fromPublicKey and current payload, false otherwise.
   */
  isValid() {
    // Reward / Genesis transactions originating from null address are valid by default
    if (this.fromPublicKey === null) {
      return true;
    }

    if (!this.signature || this.signature.length === 0) {
      return false;
    }

    // Recalculate transaction hash and verify against digital signature
    const hash = this.calculateHash();
    return wallet.verify(this.fromPublicKey, hash, this.signature);
  }
}

module.exports = Transaction;
