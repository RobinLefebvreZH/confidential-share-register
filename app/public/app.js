// Local interface for the confidential share register pilot. Values are rendered with textContent only.

const TOKEN = document.querySelector('meta[name="session-token"]').content;
let EXPLORER = 'https://sepolia.etherscan.io';
let holders = [];

async function api(path, body) {
  const res = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'X-Session-Token': TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

function el(tag, text, attrs = {}) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

const txLink = (hash) => el('a', `${hash.slice(0, 10)}…`, { href: `${EXPLORER}/tx/${hash}`, target: '_blank', rel: 'noopener noreferrer' });
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const nameOf = (address) => holders.find((h) => h.address === address)?.name ?? short(address);

function say(id, parts, kind = '') {
  const node = document.getElementById(id);
  node.replaceChildren(...parts.map((p) => (typeof p === 'string' ? document.createTextNode(p) : p)));
  node.className = `status ${kind}`;
}

function withTxs(prefix, txs) {
  const parts = [prefix];
  txs.forEach((t, i) => { parts.push(i ? ', ' : ' ', txLink(t)); });
  return parts;
}

async function busy(fn) {
  const all = document.querySelectorAll('button');
  all.forEach((b) => { b.disabled = true; });
  try { await fn(); } finally { all.forEach((b) => { b.disabled = false; }); }
}

async function renderPublic() {
  holders = await api('holders');
  const tbody = document.querySelector('#holder-table tbody');
  tbody.replaceChildren();
  for (const h of holders) {
    const tr = el('tr');
    const addr = el('td'); addr.append(el('code', short(h.address)));
    const handle = el('td');
    handle.append(el('code', /^0x0+$/.test(h.handle) ? 'none yet' : `${h.handle.slice(0, 14)}…`));
    tr.append(el('td', h.name), addr, el('td', h.registered ? (h.issuerObserves ? 'yes' : 'yes, issuer not observer') : 'no'), handle);
    const actions = el('td', undefined, { class: 'actions' });
    if (!h.registered || !h.issuerObserves) {
      const b = el('button', 'register');
      b.onclick = () => busy(async () => {
        say('public-status', [`Registering ${h.name}: allowlist, then issuer as observer…`]);
        try { const r = await api(`holders/${h.address}/register`, {}); say('public-status', withTxs(`${h.name} registered:`, r.txs), 'ok'); await renderPublic(); }
        catch (e) { say('public-status', [e.message], 'error'); }
      });
      actions.append(b);
    }
    const mine = el('button', 'my balance');
    mine.onclick = () => busy(async () => {
      say('public-status', [`Decrypting for ${h.name} only: its keystore signs the request, the Zama key management service answers…`]);
      try { const r = await api(`holders/${h.address}/balance`, {}); say('public-status', [`${h.name} sees its own entry: ${r.balance} shares.`], 'ok'); }
      catch (e) { say('public-status', [e.message], 'error'); }
    });
    actions.append(mine);
    tr.append(actions);
    tbody.append(tr);
  }
  for (const id of ['issue-to', 'from', 'to']) {
    const s = document.getElementById(id);
    const keep = s.value;
    s.replaceChildren(...holders.map((h) => el('option', h.name, { value: h.address })));
    if (keep) s.value = keep;
  }
  const to = document.getElementById('to');
  if (!to.dataset.set && holders[1]) { to.value = holders[1].address; to.dataset.set = '1'; }
}

async function renderStatements() {
  const list = await api('statements');
  const table = document.getElementById('statement-table');
  const tbody = table.querySelector('tbody');
  tbody.replaceChildren();
  table.hidden = list.length === 0;
  document.getElementById('no-statements').hidden = list.length > 0;
  for (const s of list) {
    const d = s.document;
    const tr = el('tr');
    const sha = el('td'); sha.append(el('code', `${s.sha256.slice(0, 16)}…`));
    tr.append(el('td', nameOf(holders.find((h) => h.address.toLowerCase() === d.holderAddress)?.address ?? d.holderAddress)), el('td', d.balance), el('td', d.asOfBlock), el('td', new Date(d.issuedAt).toLocaleString('de-CH')), sha);
    tbody.append(tr);
  }
}

document.getElementById('issue').onclick = () => busy(async () => {
  const to = document.getElementById('issue-to').value;
  const amount = document.getElementById('issue-amount').value;
  say('issuer-status', ['Encrypting the amount, then issuing…']);
  try {
    const r = await api('issue', { to, amount });
    if (r.blocked) say('issuer-status', [`Refused: ${r.blocked} Nothing was sent.`], 'error');
    else { say('issuer-status', [`${amount} shares issued to ${nameOf(to)}, amount encrypted on-chain:`, ' ', txLink(r.tx)], 'ok'); await renderPublic(); }
  } catch (e) { say('issuer-status', [e.message], 'error'); }
});

document.getElementById('read-register').onclick = () => busy(async () => {
  say('issuer-status', ['Decrypting the register for the issuer…']);
  try {
    const rows = await api('register-view', {});
    const table = document.getElementById('register-table');
    const tbody = table.querySelector('tbody');
    tbody.replaceChildren();
    for (const r of rows) {
      const tr = el('tr');
      const addr = el('td'); addr.append(el('code', short(r.address)));
      tr.append(el('td', r.name), addr, el('td', r.balance ?? 'not visible: register first'));
      const actions = el('td', undefined, { class: 'actions' });
      if (r.balance !== null) {
        const b = el('button', 'sign statement');
        b.onclick = () => busy(async () => {
          say('issuer-status', [`Signing a position statement for ${r.name}…`]);
          try { const s = await api(`holders/${r.address}/statement`, {}); say('issuer-status', [`Statement signed for ${r.name}: ${s.signed.document.balance} shares at block ${s.signed.document.asOfBlock}.`], 'ok'); await renderStatements(); }
          catch (e) { say('issuer-status', [e.message], 'error'); }
        });
        actions.append(b);
      }
      tr.append(actions);
      tbody.append(tr);
    }
    table.hidden = false;
    say('issuer-status', ['Register decrypted. Only this page shows the amounts; the chain still holds ciphertexts.'], 'ok');
  } catch (e) { say('issuer-status', [e.message], 'error'); }
});

document.getElementById('transfer').onclick = () => busy(async () => {
  const from = document.getElementById('from').value;
  const to = document.getElementById('to').value;
  const amount = document.getElementById('transfer-amount').value;
  say('holder-status', ['Encrypting the amount, then transferring…']);
  try {
    const r = await api('transfer', { from, to, amount });
    if (r.blocked) say('holder-status', [`Refused: ${r.blocked} Nothing was sent.`], 'error');
    else { say('holder-status', [`Transfer sent from ${nameOf(from)} to ${nameOf(to)}, amount encrypted:`, ' ', txLink(r.tx)], 'ok'); await renderPublic(); }
  } catch (e) { say('holder-status', [e.message], 'error'); }
});

const CONFIG = await api('config');
EXPLORER = CONFIG.explorer;
document.getElementById('register-version').textContent = `CMTAT-Confidential ${CONFIG.register.version}`;
await renderPublic();
await renderStatements();
