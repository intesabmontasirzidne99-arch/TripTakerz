// TripTakerz — Passport & Visa Tracker (Team-ready)
const LS_KEY = 'tv-tracker-cases-v2';
const THEME_KEY = 'tt-theme';
const API_BASE = window.API_BASE_URL || null;

// ---------- Theme ----------
const themeChk = document.getElementById('themeChk');
const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
if (themeChk) themeChk.checked = (savedTheme === 'dark');
themeChk?.addEventListener('change', () => {
  const t = themeChk.checked ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem(THEME_KEY, t);
});

// ---------- Mode (Local / Team) ----------
const modeSelect = document.getElementById('modeSelect');
const apiBaseInput = document.getElementById('apiBaseInput');
const saveServerBtn = document.getElementById('saveServerBtn');
const currentMode = localStorage.getItem('TT_MODE') || (API_BASE ? 'team' : 'local');
modeSelect.value = currentMode;
apiBaseInput.value = localStorage.getItem('API_BASE_URL') || (API_BASE || '');

saveServerBtn.addEventListener('click', () => {
  const url = apiBaseInput.value.trim();
  if (!/^https?:\/\//.test(url)) { alert('Please enter a valid http(s) URL'); return; }
  localStorage.setItem('API_BASE_URL', url);
  localStorage.setItem('TT_MODE', 'team');
  location.reload();
});
modeSelect.addEventListener('change', (e) => {
  const v = e.target.value;
  localStorage.setItem('TT_MODE', v);
  if (v === 'local') localStorage.removeItem('API_BASE_URL');
  location.reload();
});

// ---------- Storage Layer ----------
const http = {
  async getCases() {
    const base = localStorage.getItem('API_BASE_URL') || API_BASE;
    const res = await fetch(`${base}/api/cases`);
    if (!res.ok) throw new Error('Failed to fetch cases from server.');
    return await res.json();
  },
  async upsertCase(payload) {
    const base = localStorage.getItem('API_BASE_URL') || API_BASE;
    const isUpdate = Boolean(payload.clientId && (await this.getCases()).some(c => c.clientId === payload.clientId));
    const url = isUpdate ? `${base}/api/cases/${encodeURIComponent(payload.clientId)}` : `${base}/api/cases`;
    const method = isUpdate ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    if (!res.ok) throw new Error('Save failed');
    return await res.json();
  },
  async deleteCase(id) {
    const base = localStorage.getItem('API_BASE_URL') || API_BASE;
    const res = await fetch(`${base}/api/cases/${encodeURIComponent(id)}`, { method:'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    return true;
  }
};

const local = {
  getCases() {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  },
  setCases(cases) {
    localStorage.setItem(LS_KEY, JSON.stringify(cases));
  },
  async upsertCase(payload) {
    let cases = local.getCases();
    const idx = cases.findIndex(c => c.clientId === payload.clientId);
    if (idx > -1) cases[idx] = {...cases[idx], ...payload};
    else cases.unshift({...payload, createdAt: new Date().toISOString()});
    local.setCases(cases);
    return payload;
  },
  async deleteCase(id) {
    let cases = local.getCases().filter(c => c.clientId !== id);
    local.setCases(cases);
    return true;
  }
};

const store = (currentMode === 'team') ? http : local;

// ---------- UI helpers ----------
function uid() {return 'CL-' + new Date().toISOString().slice(0,10).replaceAll('-','') + '-' + Math.random().toString(36).slice(2,6).toUpperCase()}
function badge(stage){ const map = {'Received Receipt':'b-blue','Documents Verified':'b-blue','Submitted to Embassy':'b-amber','In Process':'b-amber','Approved':'b-green','Rejected':'b-red','Delivered':'b-green',}; const cls = map[stage]||'b-blue'; return `<span class="badge ${cls}">${stage}</span>` }
function companyBlock(){ return `<div class="r-head"><img alt="TripTakerz Logo" src='./assets/logo.svg' /><div class="r-meta"><strong>TripTakerz</strong><br/>57, Jinnat Plaza, Madani Avenue, 100 Feet Road, Vatara, Dhaka, Bangladesh<br/>Phone: 09647-662266 • WhatsApp: 01825-998899 • Email: info@triptakerz.com • Web: triptakerz.com</div></div>`; }
function legalBlock(){ return `<div class="terms"><h4>Responsibility &amp; Liability</h4><p>The Company acknowledges receipt of the Client's passport and will take reasonable care of it while in custody.</p><p>In case of loss or damage of the passport while in possession of the Company, the Company shall assist in arranging a replacement as per regulations.</p><p>The passport will be returned to the Client after completion of visa processing. The Client shall acknowledge receipt upon collection.</p><h4>General Terms</h4><p>The Company shall not be liable for delays, refusals, or decisions made by the Embassy/Consulate.</p><p>All rights are reserved by the Company as per this Agreement.</p></div>`; }
function qrDataUrl(text){ try{ return MinQR(text);}catch(e){ return ''; } }
function makeKVPairs(obj){ return Object.entries(obj).map(([k,v])=>`<div class="kv"><div><strong>${k}</strong></div><div>${v||'-'}</div></div>`).join(''); }
function money(n){ n = parseFloat(n||0)||0; return 'BDT ' + n.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2}); }

function toast(msg){ 
  const el = document.createElement('div'); 
  el.textContent = msg; 
  Object.assign(el.style,{position:'fixed',bottom:'20px',left:'50%',transform:'translateX(-50%)',background:'var(--surface)',border:'1px solid var(--border)',padding:'10px 14px',borderRadius:'12px',boxShadow:'var(--shadow)',zIndex:9999});
  document.body.appendChild(el);
  setTimeout(()=>{ el.remove(); }, 1800);
}

// ---------- Form & Table ----------
const form = document.getElementById('clientForm');
const resetBtn = document.getElementById('resetBtn');
const q = document.getElementById('q');
const stageFilter = document.getElementById('stageFilter');
const sortSelect = document.getElementById('sortSelect');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const clearBtn = document.getElementById('clearBtn');
const tbody = document.querySelector('#casesTable tbody');
const summary = document.getElementById('casesSummary');

resetBtn.addEventListener('click', () => form.reset());

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if(!data.fullName || !data.passportNo){ alert('Full Name and Passport No. are required.'); return; }
  if(!data.clientId) data.clientId = uid();
  try {
    await store.upsertCase(data);
    toast('Saved');
    renderTable();
  } catch (err) {
    alert(err.message);
  }
});

