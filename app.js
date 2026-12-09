// 캐릭터 포즈 만들기 — 앱 로직
const $ = s => document.querySelector(s);
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

const state = {
  tab: 'top',
  selected: new Set(),
  charData: null, // { mime, b64, url }
  bg: LS.get('pm_bg', 'white'),
  results: [], // { key, poseId, status, url, error }
  running: false,
};

/* ───────── 토스트 ───────── */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ───────── IndexedDB (결과 보관) ───────── */
const DB = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('pose_maker', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('results', { keyPath: 'key' });
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res();
      } catch { res(); }
    });
  },
  tx(mode) { return this.db ? this.db.transaction('results', mode).objectStore('results') : null; },
  put(rec) { try { this.tx('readwrite')?.put(rec); } catch {} },
  del(key) { try { this.tx('readwrite')?.delete(key); } catch {} },
  clear() { try { this.tx('readwrite')?.clear(); } catch {} },
  all() {
    return new Promise(res => {
      const st = this.tx('readonly'); if (!st) return res([]);
      const r = st.getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]);
    });
  },
};

/* ───────── 설정 ───────── */
function currentModel() {
  const v = $('#model').value;
  return v === 'custom' ? ($('#customModel').value.trim() || 'gemini-2.5-flash-image') : v;
}
function refreshKeyBadge() {
  const ok = $('#apiKey').value.trim().length > 10;
  const b = $('#keyBadge');
  b.textContent = ok ? '연결됨' : 'API 키 없음';
  b.classList.toggle('ok', ok);
}
function initSettings() {
  $('#apiKey').value = LS.get('pm_key', '');
  const m = LS.get('pm_model', 'gemini-3.1-flash-image-preview');
  const known = [...$('#model').options].some(o => o.value === m);
  $('#model').value = known ? m : 'custom';
  if (!known) { $('#customModel').value = m; $('#customModel').classList.remove('hidden'); }
  if (!$('#apiKey').value) $('#settings').open = true;
  refreshKeyBadge();

  $('#apiKey').addEventListener('input', () => { LS.set('pm_key', $('#apiKey').value.trim()); refreshKeyBadge(); updateButton(); });
  $('#toggleKey').addEventListener('click', () => {
    const i = $('#apiKey'); i.type = i.type === 'password' ? 'text' : 'password';
    $('#toggleKey').textContent = i.type === 'password' ? '보기' : '숨기기';
  });
  $('#model').addEventListener('change', () => {
    $('#customModel').classList.toggle('hidden', $('#model').value !== 'custom');
    LS.set('pm_model', currentModel());
  });
  $('#customModel').addEventListener('input', () => LS.set('pm_model', currentModel()));

  document.querySelectorAll('#bgSeg button').forEach(b => {
    b.classList.toggle('on', b.dataset.v === state.bg);
    b.addEventListener('click', () => {
      state.bg = b.dataset.v; LS.set('pm_bg', state.bg);
      document.querySelectorAll('#bgSeg button').forEach(x => x.classList.toggle('on', x === b));
    });
  });
  $('#extra').value = LS.get('pm_extra', '');
  $('#extra').addEventListener('input', () => LS.set('pm_extra', $('#extra').value));
}

/* ───────── 업로드 ───────── */
function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
async function setCharacter(dataUrl, save = true) {
  // 최대 1024px로 줄여 PNG로 저장(투명 배경 유지)
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/png');
  state.charData = { mime: 'image/png', b64: url.split(',')[1], url };
  $('#charImg').src = url;
  $('#uploadEmpty').classList.add('hidden');
  $('#uploadPreview').classList.remove('hidden');
  if (save && !LS.set('pm_char', url)) { /* 용량 초과 시 보관만 생략 */ }
  updateButton();
}
function initUpload() {
  const dz = $('#dropZone'), fi = $('#fileInput');
  const pick = () => fi.click();
  dz.addEventListener('click', e => { if (e.target.closest('#changeImg') || !state.charData) pick(); });
  dz.addEventListener('keydown', e => { if (e.key === 'Enter') pick(); });
  fi.addEventListener('change', () => { if (fi.files[0]) readFile(fi.files[0]); fi.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) readFile(f); });
  window.addEventListener('paste', e => {
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
    if (f) readFile(f);
  });
  const saved = LS.get('pm_char');
  if (saved) setCharacter(saved, false).catch(() => LS.del('pm_char'));
}
function readFile(f) {
  if (!f.type.startsWith('image/')) return toast('이미지 파일만 올릴 수 있어요');
  const r = new FileReader();
  r.onload = () => setCharacter(r.result).then(() => toast('캐릭터를 올렸어요')).catch(() => toast('이미지를 읽지 못했어요'));
  r.readAsDataURL(f);
}

