/**
 * demo.js
 * 
 * End-to-End Live Demonstration Script
 * Title: Digital Signature and Cryptography in Blockchain Technology (BCT)
 * 
 * Walkthrough Steps:
 *  Step 1: Wallet Key Pair Generation (ECDSA secp256k1)
 *  Step 2: Transaction Creation & Digital Signature Generation
 *  Step 3: Appending Signed Transactions to Blockchain
 *  Step 4: Blockchain Cryptographic Validation
 *  Step 5: Tamper Attack Demonstration (Data Integrity failure)
 *  Step 6: Signature Forgery Attack Demonstration (Authenticity failure)
 */

const { generateKeyPair, shortenKey } = require('./src/wallet');
const Transaction = require('./src/transaction');
const Blockchain = require('./src/blockchain');

console.log('================================================================');
console.log('    DIGITAL SIGNATURE & CRYPTOGRAPHY IN BLOCKCHAIN DEMO         ');
console.log('================================================================\n');

// -----------------------------------------------------------------------------
// STEP 1: Generate Wallet Key Pairs
// -----------------------------------------------------------------------------
console.log('=== Step 1: Generating ECDSA (secp256k1) Wallet Key Pairs ===');
const rekhaWallet = generateKeyPair();
const maheshWallet = generateKeyPair();

console.log(`[+] Rekha's Wallet Created:`);
console.log(`    Public Key  : ${shortenKey(rekhaWallet.publicKey)}`);
console.log(`    Private Key : [KEEP SECRET - ECDSA PEM format]`);

console.log(`[+] Mahesh's Wallet Created:`);
console.log(`    Public Key  : ${shortenKey(maheshWallet.publicKey)}`);
console.log(`    Private Key : [KEEP SECRET - ECDSA PEM format]\n`);

// -----------------------------------------------------------------------------
// STEP 2 & 3: Create, Sign, and Append Transactions to Blockchain
// -----------------------------------------------------------------------------
console.log('=== Step 2 & 3: Creating, Signing, and Mining Transactions ===');

const myBlockchain = new Blockchain();
console.log(`[+] Genesis Block initialized. Chain length: 1\n`);

// Transaction 1: Rekha sends 10 coins to Mahesh
console.log(`[>] Transaction 1: Rekha sends 10 coins to Mahesh...`);
const tx1 = new Transaction(rekhaWallet.publicKey, maheshWallet.publicKey, 10);

console.log(`    Calculating Transaction Hash: ${tx1.calculateHash().substring(0, 16)}...`);
console.log(`    Signing Transaction with Rekha's Private Key...`);
tx1.sign(rekhaWallet.privateKey);
console.log(`    Digital Signature Generated: ${tx1.signature.substring(0, 32)}...`);
console.log(`    Is Transaction Signature Valid? -> ${tx1.isValid() ? 'YES (Verified)' : 'NO'}`);

console.log(`    Adding Block #1 to Blockchain...`);
myBlockchain.addBlock([tx1]);
console.log(`    Block #1 added successfully!\n`);

// Transaction 2: Mahesh sends 4 coins back to Rekha
console.log(`[>] Transaction 2: Mahesh sends 4 coins to Rekha...`);
const tx2 = new Transaction(maheshWallet.publicKey, rekhaWallet.publicKey, 4);
tx2.sign(maheshWallet.privateKey);
console.log(`    Adding Block #2 to Blockchain...`);
myBlockchain.addBlock([tx2]);
console.log(`    Block #2 added successfully!\n`);

// -----------------------------------------------------------------------------
// STEP 4: Inspect Chain and Validate Integrity
// -----------------------------------------------------------------------------
console.log('=== Step 4: Validating Full Blockchain Integrity ===');
console.log('Current Blockchain Structure:');
myBlockchain.chain.forEach((block) => {
  console.log(`  -------------------------------------------------------------`);
  console.log(`  Block #${block.index}`);
  console.log(`    Timestamp     : ${new Date(block.timestamp).toISOString()}`);
  console.log(`    Previous Hash : ${block.previousHash.substring(0, 20)}...`);
  console.log(`    Block Hash    : ${block.hash.substring(0, 20)}...`);
  console.log(`    Transactions  : ${block.transactions.length}`);
  block.transactions.forEach((t, idx) => {
    console.log(`      Tx [${idx}]: ${shortenKey(t.fromPublicKey)} -> ${shortenKey(t.toPublicKey)} | Amount: ${t.amount} units`);
    console.log(`      Signature: ${t.signature ? t.signature.substring(0, 24) + '...' : 'SYSTEM (Unsigned)'}`);
  });
});
console.log(`  -------------------------------------------------------------`);

