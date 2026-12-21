/**
 * public/app.js
 * 
 * Client-Side JavaScript Logic for Digital Signature Blockchain Explorer.
 * Interacts with Node.js REST API endpoints to render real-time cryptography state.
 */

let state = {
  wallets: {},
  chain: [],
  validation: { valid: true }
};

// DOM Element References
const dom = {
  chainStatusBadge: document.getElementById('chain-status-badge'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),
  alertBanner: document.getElementById('alert-banner'),
  alertTitle: document.getElementById('alert-title'),
  alertMessage: document.getElementById('alert-message'),
  btnResetChain: document.getElementById('btn-reset-chain'),

  walletList: document.getElementById('wallet-list'),
  newWalletName: document.getElementById('new-wallet-name'),
  btnCreateWallet: document.getElementById('btn-create-wallet'),

  txSender: document.getElementById('tx-sender'),
  txRecipient: document.getElementById('tx-recipient'),
  txAmount: document.getElementById('tx-amount'),
  txSigner: document.getElementById('tx-signer'),
  btnSignOnly: document.getElementById('btn-sign-only'),
  btnMineBlock: document.getElementById('btn-mine-block'),

  signatureInspector: document.getElementById('signature-inspector'),
  sigValidBadge: document.getElementById('sig-valid-badge'),
  sigHashDigest: document.getElementById('sig-hash-digest'),
  sigHexOutput: document.getElementById('sig-hex-output'),

  btnDemoTamper: document.getElementById('btn-demo-tamper'),
  btnDemoForgery: document.getElementById('btn-demo-forgery'),

  blocksContainer: document.getElementById('blocks-container'),
  metricBlockCount: document.getElementById('metric-block-count'),
  metricChainValid: document.getElementById('metric-chain-valid'),

  keyModal: document.getElementById('key-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalPublicKey: document.getElementById('modal-publicKey'),
  modalPrivateKey: document.getElementById('modal-privateKey'),
  btnCloseModal: document.getElementById('btn-close-modal')
};

// INITIALIZE APP
document.addEventListener('DOMContentLoaded', () => {
  fetchWallets();
  fetchBlockchain();

  // Event Listeners
  dom.btnCreateWallet.addEventListener('click', createWallet);
  dom.btnSignOnly.addEventListener('click', handleSignTransaction);
  dom.btnMineBlock.addEventListener('click', handleMineBlock);
  dom.btnResetChain.addEventListener('click', resetBlockchain);

  dom.btnDemoTamper.addEventListener('click', handleDemoTamper);
  dom.btnDemoForgery.addEventListener('click', handleDemoForgery);

  dom.btnCloseModal.addEventListener('click', () => dom.keyModal.classList.add('hidden'));
});

// API CALLS
async function fetchWallets() {
  try {
    const res = await fetch('/api/wallets');
    const data = await res.json();
    if (data.success) {
      state.wallets = data.wallets;
      renderWallets();
      populateDropdowns();
    }
  } catch (err) {
    console.error('Failed to fetch wallets:', err);
  }
}

async function fetchBlockchain() {
  try {
    const res = await fetch('/api/blockchain');
    const data = await res.json();
    if (data.success) {
      state.chain = data.chain;
      state.validation = data.validation;
      renderBlockchain();
      updateStatusBadge();
    }
  } catch (err) {
    console.error('Failed to fetch blockchain:', err);
  }
}

async function createWallet() {
  const name = dom.newWalletName.value.trim();
  if (!name) return alert('Please enter a wallet name!');

  try {
    const res = await fetch('/api/wallet/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await res.json();
    if (data.success) {
      dom.newWalletName.value = '';
      await fetchWallets();
    }
  } catch (err) {
    alert('Error creating wallet: ' + err.message);
  }
}

async function handleSignTransaction() {
  const senderName = dom.txSender.value;
  const recipientName = dom.txRecipient.value;
  const amount = dom.txAmount.value;
  const signerName = dom.txSigner.value;

  if (senderName === recipientName) {
    return alert('Sender and recipient cannot be the same wallet!');
  }

  try {
    const res = await fetch('/api/transaction/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderName, recipientName, amount, signerName })
    });
    const data = await res.json();

    if (data.success) {
      const tx = data.tx;
      dom.signatureInspector.classList.remove('hidden');
      dom.sigHashDigest.textContent = tx.hash;
      dom.sigHexOutput.textContent = tx.signature;

      if (tx.isValid) {
        dom.sigValidBadge.textContent = 'VALID SIGNATURE';
        dom.sigValidBadge.className = 'badge-valid';
      } else {
        dom.sigValidBadge.textContent = tx.isForged ? 'FORGERY REJECTED' : 'INVALID SIGNATURE';
        dom.sigValidBadge.className = 'badge-invalid';
      }
    }
  } catch (err) {
    alert('Signing failed: ' + err.message);
  }
}

async function handleMineBlock() {
  const senderName = dom.txSender.value;
  const recipientName = dom.txRecipient.value;
  const amount = dom.txAmount.value;
  const signerName = dom.txSigner.value;

  try {
    const res = await fetch('/api/block/mine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderName, recipientName, amount, signerName })
    });
    const data = await res.json();

    if (data.success) {
      dom.signatureInspector.classList.add('hidden');
      state.chain = data.chain;
      state.validation = data.validation;
      renderBlockchain();
      updateStatusBadge();
    } else {
      alert(`⚠️ Block Mine Rejected: ${data.error}`);
      state.validation = data.validation || { valid: false, error: data.error };
      updateStatusBadge();
    }
  } catch (err) {
    alert('Block creation error: ' + err.message);
  }
}