/* ───────── 포즈 고르기 ───────── */
const poseById = Object.fromEntries(POSES.map(p => [p.id, p]));
function posesInTab(tab) {
  return tab === 'top' ? TOP10.map(id => poseById[id]) : POSES.filter(p => p.cat === tab);
}
function renderTabs() {
  $('#poseTotal').textContent = `(${POSES.length}개)`;
  $('#tabs').innerHTML = CATEGORIES.map(c =>
    `<button class="tab ${c.id === state.tab ? 'on' : ''}" data-id="${c.id}">${c.label}<span class="n">${posesInTab(c.id).length}</span></button>`
  ).join('');
  $('#tabs').querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { state.tab = b.dataset.id; renderTabs(); renderGrid(); }));
}
function renderGrid() {
  const list = posesInTab(state.tab);
  $('#poseGrid').innerHTML = list.map(p =>
    `<div class="pose ${state.selected.has(p.id) ? 'on' : ''}" data-id="${p.id}" role="button" aria-pressed="${state.selected.has(p.id)}">
       <span class="check">✓</span>${poseSVG(p)}<div class="label">${p.ko}</div></div>`
  ).join('');
  $('#poseGrid').querySelectorAll('.pose').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.id;
    state.selected.has(id) ? state.selected.delete(id) : state.selected.add(id);
    el.classList.toggle('on'); el.setAttribute('aria-pressed', state.selected.has(id));
    updateSelectAll(); updateButton();
  }));
  updateSelectAll();
}
function updateSelectAll() {
  const list = posesInTab(state.tab);
  const all = list.every(p => state.selected.has(p.id));
  $('#selectAll').textContent = all ? '선택 해제' : '전체 선택';
}
$('#selectAll').addEventListener('click', () => {
  const list = posesInTab(state.tab);
  const all = list.every(p => state.selected.has(p.id));
  list.forEach(p => all ? state.selected.delete(p.id) : state.selected.add(p.id));
  renderGrid(); updateButton();
});

function updateButton() {
  const n = state.selected.size, btn = $('#generate'), lab = $('#genLabel');
  if (state.running) { btn.disabled = true; lab.innerHTML = '그리는 중… 잠시만요'; return; }
  if (!n) { btn.disabled = true; lab.textContent = '포즈를 골라 주세요'; return; }
  btn.disabled = false;
  lab.innerHTML = `선택한 ${n}개 만들기 <span class="sub">✨ 이미지 ${n}장 생성</span>`;
}

/* ───────── 포즈 스케치 → PNG ───────── */
async function poseToPng(p) {
  const svg = poseSVG(p, 512);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = await loadImage(url);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.drawImage(img, 0, 0, 512, 512);
  return c.toDataURL('image/png').split(',')[1];
}

/* ───────── Gemini 호출 ───────── */
function buildPrompt(p) {
  const extra = $('#extra').value.trim();
  return [
    'You are given two images.',
    'Image 1 is the CHARACTER reference.',
    'Image 2 is a rough POSE sketch drawn with a plain mannequin: the gray cross on its round head shows which way the face is looking, and any emoji only hint at props or effects.',
    `Task: draw the SAME character from image 1 in this pose: ${p.en}.`,
    "Keep the character's identity exactly the same: face, hair, colors, outfit, accessories, body proportions, line thickness and drawing style.",
    'Use the sketch only for body pose, face direction and props. Never draw the mannequin itself, the cross guide lines, or emoji characters — draw real props in the character\'s art style instead.',
    'One character only, full body, centered with a generous margin, cute sticker / emoticon style, plain solid pure white background, no text, no border, no shadow box.',
    extra ? `Additional request from the user (may be in Korean): ${extra}` : '',
  ].filter(Boolean).join('\n');
}

