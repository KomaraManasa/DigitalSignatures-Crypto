/**
 * server.js
 * 
 * Web Server & REST API Backend for Digital Signature & Cryptography Blockchain.
 * Uses Node.js built-in `http`, `fs`, `path`, and `crypto` modules (Zero npm dependencies required!).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const wallet = require('./src/wallet');
const Transaction = require('./src/transaction');
const Blockchain = require('./src/blockchain');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Active Blockchain Instance
let activeBlockchain = new Blockchain();

// Key Storage for Demo Users
const wallets = {
  Rekha: wallet.generateKeyPair(),
  Mahesh: wallet.generateKeyPair()
};

/**
 * Helper to parse JSON request body.
 */
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

/**
 * MIME Types mapping.
 */
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // Helper response functions
  const sendJSON = (statusCode, data) => {
    res.writeHead(statusCode, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(data));
  };

  // CORS Pre-flight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  // API Endpoints
  if (pathname.startsWith('/api/')) {
    try {
      // 1. GET /api/wallets — return list of active wallets with public keys
      if (req.method === 'GET' && pathname === '/api/wallets') {
        const result = {};
        for (const [name, keys] of Object.entries(wallets)) {
          result[name] = {
            name,
            publicKey: keys.publicKey,
            shortPublicKey: wallet.shortenKey(keys.publicKey)
          };
        }
        return sendJSON(200, { success: true, wallets: result });
      }

      // 2. POST /api/wallet/generate — create a new wallet keypair
      if (req.method === 'POST' && pathname === '/api/wallet/generate') {
        const body = await getRequestBody(req);
        const name = body.name || `User_${Date.now().toString().slice(-4)}`;
        const keys = wallet.generateKeyPair();
        wallets[name] = keys;
        return sendJSON(200, {
          success: true,
          wallet: {
            name,
            publicKey: keys.publicKey,
            privateKey: keys.privateKey,
            shortPublicKey: wallet.shortenKey(keys.publicKey)
          }
        });
      }

      // 3. GET /api/blockchain — return full blockchain & validation status
      if (req.method === 'GET' && pathname === '/api/blockchain') {
        const validation = activeBlockchain.validateChain();
        return sendJSON(200, {
          success: true,
          validation,
          chain: activeBlockchain.chain
        });
      }

      // 4. POST /api/transaction/sign — calculate hash & sign transaction
      if (req.method === 'POST' && pathname === '/api/transaction/sign') {
        const body = await getRequestBody(req);
        const { senderName, recipientName, amount, signerName } = body;

        const senderKeys = wallets[senderName];
        const recipientKeys = wallets[recipientName];
        const signerKeys = wallets[signerName || senderName];

        if (!senderKeys || !recipientKeys || !signerKeys) {
          return sendJSON(400, { success: false, error: 'Invalid wallet selection' });
        }

        const tx = new Transaction(senderKeys.publicKey, recipientKeys.publicKey, Number(amount));
        const hash = tx.calculateHash();

        let signature = null;
        let isForged = false;
        let signError = null;

        try {
          tx.sign(signerKeys.privateKey);
          signature = tx.signature;
        } catch (err) {
          signError = err.message;
          // Attempt manual signing for forgery demo
          signature = wallet.sign(signerKeys.privateKey, hash);
          tx.signature = signature;
          isForged = true;
        }

        const isValid = tx.isValid();

        return sendJSON(200, {
          success: true,
          tx: {
            fromPublicKey: tx.fromPublicKey,
            toPublicKey: tx.toPublicKey,
            amount: tx.amount,
            timestamp: tx.timestamp,
            hash,
            signature,
            isValid,
            isForged,
            signError
          }
        });
      }

      // 5. POST /api/block/mine — sign transaction and mine a new block
      if (req.method === 'POST' && pathname === '/api/block/mine') {
        const body = await getRequestBody(req);
        const { senderName, recipientName, amount, signerName } = body;

        const senderKeys = wallets[senderName];
        const recipientKeys = wallets[recipientName];
        const signerKeys = wallets[signerName || senderName];

        if (!senderKeys || !recipientKeys || !signerKeys) {
          return sendJSON(400, { success: false, error: 'Invalid wallet selection' });
        }

        const tx = new Transaction(senderKeys.publicKey, recipientKeys.publicKey, Number(amount));
        try {
          tx.sign(signerKeys.privateKey);
        } catch (err) {
          // Manual sign if forced
          tx.signature = wallet.sign(signerKeys.privateKey, tx.calculateHash());
        }

        try {
          const newBlock = activeBlockchain.addBlock([tx]);
          const validation = activeBlockchain.validateChain();
          return sendJSON(200, {
            success: true,
            block: newBlock,
            validation,
            chain: activeBlockchain.chain
          });
        } catch (err) {
          return sendJSON(400, {
            success: false,
            error: err.message,
            validation: activeBlockchain.validateChain()
          });
        }
      }

      // 6. POST /api/tamper — mutate data of a block in the chain
      if (req.method === 'POST' && pathname === '/api/tamper') {
        const body = await getRequestBody(req);
        const { blockIndex, txIndex, newAmount } = body;

        if (blockIndex <= 0 || blockIndex >= activeBlockchain.chain.length) {
          return sendJSON(400, { success: false, error: 'Invalid block index (cannot tamper genesis block #0)' });
        }

        const targetBlock = activeBlockchain.chain[blockIndex];
        if (!targetBlock || !targetBlock.transactions[txIndex]) {
          return sendJSON(400, { success: false, error: 'Transaction not found in block' });
        }

        // Mutate amount directly
        targetBlock.transactions[txIndex].amount = Number(newAmount);

        const validation = activeBlockchain.validateChain();
        return sendJSON(200, {
          success: true,
          validation,
          chain: activeBlockchain.chain
        });
      }

      // 7. POST /api/reset — reset blockchain to fresh state
      if (req.method === 'POST' && pathname === '/api/reset') {
        activeBlockchain = new Blockchain();
        return sendJSON(200, {
          success: true,
          validation: activeBlockchain.validateChain(),
          chain: activeBlockchain.chain
        });
      }

      return sendJSON(404, { success: false, error: 'API endpoint not found' });
    } catch (err) {
      return sendJSON(500, { success: false, error: err.message });
    }
  }

  // Serve static files from /public
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'text/plain';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end('<h1>404 Not Found</h1>');
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${err.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`🚀 DIGITAL SIGNATURE & BLOCKCHAIN WEB APP IS READY!`);
  console.log(`🌐 Web UI URL: http://localhost:${PORT}`);
  console.log(`================================================================`);
});