async function handleTamper(blockIndex, txIndex, newAmount) {
  try {
    const res = await fetch('/api/tamper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockIndex, txIndex, newAmount })
    });
    const data = await res.json();
    if (data.success) {
      state.chain = data.chain;
      state.validation = data.validation;
      renderBlockchain();
      updateStatusBadge();
    }
  } catch (err) {
    alert('Tamper error: ' + err.message);
  }
}

async function resetBlockchain() {
  try {
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      state.chain = data.chain;
      state.validation = data.validation;
      renderBlockchain();
      updateStatusBadge();
      dom.signatureInspector.classList.add('hidden');
    }
  } catch (err) {
    alert('Reset error: ' + err.message);
  }
}

// ATTACK DEMOS
async function handleDemoTamper() {
  if (state.chain.length < 2) {
    // Mine block 1 first if empty
    await fetch('/api/block/mine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderName: 'Rekha', recipientName: 'Mahesh', amount: 10, signerName: 'Rekha' })
    });
  }
  await handleTamper(1, 0, 1000);
}

async function handleDemoForgery() {
  dom.txSender.value = 'Rekha';
  dom.txRecipient.value = 'Mahesh';
  dom.txAmount.value = '50';
  dom.txSigner.value = 'Mahesh'; // Forged key!

  await handleSignTransaction();
}

// UI RENDERING HELPERS
function renderWallets() {
  dom.walletList.innerHTML = '';
  Object.values(state.wallets).forEach((w) => {
    const item = document.createElement('div');
    item.className = 'wallet-item';
    item.innerHTML = `
      <div class="wallet-info">
        <strong>👤 ${w.name} Wallet</strong>
        <code>Public Key: ${w.shortPublicKey}</code>
      </div>
      <button class="btn btn-secondary btn-sm" onclick="inspectKeys('${w.name}')">🔑 View Keys</button>
    `;
    dom.walletList.appendChild(item);
  });
}

function populateDropdowns() {
  const names = Object.keys(state.wallets);
  const populate = (elem, defaultVal) => {
    elem.innerHTML = '';
    names.forEach((n) => {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = `${n} (${state.wallets[n].shortPublicKey})`;
      if (n === defaultVal) opt.selected = true;
      elem.appendChild(opt);
    });
  };

  populate(dom.txSender, 'Rekha');
  populate(dom.txRecipient, 'Mahesh');
  populate(dom.txSigner, 'Rekha');
}