q.addEventListener('input', renderTable);
stageFilter.addEventListener('change', renderTable);
sortSelect.addEventListener('change', renderTable);

function rowHTML(c){
  return `<tr>
    <td><strong>${c.fullName||''}</strong><br><small class="muted">${c.clientId||''}</small><br>${c.email?`<a href="mailto:${c.email}" style="font-size:12px;color:var(--brand)">${c.email}</a>`:''}</td>
    <td>${c.passportNo||''}<br><small class="muted">Exp: ${c.passportExpiry||'-'}</small></td>
    <td>${c.visaCountry||''} • ${c.visaType||''}</td>
    <td>${badge(c.stage||'')}</td>
    <td>${c.agent||''}</td>
    <td class="no-print">
      <div class="actions">
        <button class="btn" data-act="edit" data-id="${c.clientId}">✏️ Edit</button>
        <button class="btn" data-act="r" data-id="${c.clientId}">🧾 Receipt PDF</button>
        <button class="btn" data-act="v" data-id="${c.clientId}">📄 Visa Summary PDF</button>
        <button class="btn" data-act="i" data-id="${c.clientId}">🧮 Invoice PDF</button>
        <button class="btn btn-danger" data-act="del" data-id="${c.clientId}">Delete</button>
      </div>
    </td>
  </tr>`;
}

tbody.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]'); if(!b) return;
  const id = b.dataset.id;
  const act = b.dataset.act;
  const cases = await getAllCases();
  const c = cases.find(x => x.clientId === id); if(!c) return;
  if (act === 'edit') fillForm(c);
  if (act === 'del') delCase(id);
  if (act === 'r') printReceipt(c);
  if (act === 'v') printVisa(c);
  if (act === 'i') printInvoice(c);
});

function fillForm(c){
  const fields = ['fullName','clientId','phone','email','passportNo','passportExpiry','visaCountry','visaType','receiptNo','receivedDate','stage','agent','notes','reminderDate','invoiceNo','invoiceDate','feeVisa','feeService','feeOther','discount'];
  fields.forEach(k => { if(form[k]) form[k].value = c[k] || ''; });
  window.scrollTo({top:0,behavior:'smooth'});
}

async function delCase(id){
  if(!confirm('Delete this case?')) return;
  try {
    await store.deleteCase(id);
    toast('Deleted');
    renderTable();
  } catch (err) { alert(err.message); }
}