async function callGemini(p) {
  const key = $('#apiKey').value.trim();
  const model = currentModel();
  const poseB64 = await poseToPng(p);
  const body = {
    contents: [{
      role: 'user',
      parts: [
        { text: buildPrompt(p) },
        { inline_data: { mime_type: state.charData.mime, data: state.charData.b64 } },
        { inline_data: { mime_type: 'image/png', data: poseB64 } },
      ],
    }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '1:1' } },
  };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || `HTTP ${res.status}`;
    const err = new Error(friendlyError(res.status, msg, model)); err.status = res.status; throw err;
  }
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find(x => x.inlineData || x.inline_data);
  if (!imgPart) {
    const txt = parts.map(x => x.text).filter(Boolean).join(' ');
    const reason = json?.candidates?.[0]?.finishReason || json?.promptFeedback?.blockReason;
    throw new Error('그림이 오지 않았어요' + (reason ? ` (${reason})` : '') + (txt ? `: ${txt.slice(0, 120)}` : ''));
  }
  const d = imgPart.inlineData || imgPart.inline_data;
  return `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`;
}

function friendlyError(status, msg, model) {
  if (status === 400 && /API key/i.test(msg)) return 'API 키가 올바르지 않아요. 설정을 확인해 주세요.';
  if (status === 403) return '이 키로 쓸 수 없는 모델이에요 (권한 없음). ' + msg;
  if (status === 404) return `모델 "${model}"을 찾을 수 없어요. 설정에서 다른 모델을 골라 보세요.`;
  if (status === 429) return '사용량 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요.';
  return msg;
}

/* ───────── 투명 배경 (가장자리 흰색 제거) ───────── */
async function removeWhiteBg(dataUrl) {
  const img = await loadImage(dataUrl);
  const w = img.width, h = img.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const isBg = i => d[i] > 236 && d[i + 1] > 236 && d[i + 2] > 236;
  const seen = new Uint8Array(w * h), stack = [];
  for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue; seen[p] = 1;
    if (!isBg(p * 4)) continue;
    d[p * 4 + 3] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w); if (y < h - 1) stack.push(p + w);
  }
  // 경계 부드럽게: 투명 픽셀 옆의 밝은 픽셀은 반투명 처리
  for (let p = 0; p < w * h; p++) {
    if (d[p * 4 + 3] === 0) continue;
    const x = p % w, y = (p / w) | 0;
    const nb = [p - 1, p + 1, p - w, p + w].some(q => q >= 0 && q < w * h && d[q * 4 + 3] === 0 && Math.abs((q % w) - x) <= 1 && Math.abs(((q / w) | 0) - y) <= 1);
    if (nb) { const l = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 3; if (l > 200) d[p * 4 + 3] = Math.max(0, Math.round((255 - l) * 4.6)); }
  }
  g.putImageData(id, 0, 0);
  return c.toDataURL('image/png');
}