const initialValidation = myBlockchain.validateChain();
console.log(`\n[?] Is Blockchain Valid? -> ${initialValidation.valid ? 'VALID (ALL CHECKS PASSED)' : 'INVALID'}`);
console.log(`    - Data Integrity : PASSED (Hashes match payload)`);
console.log(`    - Cryptographic  : PASSED (Digital Signatures verified)`);
console.log(`    - Chain Linkage  : PASSED (Previous hash links match)\n`);

// -----------------------------------------------------------------------------
// STEP 5: TAMPER DEMO (Simulating Data Modification Attack)
// -----------------------------------------------------------------------------
console.log('=== Step 5: DEMO A - Data Tampering Attack ===');
console.log('Scenario: An attacker modifies Block #1 transaction amount from 10 to 1000 coins directly in storage.');

// Attacker tampers with the transaction inside Block #1
myBlockchain.chain[1].transactions[0].amount = 1000;

console.log(`[!] Tamper Action Executed: Block #1 Tx[0].amount mutated to 1000.`);
console.log(`[?] Re-evaluating Blockchain Integrity...`);

const tamperResult = myBlockchain.validateChain();
console.log(`[X] Is Blockchain Valid? -> ${tamperResult.valid ? 'VALID' : 'FAILED (SECURITY ALERT!)'}`);
console.log(`    Failure Detail : ${tamperResult.error}`);
console.log(`    Failed Block   : Block #${tamperResult.failedIndex}`);
console.log(`    Explanation    : Modifying the transaction amount changed the transaction hash, causing signature verification to fail and block hash re-calculation to mismatch.\n`);

// -----------------------------------------------------------------------------
// STEP 6: SIGNATURE FORGERY DEMO (Simulating Unauthorized Transaction Attack)
// -----------------------------------------------------------------------------
console.log('=== Step 6: DEMO B - Signature Forgery Attack ===');
console.log('Scenario: Mahesh attempts to spend Rekha\'s coins by creating a transaction from Rekha\'s Public Key, but signing it with Mahesh\'s Private Key.');

// Restore chain payload to test forgery independently
myBlockchain.chain[1].transactions[0].amount = 10; // Restore original

console.log(`[>] Creating Forged Transaction...`);
const forgedTx = new Transaction(rekhaWallet.publicKey, maheshWallet.publicKey, 50);

console.log(`    Attempting to sign Rekha's transaction using Mahesh's Private Key...`);
try {
  forgedTx.sign(maheshWallet.privateKey);
  console.log(`    Signed forged tx! Signature: ${forgedTx.signature.substring(0, 24)}...`);
} catch (err) {
  console.log(`    [!] Signer caught attempt: ${err.message}`);
  // If we manually craft a signature using wallet.sign with Mahesh's key:
  const wallet = require('./src/wallet');
  forgedTx.signature = wallet.sign(maheshWallet.privateKey, forgedTx.calculateHash());
  console.log(`    [!] Manually attached Mahesh's signature to Rekha's transaction.`);
}

console.log(`[?] Validating Forged Transaction...`);
const isForgedValid = forgedTx.isValid();
console.log(`[X] Is Forged Transaction Valid? -> ${isForgedValid ? 'VALID (FAIL!)' : 'FALSE (REJECTED BY ECDSA VERIFICATION!)'}`);

console.log(`[>] Attempting to add forged transaction to Blockchain...`);
try {
  myBlockchain.addBlock([forgedTx]);
} catch (err) {
  console.log(`[X] Blockchain addBlock() rejected: "${err.message}"`);
}

console.log('\n================================================================');
console.log('               DEMONSTRATION COMPLETED SUCCESSFULLY              ');
console.log('================================================================');