async function getAllCases(){
  if (currentMode === 'team') {
    try { return await http.getCases(); } catch { return []; }
  }
  return local.getCases();
}

function sortCases(arr, criterion){
  const [key, dir] = criterion.split('_');
  const mul = dir === 'asc' ? 1 : -1;
  return [...arr].sort((a,b)=>{
    if (key === 'createdAt') return (new Date(a.createdAt||0)-new Date(b.createdAt||0))*mul;
    if (key === 'name') return (a.fullName||'').localeCompare(b.fullName||'')*mul;
    return 0;
  });
}

async function renderTable(){
  const cases = sortCases(
    (await getAllCases()).filter(c=>{
      const f = (q.value||'').toLowerCase();
      const s = stageFilter.value;
      const okQ = !f || JSON.stringify(c).toLowerCase().includes(f);
      const okS = !s || c.stage===s;
      return okQ && okS;
    }),
    sortSelect.value
  );
  tbody.innerHTML = cases.map(rowHTML).join('');
  summary.textContent = `${cases.length} case(s)`;
}

// ---------- Export / Import / Clear ----------
exportBtn.addEventListener('click', async () => {
  const headers = ['Client ID','Full Name','Phone','Email','Passport No.','Passport Expiry','Visa Country','Visa Type','Stage','Agent','Receipt No.','Received Date','Reminder Date','Invoice No.','Invoice Date','Visa Fee','Service Charge','Other Fee','Discount','Notes'];
  const cases = await getAllCases();
  const rows = cases.map(c => [c.clientId||'',c.fullName||'',c.phone||'',c.email||'',c.passportNo||'',c.passportExpiry||'',c.visaCountry||'',c.visaType||'',c.stage||'',c.agent||'',c.receiptNo||'',c.receivedDate||'',c.reminderDate||'',c.invoiceNo||'',c.invoiceDate||'',c.feeVisa||'',c.feeService||'',c.feeOther||'',c.discount||'',(c.notes||'').replace(/\n/g,' ')]);
  const csv = [headers].concat(rows).map(r=>r.map(x=>`"${(x||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download='TripTakerz-Cases.csv'; a.click();
});

importBtn.addEventListener('click', async () => {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = 'application/json';
  i.onchange = async () => {
    const file = i.files?.[0]; if(!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) { alert('Invalid JSON format.'); return; }
      if (currentMode === 'team') {
        // bulk upsert
        for (const c of data) await http.upsertCase(c);
      } else {
        localStorage.setItem(LS_KEY, JSON.stringify(data));
      }
      toast('Imported');
      renderTable();
    } catch (err) { alert('Failed to import JSON.'); }
  };
  i.click();
});

clearBtn.addEventListener('click', async () => {
  if(!confirm('This will remove ALL cases in the current mode. Continue?')) return;
  if (currentMode === 'team') {
    const cases = await http.getCases();
    for (const c of cases) await http.deleteCase(c.clientId);
  } else {
    localStorage.removeItem(LS_KEY);
  }
  renderTable();
});

// ---------- Printing ----------
function printSection(html){ const el = document.getElementById('print-area'); el.innerHTML = html; window.print(); setTimeout(()=>{ el.innerHTML=''; }, 300); }

function printReceipt(c){ const today = new Date().toLocaleString(); const qr = qrDataUrl(c.clientId||''); const html = `
  <div class="receipt">
    <div class="qr">${ qr ? `<img alt='QR' src='${qr}'/>` : '' }</div>
    <div class="title"><div style="font-size:18px;font-weight:700">Passport Receiving Receipt</div><div style="font-size:12px;color:#334155">Generated: ${today}</div></div>
    <div class="hr"></div>
    ${companyBlock()}
    <div class="hr"></div>
    <div class="section-title">Client &amp; Passport Details</div>
    ${makeKVPairs({ 'Client Name': c.fullName, 'Client ID': c.clientId, 'Phone': c.phone, 'Email': c.email, 'Passport No.': c.passportNo, 'Passport Expiry': c.passportExpiry, 'Receipt No.': c.receiptNo, 'Received Date': c.receivedDate, 'Assigned Agent': c.agent, 'Current Stage': c.stage })}
    <div class="hr"></div>
    <div class="section-title">Notes</div>
    <p style="margin:6px 0 0 0">${c.notes||'-'}</p>
    <div class="sign-row">
      <div>Client Acknowledgement:</div><div class="sign-line"></div>
      <div>Agent Signature:</div><div class="sign-line"></div>
      <div class="seal-box">Company Seal</div>
    </div>
    <div class="hr"></div>
    ${legalBlock()}
  </div>`; printSection(html); }

function printVisa(c){ const today = new Date().toLocaleString(); const qr = qrDataUrl(c.clientId||''); const html = `
  <div class="receipt">
    <div class="qr">${ qr ? `<img alt='QR' src='${qr}'/>` : '' }</div>
    <div class="title"><div style="font-size:18px;font-weight:700">Visa Processing Summary</div><div style="font-size:12px;color:#334155">Generated: ${today}</div></div>
    <div class="hr"></div>
    ${companyBlock()}
    <div class="hr"></div>
    <div class="section-title">Visa Details</div>
    ${makeKVPairs({ 'Client Name': c.fullName, 'Client ID': c.clientId, 'Visa Country': c.visaCountry, 'Visa Type': c.visaType, 'Stage': c.stage, 'Passport No.': c.passportNo, 'Submitted/Received Date': c.receivedDate, 'Responsible Agent': c.agent, 'Reminder': c.reminderDate })}
    <div class="hr"></div>
    <div class="section-title">Internal Notes</div>
    <p style="margin:6px 0 0 0">${c.notes||'-'}</p>
    <div class="hr"></div>
    ${legalBlock()}
  </div>`; printSection(html); }

function printInvoice(c){ 
  const today = new Date().toLocaleDateString();
  const qr = qrDataUrl(c.clientId||''); 
  const visa = parseFloat(c.feeVisa||0)||0, svc = parseFloat(c.feeService||0)||0, oth = parseFloat(c.feeOther||0)||0, disc = parseFloat(c.discount||0)||0;
  const subtotal = visa + svc + oth; const total = Math.max(0, subtotal - disc);

  const items = [
    ['Visa Fee', visa],
    ['Service Charge', svc],
    ['Urgent/Other Fee', oth],
  ].filter(x=>x[1]>0);

  const rows = items.map(([label,val])=>`<tr><td>${label}</td><td style="text-align:right">${money(val)}</td></tr>`).join('') || '<tr><td>Service Package</td><td style="text-align:right">BDT 0.00</td></tr>';

  const html = `
    <div class="receipt">
      <div class="qr">${ qr ? `<img alt='QR' src='${qr}'/>` : '' }</div>
      <div class="title"><div style="font-size:18px;font-weight:700">Invoice</div><div style="font-size:12px;color:#334155">Date: ${today}</div></div>
      <div class="hr"></div>
      ${companyBlock()}
      <div class="hr"></div>
      <div class="section-title">Bill To</div>
      ${makeKVPairs({ 'Client Name': c.fullName, 'Client ID': c.clientId, 'Phone': c.phone, 'Email': c.email, 'Passport No.': c.passportNo })}
      <div class="kv" style="margin-top:6px">
        <div><strong>Invoice No.</strong></div><div>${c.invoiceNo||'-'}</div>
      </div>
      <div class="kv">
        <div><strong>Invoice Date</strong></div><div>${c.invoiceDate||today}</div>
      </div>
      <div class="hr"></div>
      <table class="invoice-table">
        <thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="totals">
        <div class="box">
          <div class="section-title">Notes</div>
          <p style="margin:6px 0 0 0">${c.notes||'Visa processing and service fees as agreed.'}</p>
        </div>
        <div class="box">
          <div class="sum"><div>Subtotal</div><div>${money(subtotal)}</div></div>
          <div class="sum"><div>Discount</div><div>- ${money(disc)}</div></div>
          <div class="hr"></div>
          <div class="sum" style="font-weight:700"><div>Total</div><div>${money(total)}</div></div>
        </div>
      </div>
      <div class="sign-row">
        <div>Client Acknowledgement:</div><div class="sign-line"></div>
        <div>Authorized Signature:</div><div class="sign-line"></div>
        <div class="seal-box">Company Seal</div>
      </div>
      <div class="hr"></div>
      <div class="terms">
        <h4>Payment Terms</h4>
        <p>Payment due on receipt unless otherwise agreed. Please mention the Invoice No. when paying by bank transfer or mobile banking.</p>
      </div>
    </div>`;
  printSection(html); 
}

// initial render
renderTable();