function renderBlockchain() {
  dom.blocksContainer.innerHTML = '';
  dom.metricBlockCount.textContent = state.chain.length;

  const failedIdx = state.validation.failedIndex;

  state.chain.forEach((block) => {
    const isFailedBlock = !state.validation.valid && (failedIdx === block.index || block.index >= failedIdx);
    const card = document.createElement('div');
    card.className = `block-card ${isFailedBlock ? 'invalid-block' : ''}`;

    const txsHtml = block.transactions.map((tx, idx) => `
      <div class="tx-box">
        <div><strong>Tx #${idx}:</strong> ${shorten(tx.fromPublicKey)} ➔ ${shorten(tx.toPublicKey)}</div>
        <div><strong>Amount:</strong> ${tx.amount} coins</div>
        <div style="font-size:10px; color:var(--text-secondary); word-break:break-all;">
          <strong>Signature:</strong> ${tx.signature ? tx.signature.substring(0, 18) + '...' : 'SYSTEM (Genesis)'}
        </div>
        ${block.index > 0 ? `
          <div class="tamper-control">
            <input type="number" value="${tx.amount}" id="input-tamper-${block.index}-${idx}" class="input-field">
            <button class="btn btn-warning btn-sm" onclick="execTamper(${block.index}, ${idx})">✏️ Tamper</button>
          </div>
        ` : ''}
      </div>
    `).join('');

    card.innerHTML = `
      <div class="block-card-header">
        <span class="block-index">Block #${block.index} ${block.index === 0 ? '(Genesis)' : ''}</span>
        <span class="block-time">${new Date(block.timestamp).toLocaleTimeString()}</span>
      </div>
      <div class="block-field">
        <label>Previous Hash Link:</label>
        <code>${block.previousHash.substring(0, 24)}...</code>
      </div>
      <div class="block-field">
        <label>Block Hash Digest (SHA-256):</label>
        <code>${block.hash.substring(0, 24)}...</code>
      </div>
      <div class="block-field">
        <label>Transactions (${block.transactions.length}):</label>
        ${txsHtml}
      </div>
    `;

    dom.blocksContainer.appendChild(card);
  });
}

function updateStatusBadge() {
  if (state.validation.valid) {
    dom.chainStatusBadge.className = 'chain-badge';
    dom.statusText.textContent = 'Chain Status: VALID';
    dom.metricChainValid.textContent = 'VALID';
    dom.metricChainValid.style.color = 'var(--accent-emerald)';
    dom.alertBanner.classList.add('hidden');
  } else {
    dom.chainStatusBadge.className = 'chain-badge invalid';
    dom.statusText.textContent = 'Chain Status: TAMPERED / INVALID';
    dom.metricChainValid.textContent = 'INVALID';
    dom.metricChainValid.style.color = 'var(--accent-rose)';

    dom.alertBanner.classList.remove('hidden');
    dom.alertTitle.textContent = `SECURITY BREAK AT BLOCK #${state.validation.failedIndex}!`;
    dom.alertMessage.textContent = state.validation.error;
  }
}

function inspectKeys(name) {
  const w = state.wallets[name];
  if (!w) return;
  dom.modalTitle.textContent = `${name}'s Keypair Inspection`;
  dom.modalPublicKey.value = w.publicKey;
  dom.modalPrivateKey.value = w.privateKey || '[Private Key stored securely in server instance]';
  dom.keyModal.classList.remove('hidden');
}

function execTamper(blockIndex, txIndex) {
  const input = document.getElementById(`input-tamper-${blockIndex}-${txIndex}`);
  if (!input) return;
  handleTamper(blockIndex, txIndex, input.value);
}

function shorten(pem) {
  if (!pem) return 'SYSTEM';
  const clean = pem.replace(/-----BEGIN [A-Z ]+-----/, '').replace(/-----END [A-Z ]+-----/, '').replace(/\s+/g, '');
  return clean.substring(0, 8) + '...';
}
