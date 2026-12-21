# Digital Signature and Cryptography in Blockchain Technology (BCT)

A pure Node.js implementation of cryptographic digital signatures and a hash-linked blockchain, built specifically for college/university Blockchain Technology (BCT) courses.

No external dependencies are required — the project relies entirely on Node.js's built-in `crypto` module.

---

## 📌 Project Overview

In blockchain networks like Bitcoin and Ethereum, **Digital Signatures** and **Cryptographic Hashing** serve as the two foundational pillars of security before blocks are even chained together:
1. **Hashing (SHA-256)** guarantees **Data Integrity** — any modification to a message or block changes its fingerprint completely.
2. **Asymmetric Key Cryptography (ECDSA `secp256k1`)** guarantees **Authenticity** and **Non-Repudiation** — proving that a transaction was authorized by the owner of the private key without revealing the private key.

This project implements a mini-blockchain that generates real ECDSA key pairs, cryptographically signs every transaction, verifies signatures, chains blocks using SHA-256 hashes, and actively demonstrates defense against **Data Tampering** and **Signature Forgery** attacks.

---

## 🛠️ Architecture & File Breakdown

```
digital-signature-blockchain/
├── src/
│   ├── wallet.js       # ECDSA key pair generation, signing & verification logic
│   ├── transaction.js  # Transaction class with hashing, signing & validity check
│   ├── block.js        # Block class with SHA-256 hashing & transaction validation
│   └── blockchain.js   # Blockchain class with block creation, linkage & validation
├── demo.js             # Interactive console walkthrough script
├── package.json        # Node.js project manifest
└── README.md           # Project documentation & Viva Q&A guide
```

### 1. `src/wallet.js`
- **`generateKeyPair()`**: Generates an Elliptic Curve Digital Signature Algorithm (ECDSA) key pair using the **`secp256k1`** curve (the standard curve used in Bitcoin & Ethereum).
- **`sign(privateKeyPem, dataString)`**: Hashes `dataString` using SHA-256 and encrypts the digest with the sender's private key.
- **`verify(publicKeyPem, dataString, signatureHex)`**: Decrypts the signature using the sender's public key and verifies it against the SHA-256 digest of `dataString`.

### 2. `src/transaction.js`
- Represents an individual coin transfer (`fromPublicKey`, `toPublicKey`, `amount`, `timestamp`).
- **`calculateHash()`**: Computes SHA-256 of the transaction payload.
- **`sign(privateKeyPem)`**: Signs the transaction hash (ensures `fromPublicKey` matches `privateKeyPem`).
- **`isValid()`**: Returns `true` if signature matches `fromPublicKey` and transaction data (or if system reward).

### 3. `src/block.js`
- Represents a block storing an index, timestamp, list of `Transaction`s, `previousHash`, and its own `hash`.
- **`calculateHash()`**: SHA-256 digest of `index + timestamp + transactions + previousHash`.
- **`hasValidTransactions()`**: Ensures all transactions within the block pass digital signature verification.

### 4. `src/blockchain.js`
- Maintains the chain starting from a Genesis Block (`Block #0`).
- **`addBlock(transactions)`**: Verifies all transactions, links the new block to the latest block's hash, and appends it.
- **`validateChain()`**: Performs 3 security checks across the chain:
  1. Verifies all transaction signatures.
  2. Re-computes block hashes to verify header/body data integrity.
  3. Verifies previous hash links (`block[i].previousHash === block[i-1].hash`).

---

## 🚀 How to Run the Project

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended).

### Running the Demo
Execute the live narrated console demonstration:

```bash
node demo.js
```

Or using npm:
```bash
npm start
```

---

## 🧪 Security Demos Explained

The project includes two live attack simulations inside `demo.js`:

### 1. Data Tampering Attack Simulation (`Step 5`)
- **Attack Scenario**: An attacker directly modifies a transaction amount inside an existing block (e.g. changing 10 coins to 1000 coins).
- **Why It Fails**: 
  - Transaction hash changes $\rightarrow$ digital signature verification against original sender's public key returns `FALSE`.
  - Block SHA-256 hash recalculation fails to match stored hash $\rightarrow$ chain validation fails.

### 2. Signature Forgery Attack Simulation (`Step 6`)
- **Attack Scenario**: Mahesh attempts to transfer 50 coins from Rekha's wallet by signing a transaction claiming to be from Rekha's public key using Mahesh's private key.
- **Why It Fails**:
  - `sign()` checks that the private key matches `fromPublicKey`.
  - Even if forged manually, `wallet.verify()` attempts to verify the signature using Rekha's public key, which yields `FALSE` because only Rekha's private key can produce a signature valid for Rekha's public key.
  - `blockchain.addBlock()` rejects the transaction before it can enter a block.

---

## 🎓 Viva / Q&A Preparation Guide

When presenting this project to your professor, use these quick answers:

1. **Q: Why did you use `secp256k1` curve?**
   - *Answer*: `secp256k1` is the specific elliptic curve standard chosen by Satoshi Nakamoto for Bitcoin and later adopted by Ethereum. It provides 128-bit security with small 256-bit key sizes and efficient signature operations.

2. **Q: Why hash a transaction/block before signing or linking?**
   - *Answer*: Hashing converts data of any size into a fixed 256-bit digest. Signing a fixed 256-bit digest is computationally faster than signing raw data, while the avalanche effect of SHA-256 guarantees that modifying even 1 bit of data changes the hash completely.

3. **Q: What three security properties do digital signatures provide?**
   - *Answer*:
     - **Authenticity**: Proves transaction originated from the private key owner.
     - **Integrity**: Proves transaction data was not altered post-signing.
     - **Non-Repudiation**: Sender cannot deny authorizing the transaction.

4. **Q: Why use Node's built-in `crypto` module?**
   - *Answer*: Built-in modules ensure zero third-party dependency vulnerabilities, native performance via OpenSSL, and standard PEM key formats suitable for academic demonstration.
