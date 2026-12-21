/**
 * src/block.js
 * 
 * Block Class Module.
 * Represents a single block in the blockchain data structure.
 * Contains index, timestamp, list of transactions, reference to previous block's hash, and its own hash.
 */

const crypto = require('crypto');

class Block {
  /**
   * Constructs a new Block.
   * 
   * @param {number} index - Position of block in the chain.
   * @param {number} timestamp - Creation Unix timestamp.
   * @param {Array} transactions - List of Transaction instances.
   * @param {string} previousHash - SHA-256 hash of previous block.
   */
  constructor(index, timestamp, transactions, previousHash = '') {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
  }

  /**
   * Calculates SHA-256 hash digest for this block's contents.
   * 
   * @returns {string} Hexadecimal hash representing this block.
   */
  calculateHash() {
    // Standardize transaction data for deterministic hash calculation
    const txsData = JSON.stringify(
      this.transactions.map((tx) => ({
        fromPublicKey: tx.fromPublicKey,
        toPublicKey: tx.toPublicKey,
        amount: tx.amount,
        timestamp: tx.timestamp,
        signature: tx.signature
      }))
    );

    return crypto
      .createHash('sha256')
      .update(
        this.index +
        this.timestamp +
        txsData +
        this.previousHash
      )
      .digest('hex');
  }

  /**
   * Validates all transactions within this block.
   * 
   * @returns {boolean} True if every transaction in the block has a valid signature.
   */
  hasValidTransactions() {
    for (const tx of this.transactions) {
      // Re-hydrate into Transaction instance if plain object (e.g. from JSON or tampering)
      if (typeof tx.isValid !== 'function') {
        return false;
      }
      if (!tx.isValid()) {
        return false;
      }
    }
    return true;
  }
}

module.exports = Block;
