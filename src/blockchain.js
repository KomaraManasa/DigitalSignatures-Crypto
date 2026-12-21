/**
 * src/blockchain.js
 * 
 * Blockchain Class Module.
 * Manages the immutable chain of blocks, handles block addition, and validates chain integrity.
 */

const Block = require('./block');
const Transaction = require('./transaction');

class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
  }

  /**
   * Generates the initial Genesis Block (Block #0) of the blockchain.
   * 
   * @returns {Block} The Genesis block.
   */
  createGenesisBlock() {
    const genesisTx = new Transaction(null, 'GENESIS_RECIPIENT', 0, 1700000000000);
    const genesisBlock = new Block(0, 1700000000000, [genesisTx], '0000000000000000000000000000000000000000000000000000000000000000');
    return genesisBlock;
  }

  /**
   * Returns the latest block added to the chain.
   * 
   * @returns {Block} The last block in the chain array.
   */
  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  /**
   * Adds a new block containing a list of signed transactions to the blockchain.
   * 
   * @param {Array<Transaction>} transactions - List of transactions to include in the block.
   * @returns {Block} The newly appended block.
   * @throws {Error} If any transaction inside the block has an invalid or missing signature.
   */
  addBlock(transactions) {
    // 1. Verify every transaction before appending to chain
    for (const tx of transactions) {
      if (!tx.isValid()) {
        throw new Error('Cannot add block: Block contains invalid or untrusted transaction!');
      }
    }

    const previousBlock = this.getLatestBlock();
    const newIndex = previousBlock.index + 1;
    const newBlock = new Block(newIndex, Date.now(), transactions, previousBlock.hash);
    
    this.chain.push(newBlock);
    return newBlock;
  }

  /**
   * Validates the cryptographic integrity of the entire blockchain.
   * Performs 3 key checks on every block from index 1 to the end:
   *  a) Checks if all transactions in the block are valid (signatures match sender public keys).
   *  b) Checks if the block's stored hash matches a freshly recalculated hash (detects block payload modification).
   *  c) Checks if block.previousHash matches the actual hash of the previous block (detects broken hash-chaining links).
   * 
   * @returns {{ valid: boolean, error?: string, failedIndex?: number }} Detailed integrity validation result.
   */
  validateChain() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Check 1: Are all transaction digital signatures valid?
      if (!currentBlock.hasValidTransactions()) {
        return {
          valid: false,
          error: `Block #${currentBlock.index} contains invalid or tampered transaction signatures.`,
          failedIndex: currentBlock.index
        };
      }

      // Check 2: Has the block content or header been altered?
      if (currentBlock.hash !== currentBlock.calculateHash()) {
        return {
          valid: false,
          error: `Block #${currentBlock.index} hash mismatch! Data tampered. Stored: ${currentBlock.hash.substring(0, 10)}..., Calculated: ${currentBlock.calculateHash().substring(0, 10)}...`,
          failedIndex: currentBlock.index
        };
      }

      // Check 3: Is the link to the previous block intact?
      if (currentBlock.previousHash !== previousBlock.hash) {
        return {
          valid: false,
          error: `Block #${currentBlock.index} previousHash link broken! Expected: ${previousBlock.hash.substring(0, 10)}..., Found: ${currentBlock.previousHash.substring(0, 10)}...`,
          failedIndex: currentBlock.index
        };
      }
    }

    return { valid: true };
  }

  /**
   * Quick helper boolean check for chain validity.
   * 
   * @returns {boolean} True if chain is valid, false otherwise.
   */
  isChainValid() {
    return this.validateChain().valid;
  }
}

module.exports = Blockchain;