/* ───────── 결과 ───────── */
function renderResults() {
  const card = $('#resultsCard');
  card.classList.toggle('hidden', state.results.length === 0);
  const done = state.results.filter(r => r.status === 'done').length;
  $('#resultCount').textContent = `(${done}/${state.results.length})`;
  $('#resultGrid').innerHTML = state.results.map(r => {
    const p = poseById[r.poseId] || { ko: r.poseId };
    let inner;
    if (r.status === 'done') inner = `<img src="${r.url}" alt="${p.ko}" loading="lazy" />`;
    else if (r.status === 'error') inner = `<div class="err">${escapeHtml(r.error || '실패했어요')}</div>`;
    else inner = `<div class="ref">${poseById[r.poseId] ? poseSVG(p) : ''}</div><div class="spinner"></div><div class="status">${r.status === 'run' ? '그리는 중…' : '대기 중'}</div>`;
    const acts = r.status === 'done'
      ? `<button class="icon-btn" data-act="dl" title="저장">⬇</button><button class="icon-btn" data-act="retry" title="다시 만들기">↻</button><button class="icon-btn" data-act="del" title="삭제">✕</button>`
      : r.status === 'error'
        ? `<button class="icon-btn" data-act="retry" title="다시 시도">↻</button><button class="icon-btn" data-act="del" title="삭제">✕</button>`
        : '';
    return `<div class="result" data-key="${r.key}"><div class="thumb">${inner}</div><div class="meta"><b>${p.ko}</b><span class="acts">${acts}</span></div></div>`;
  }).join('');
  $('#resultGrid').querySelectorAll('.icon-btn').forEach(b => b.addEventListener('click', () => {
    const key = b.closest('.result').dataset.key, r = state.results.find(x => x.key === key);
    if (!r) return;
    if (b.dataset.act === 'dl') download(r);
    if (b.dataset.act === 'del') { state.results = state.results.filter(x => x !== r); DB.del(key); renderResults(); }
    if (b.dataset.act === 'retry') { r.status = 'wait'; r.error = ''; renderResults(); runQueue([r]); }
  }));
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function fileName(r, i) {
  const p = poseById[r.poseId];
  return `포즈_${String(i ?? 0).padStart(2, '0')}_${(p?.ko || r.poseId).replace(/[\\/:*?"<>|!]/g, '')}.png`;
}
function download(r) {
  const a = document.createElement('a'); a.href = r.url; a.download = fileName(r, state.results.indexOf(r) + 1); a.click();
}
$('#zipAll').addEventListener('click', async () => {
  const done = state.results.filter(r => r.status === 'done');
  if (!done.length) return toast('저장할 그림이 아직 없어요');
  if (typeof JSZip === 'undefined') { done.forEach(download); return; }
  const zip = new JSZip();
  done.forEach((r, i) => zip.file(fileName(r, i + 1), r.url.split(',')[1], { base64: true }));
  const blob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '캐릭터_포즈.zip'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
$('#clearAll').addEventListener('click', () => {
  if (state.running) return toast('그리는 중에는 지울 수 없어요');
  state.results = []; DB.clear(); renderResults();
});

/* ───────── 생성 큐 ───────── */
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function runOne(r) {
  const p = poseById[r.poseId];
  r.status = 'run'; renderResults();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      let url = await callGemini(p);
      if (state.bg === 'clear') url = await removeWhiteBg(url);
      r.url = url; r.status = 'done'; r.created = Date.now();
      DB.put({ key: r.key, poseId: r.poseId, status: 'done', url, created: r.created });
      break;
    } catch (e) {
      if (e.status === 429 && attempt < 2) { await sleep(8000 * (attempt + 1)); continue; }
      if (e.status >= 500 && attempt < 2) { await sleep(2500); continue; }
      r.status = 'error'; r.error = e.message || String(e);
      break;
    }
  }
  renderResults();
}
async function runQueue(items) {
  const queue = [...items];
  const pending = () => state.results.some(x => x.status === 'run');
  state.running = true; updateButton();
  const worker = async () => { while (queue.length) await runOne(queue.shift()); };
  await Promise.all([worker(), worker()]);
  state.running = pending(); updateButton();
  const ok = items.filter(x => x.status === 'done').length;
  toast(ok === items.length ? `${ok}개 완성했어요 🎉` : `${ok}개 완성, ${items.length - ok}개 실패`);
}

$('#generate').addEventListener('click', async () => {
  if (!$('#apiKey').value.trim()) { $('#settings').open = true; $('#apiKey').focus(); return toast('먼저 Gemini API 키를 넣어 주세요'); }
  if (!state.charData) { $('#dropZone').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast('캐릭터 이미지를 먼저 올려 주세요'); }
  const items = [...state.selected].map(id => ({ key: `${id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, poseId: id, status: 'wait' }));
  state.results = [...items, ...state.results];
  state.selected.clear(); renderGrid(); renderResults();
  $('#resultsCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  runQueue(items);
});

/* ───────── 시작 ───────── */
(async function init() {
  initSettings(); initUpload(); renderTabs(); renderGrid(); updateButton();
  await DB.open();
  const saved = (await DB.all()).sort((a, b) => b.created - a.created);
  state.results = saved; renderResults();
})();
