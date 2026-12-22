(() => {
'use strict';
const $ = id => document.getElementById(id);
const E = CONFIG.engine, SR = E.sampleRate;
const SPEECH = /[\p{L}\p{N}]/u;

/* ---------- 아이콘 ---------- */
const ICON = {
  folder: '<path d="M3.500 7a2 2 0 012-2h4l2 2.500h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  down: '<path d="M6 9.500l6 6 6-6"/>', back: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', next: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
  broom: '<path d="M4 7h16M4 12h10M4 17h6M15 17l2 2 4-4.500"/>',
  file: '<path d="M6 3.500h8L19 8.500V20a.5.500 0 01-.5.500h-12A.5.500 0 016 20zM14 3.500v5h5"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  down2: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  users: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20a6 6 0 0112 0M16 5a3.500 3.500 0 010 6.500M17.500 14.500A6 6 0 0121 20"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8.500 5v14M15.500 5v14"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1.500"/>',
  again: '<path d="M19 12a7 7 0 11-2.200-5.100M19.500 3.500v4h-4"/>', loop: '<path d="M4 11V9.500a3 3 0 013-3h12M16 3.500l3 3-3 3M20 13v1.500a3 3 0 01-3 3H5M8 20.500l-3-3 3-3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',
  gear: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
  wave: '<path d="M4 10v4M8 6.500v11M12 4v16M16 7.500v9M20 10v4"/>', music: '<path d="M9 18V5.500l10-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
  abc: '<path d="M4 17l4-11 4 11M5.300 13.500h5.400M15 6h5M17.500 6v11M15 17h5"/>', star: '<path d="M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>',
  ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', warn: '<path d="M12 4L2.800 19.500h18.400zM12 10v4.500M12 17.200v.01"/>', edit: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11z"/>'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
document.querySelectorAll('i[data-i]').forEach(e => { e.outerHTML = icon(e.dataset.i, e.className); });

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const isOn = id => $(id).getAttribute('aria-checked') === 'true';
const setOn = (id, v) => $(id).setAttribute('aria-checked', String(!!v));
function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = Math.floor(sec % 60), p = n => String(n).padStart(2, '0');
  return (h ? h + ':' : '') + p(m) + ':' + p(s);
}

let toastTimer;
function toast(msg) {
  $('toast').textContent = msg; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200);
}
function ask({ title, text = '', ok = '확인', input }) {
  return new Promise(res => {
    const d = $('askDlg'); $('askH').textContent = title; $('askP').textContent = text; $('askP').hidden = !text;
    $('askOk').textContent = ok; $('askI').hidden = input === undefined; $('askI').value = input || '';
    d.returnValue = 'no'; d.showModal(); if (input !== undefined) $('askI').select(); else $('askOk').focus();
    d.addEventListener('close', () => res(d.returnValue === 'ok' ? (input === undefined ? true : $('askI').value.trim()) : null), { once: true });
  });
}
$('askI').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('askDlg').close('ok'); } };
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.id !== 'askDlg') d.close(); }));

/* ---------- 설정 저장 ---------- */
const readJSON = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const saved = readJSON(CONFIG.stateKey) || readJSON('tts_studio_v2') || {};
let favs = new Set(saved.favs || []);
let dict = Array.isArray(saved.dict) ? saved.dict : [];
let speakers = Array.isArray(saved.speakers) && saved.speakers.length ? saved.speakers : CONFIG.speakers.map(s => ({ ...s }));
let collapsed = new Set(Array.isArray(saved.collapsedPanels) ? saved.collapsedPanels : ['params', 'speakers', 'mastering', 'bgm', 'dict']);
let voiceId = saved.voice || CONFIG.defaultVoice;
let theme = saved.theme;
let editorHeight = saved.editorHeight === '360px' ? '' : saved.editorHeight || '';
const SLIDERS = ['rate', 'pitch', 'volume', 'pause', 'paraPause', 'bgmVol', 'duckAmt'];
const SWITCHES = ['autoNorm', 'liveMode', 'bgmEnable', 'bgmDuck'];
SLIDERS.forEach(k => { if (saved[k] !== undefined) $(k).value = saved[k]; });
SWITCHES.forEach(k => { if (saved[k] !== undefined) setOn(k, saved[k]); });
if (saved.eqPreset) $('eqPreset').value = saved.eqPreset;
if (saved.playSpeed) $('playSpeed').value = saved.playSpeed;

function saveState() {
  const o = { voice: voiceId, lang: $('lang').value || saved.lang, favs: [...favs], dict, speakers, activeProjId: activeId, theme,
    eqPreset: $('eqPreset').value, playSpeed: $('playSpeed').value, collapsedPanels: [...collapsed], editorHeight, v6SpkC: true };
  SLIDERS.forEach(k => { o[k] = $(k).value; }); SWITCHES.forEach(k => { o[k] = isOn(k); });
  try { localStorage.setItem(CONFIG.stateKey, JSON.stringify(o)); return true; } catch { showSave('bad'); return false; }
}

/* ---------- 테마: 첫 방문은 기기 설정, 직접 고르면 기억 ---------- */
const darkMq = matchMedia('(prefers-color-scheme: dark)');
const applyTheme = () => { document.documentElement.dataset.theme = theme || (darkMq.matches ? 'dark' : 'light'); drawWave(); };
darkMq.addEventListener('change', applyTheme);
$('themeBtn').onclick = () => { theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveState(); };

/* ---------- 원고 보관: 저장 직전에 다른 탭의 내용을 다시 읽어 합침 ---------- */
const t = $('t');
function readProjects() {
  const raw = localStorage.getItem(CONFIG.projectsKey);
  if (!raw) return [];
  try { const a = JSON.parse(raw); if (Array.isArray(a)) return a.filter(p => p && p.id).map(p => ({ ...p, title: String(p.title || '제목 없음'), content: String(p.content || ''), updatedAt: +p.updatedAt || 0 })); } catch {}
  try { localStorage.setItem(CONFIG.projectsKey + '_backup', raw); } catch {}
  return [];
}
const newId = () => 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
let projects = readProjects();
let activeId = sessionStorage.getItem('tts_active') || saved.activeProjId;
if (!projects.length) projects = [{ id: newId(), title: '기본 원고', content: saved.t || '', updatedAt: Date.now() }];
if (!projects.some(p => p.id === activeId)) activeId = projects[0].id;
const active = () => projects.find(p => p.id === activeId) || projects[0];
let dirty = false, typed = false, base = { content: active().content, at: active().updatedAt }, saveTimer;

function showSave(s) {
  const m = { ok: ['ok', '이 PC에 저장됨', ''], wait: ['', '저장 중', 'wait'], bad: ['warn', '저장하지 못했습니다', 'bad'] }[s];
  $('saveState').className = m[2]; $('saveState').innerHTML = (m[0] ? icon(m[0]) : '') + `<span>${m[1]}</span>`;
}
function writeProjects(list) {
  try { localStorage.setItem(CONFIG.projectsKey, JSON.stringify(list)); projects = list; return true; }
  catch { projects = list; return false; }
}
let warnedFull = false;
function flushSave() {
  clearTimeout(saveTimer);
  if (!dirty) return true;
  const list = readProjects(), mine = { ...active(), content: t.value, updatedAt: Date.now(), from: base.at };
  const i = list.findIndex(p => p.id === mine.id);
  if (i >= 0 && list[i].updatedAt > base.at && list[i].content !== base.content && list[i].content !== mine.content) {
    mine.id = newId(); mine.title += ' (이 탭에서 쓴 사본)'; activeId = mine.id; list.unshift(mine);
    toast('다른 탭에서도 이 원고를 고쳤습니다. 지금 쓴 내용은 사본으로 저장했습니다.');
  } else if (i >= 0) { mine.title = list[i].title; list[i] = mine; } else list.unshift(mine);
  if (writeProjects(list)) { dirty = false; warnedFull = false; base = { content: mine.content, at: mine.updatedAt }; showSave('ok'); rememberActive(); return true; }
  showSave('bad');
  if (!warnedFull) { warnedFull = true; toast('저장 공간이 부족합니다. 더 보기에서 원고를 텍스트로 저장한 뒤, 안 쓰는 원고를 지워 주세요.'); }
  return false;
}
function rememberActive() { try { sessionStorage.setItem('tts_active', activeId); } catch {} $('projName').textContent = active().title; }
function markDirty() { dirty = typed = true; showSave('wait'); clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, CONFIG.saveDelayMs); }
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });

function showActive() { const p = active(); activeId = p.id; t.value = p.content; dirty = typed = false; base = { content: p.content, at: p.updatedAt }; rememberActive(); refresh(); saveState(); }
// 저장하지 못한 글이 있으면 원고를 바꾸지 않음
function canLeave() { if (flushSave()) return true; toast('지금 원고를 저장하지 못해 다른 원고로 옮기지 않았습니다. 먼저 텍스트로 저장해 주세요.'); return false; }
function openNew(title, content) {
  if (!canLeave()) return false;
  const list = readProjects(), id = newId();
  list.unshift({ id, title, content, updatedAt: Date.now() });
  const before = activeId; activeId = id;
  if (!writeProjects(list)) { projects = readProjects(); activeId = before; showSave('bad'); toast('저장 공간이 부족해 새 원고를 만들지 못했습니다.'); return false; }
  showActive(); showSave('ok'); return true;
}
addEventListener('storage', e => {
  if (e.key === CONFIG.projectsKey) {
    const list = readProjects(); if (!list.length) return;
    const now = list.find(p => p.id === activeId);
    if (dirty) return;
    projects = list;
    if (!now) { activeId = list[0].id; showActive(); toast('다른 탭에서 이 원고를 지웠습니다.'); }
    else if (now.content !== t.value && typed && now.from !== undefined && now.from !== base.at) { // 두 탭이 거의 동시에 저장: 내 글도 사본으로 남김
      const copy = { id: newId(), title: now.title + ' (이 탭에서 쓴 사본)', content: t.value, updatedAt: Date.now() };
      list.unshift(copy); activeId = copy.id; base = { content: copy.content, at: copy.updatedAt }; showSave(writeProjects(list) ? 'ok' : 'bad'); toast('다른 탭에서도 이 원고를 고쳤습니다. 지금 쓴 내용은 사본으로 저장했습니다.');
    } else if (now.content !== t.value) { typed = false; const s = t.selectionStart; t.value = now.content; t.setSelectionRange(s, s); base = { content: now.content, at: now.updatedAt }; refresh(); }
    else base = { content: now.content, at: now.updatedAt };
    rememberActive(); if ($('projDlg').open) renderProjects();
  } else if (e.key === CONFIG.stateKey) {
    const o = readJSON(CONFIG.stateKey); if (!o) return;
    favs = new Set(o.favs || []); if (Array.isArray(o.dict)) dict = o.dict; if (Array.isArray(o.speakers) && o.speakers.length) speakers = o.speakers;
    renderDict(); fillVoices(); renderSpeakers(); refresh();
  }
});

function renderProjects() {
  $('projList').replaceChildren(...[...projects].sort((a, b) => b.updatedAt - a.updatedAt).map(p => {
    const row = el('div', 'pj' + (p.id === activeId ? ' on' : '')), op = el('button', 'op');
    const when = new Date(p.updatedAt).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    op.append(el('b', '', p.title), el('span', '', `${p.content.length.toLocaleString()}자 · ${when} · ${p.content.replace(/\s+/g, ' ').slice(0, 50) || '내용 없음'}`));
    if (p.id === activeId) op.setAttribute('aria-current', 'true');
    op.onclick = () => { if (p.id !== activeId) { if (!canLeave()) return; activeId = p.id; showActive(); } $('projDlg').close(); };
    const btn = (n, label, fn) => { const b = el('button', 'pill i'); b.innerHTML = icon(n); b.setAttribute('aria-label', `${p.title} ${label}`); b.title = label; b.onclick = fn; return b; };
    row.append(op, btn('edit', '이름 바꾸기', async () => {
      const name = await ask({ title: '원고 이름 바꾸기', input: p.title, ok: '바꾸기' }); if (!name) return;
      flushSave(); const list = readProjects(), x = list.find(q => q.id === p.id); if (!x) return; x.title = name;
      if (!writeProjects(list)) showSave('bad'); rememberActive(); renderProjects();
    }), btn('trash', '지우기', async () => {
      if (!await ask({ title: '이 원고를 지울까요?', text: `"${p.title}" 원고는 되돌릴 수 없습니다.`, ok: '지우기' })) return;
      if (p.id === activeId) { dirty = false; clearTimeout(saveTimer); } else flushSave();
      let list = readProjects().filter(q => q.id !== p.id);
      if (!list.length) list = [{ id: newId(), title: '기본 원고', content: '', updatedAt: Date.now() }];
      if (writeProjects(list)) showSave('ok'); else showSave('bad');
      if (p.id === activeId) { activeId = projects[0].id; showActive(); }
      renderProjects();
    }));
    return row;
  }));
}
$('openProj').onclick = () => { flushSave(); renderProjects(); $('projDlg').showModal(); };
$('addProj').onclick = () => { if (openNew($('newProj').value.trim() || `새 원고 ${projects.length + 1}`, '')) { $('newProj').value = ''; $('projDlg').close(); t.focus(); } };
$('newProj').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) $('addProj').click(); };

/* ---------- 원고 해석 ---------- */
const speakerIndex = tag => tag ? speakers.findIndex(s => s.tag.toLowerCase() === tag.trim().toLowerCase()) : -1;
const colorOf = tag => { const i = speakerIndex(tag); return i < 0 ? -1 : i % 6; };
const TAG_RE = () => /\[\s*(\d+(?:\.\d+)?)\s*(?:s|초)\s*\]|\[([^\[\]\n]{1,16})\]\s*:?\s*|(?:[ \u3000]{2})+|\n+/gi;

function speakerAt(raw, pos) {
  let sp = null, m; const re = /\[([^\[\]\n]{1,16})\]/g, s = raw.slice(0, pos);
  while ((m = re.exec(s))) { const i = speakerIndex(m[1]); if (i >= 0) sp = speakers[i].tag; }
  return sp;
}
function tokenize(raw, speaker = null) {
  const out = [], pauseLen = +$('pause').value, para = +$('paraPause').value, re = TAG_RE();
  let last = 0, m;
  const text = v => { if (!v) return; const p = out[out.length - 1]; if (p && p.type === 'text' && p.speaker === speaker) p.value += v; else out.push({ type: 'text', value: v, speaker }); };
  while ((m = re.exec(raw))) {
    text(raw.slice(last, m.index));
    if (m[1] !== undefined) out.push({ type: 'pause', sec: Math.min(60, +m[1]), label: m[1] + '초' });
    else if (m[2] !== undefined) {
      const i = speakerIndex(m[2]);
      if (i >= 0) { speaker = speakers[i].tag; out.push({ type: 'speaker', tag: speaker }); }
      else { re.lastIndex = m.index + m[0].indexOf(']') + 1; text(raw.slice(m.index, re.lastIndex)); }
    } else if (m[0][0] === '\n') {
      if (para > 0) { const sec = +(para * Math.min(m[0].length, 3)).toFixed(1); out.push({ type: 'pause', sec, label: `문단 ${sec}초` }); } else text('\n');
    } else { const sec = +(m[0].length / 2 * pauseLen).toFixed(1); out.push({ type: 'pause', sec, label: sec + '초' }); }
    last = re.lastIndex;
  }
  text(raw.slice(last));
  return out;
}
// 날짜(1919.3.1.), 소수(3.14), 번호(1.), 약어(Dr.)의 마침표에서는 나누지 않음
function splitSentences(text) {
  const out = [], re = /[.!?。！？…]+["'”’」』)\]]*|\n+/g; let start = 0, m;
  while ((m = re.exec(text))) {
    const end = re.lastIndex, next = text[end];
    if (m[0][0] !== '\n') {
      if (next !== undefined && !/\s/.test(next) && !/[。！？]/.test(m[0])) continue;
      if (m[0] === '.' && next !== undefined) {
        const before = text.slice(Math.max(start, m.index - 16), m.index + 1);
        if (/^\s*\d+\.$/.test(text.slice(start, end)) || /\d{1,4}\.\s?\d{1,2}\.\s?\d{1,2}\.$/.test(before) || (/\d\.$/.test(before) && /^\s?\d/.test(text.slice(end, end + 3))) || /(?:^|\s)(?:[A-Z]|Mr|Mrs|Ms|Dr|St|No|vs)\.$/.test(before)) continue;
      }
    }
    out.push(text.slice(start, end)); start = end;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}
// 한 부분 안에서 같은 화자의 이어진 문장은 한 번에 보냄
function buildParts(tokens) {
  const parts = []; let cur = [], chars = 0;
  const gap = () => ({ type: 'pause', sec: CONFIG.joinGap, auto: true });
  const limit = () => parts.length ? CONFIG.partChars : CONFIG.firstPartChars;
  const flush = withGap => { if (cur.some(k => k.type === 'text')) { if (withGap) cur.push(gap()); parts.push(cur); cur = []; chars = 0; } };
  const add = (value, speaker) => {
    const p = cur[cur.length - 1];
    if (p && p.type === 'text' && p.speaker === speaker) p.value += value;
    else if (SPEECH.test(value)) { if (p && p.type === 'text') cur.push(gap()); cur.push({ type: 'text', value, speaker }); } else return;
    chars += value.length;
  };
  for (const k of tokens) {
    if (k.type === 'speaker') continue;
    if (k.type === 'pause') { cur.push(k); if (chars >= limit() * 0.6) flush(false); continue; }
    for (const s of splitSentences(k.value)) {
      if (chars && chars + s.length > limit() && SPEECH.test(s)) flush(cur[cur.length - 1].type === 'text');
      if (s.length <= CONFIG.partChars) add(s, k.speaker);
      else {
        const n = CONFIG.partChars, bits = s.match(new RegExp(`[\\s\\S]{1,${n}}(?=[\\s,]|$)|[\\s\\S]{1,${n}}`, 'g'));
        bits.forEach((b, i) => { if (i) flush(false); add(b, k.speaker); });
      }
    }
  }
  if (cur.some(k => k.type === 'text')) parts.push(cur);
  return parts;
}

/* ---------- 발음 사전: 한 번에 바꾸고 원고 위치를 기억해 자막에는 원고 표기를 씀 ---------- */
function applyDict(src) {
  const rules = dict.filter(d => d.from).sort((a, b) => b.from.length - a.from.length);
  if (!rules.length) return { spoken: src, map: [{ s0: 0, s1: src.length, o0: 0, o1: src.length }] };
  const re = new RegExp(rules.map(d => d.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g'), to = new Map(rules.map(d => [d.from, d.to]));
  const map = []; let spoken = '', last = 0, m;
  const push = (s0, s1, str, rep) => { if (s1 > s0) { map.push({ s0, s1, o0: spoken.length, o1: spoken.length + str.length, rep }); spoken += str; } };
  while ((m = re.exec(src))) { push(last, m.index, src.slice(last, m.index)); push(m.index, re.lastIndex, to.get(m[0]), true); last = re.lastIndex; }
  push(last, src.length, src.slice(last));
  return { spoken, map };
}
function alignWords(src, { spoken, map }, raw) {
  const pos = (o, end) => { const k = map.find(c => end ? o > c.o0 && o <= c.o1 : o >= c.o0 && o < c.o1); return !k ? (end ? src.length : 0) : k.rep ? (end ? k.s1 : k.s0) : k.s0 + o - k.o0; };
  const out = []; let cur = 0;
  for (const w of raw) {
    const k = w.text ? spoken.indexOf(w.text, cur) : -1, p = out[out.length - 1];
    if (k < 0 || k - cur > 120) { if (p) p.end = Math.max(p.end, w.end); continue; }
    cur = k + w.text.length; const a = pos(k), b = pos(cur, true);
    if (p && a < p.b) { p.b = Math.max(p.b, b); p.end = Math.max(p.end, w.end); } else out.push({ a, b, start: w.start, end: w.end });
  }
  out.forEach((w, i) => { // 문장부호를 단어에 붙임
    const p = out[i - 1], g0 = p ? p.b : 0, g = src.slice(g0, w.a), sp = g.search(/\s\S*$/);
    if (!p) w.a = 0; else if (sp >= 0) { p.b = g0 + sp; w.a = g0 + sp + 1; } else p.b = w.a;
    if (i === out.length - 1) w.b = src.length;
  });
  out.forEach(w => { w.text = src.slice(w.a, w.b).trim(); });
  return out;
}
function makeCues(src, words, dur, speaker, at) {
  const cues = []; let pos = 0;
  for (const s of splitSentences(src)) {
    const a = pos, b = pos += s.length, text = s.trim().replace(/\s*\n\s*/g, ' ');
    if (!SPEECH.test(text)) continue;
    const ws = words.filter(w => w.a + (src.slice(w.a, w.b).match(/^\s*/)[0].length) >= a && w.a < b);
    if (!ws.length && words.length && cues.length) { cues[cues.length - 1].text += ' ' + text; continue; }
    cues.push({ text, speaker, start: ws.length ? ws[0].start : dur * a / src.length, end: ws.length ? ws[ws.length - 1].end : dur * b / src.length, words: ws });
  }
  cues.forEach((c, i) => { c.end = Math.min(dur, cues[i + 1] ? cues[i + 1].start : dur, c.end + 0.15); });
  return cues.map(c => ({ text: c.text, speaker: c.speaker, start: c.start + at, end: c.end + at, words: c.words.map(w => ({ text: w.text, start: w.start + at, end: w.end + at })) }));
}

/* ---------- 음성 서버 ---------- */
const uid = () => crypto.randomUUID().replaceAll('-', '');
let sock = null, queue = Promise.resolve(), clockOffset = 0, clockKnown = false;
const STOPPED = Error('stopped');

async function connect() {
  if (sock && sock.readyState === 1) return sock;
  sock = null;
  const ticks = BigInt(Math.floor(((Date.now() + clockOffset) / 1000 + 11644473600) / 300) * 300) * 10000000n;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ticks + E.token));
  const gec = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const ws = new WebSocket(`${E.socket}?Ocp-Apim-Subscription-Key=${E.token}&Sec-MS-GEC=${gec}&Sec-MS-GEC-Version=${E.gecVersion}&ConnectionId=${uid()}`);
  ws.binaryType = 'arraybuffer';
  await new Promise((ok, no) => {
    const bad = () => { clearTimeout(timer); const e = Error('connect'); e.connect = true; no(e); };
    const timer = setTimeout(() => { ws.close(); bad(); }, 10000);
    ws.onopen = () => { clearTimeout(timer); ok(); }; ws.onerror = bad; ws.onclose = bad;
  });
  ws.send(`X-Timestamp:${new Date(Date.now() + clockOffset)}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
    JSON.stringify({ context: { synthesis: { audio: { metadataoptions: { sentenceBoundaryEnabled: 'true', wordBoundaryEnabled: 'true' }, outputFormat: E.format } } } }));
  return sock = ws;
}
const unxml = s => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');
async function requestOnce(text, o) {
  const ws = await connect(), chunks = [], words = [], cut = o.voice.lastIndexOf('-'), locale = o.voice.slice(0, cut), name = o.voice.slice(cut + 1);
  const sign = n => (n < 0 ? '' : '+') + n;
  await new Promise((ok, no) => {
    const fail = () => { clearTimeout(timer); ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch {} sock = null; no(Error('request')); };
    const timer = setTimeout(fail, 60000);
    ws.onerror = ws.onclose = fail;
    ws.onmessage = e => {
      if (typeof e.data !== 'string') { const n = new DataView(e.data).getUint16(0); if (e.data.byteLength > n + 2) chunks.push(e.data.slice(n + 2)); return; }
      const body = e.data.slice(e.data.indexOf('\r\n\r\n') + 4);
      if (e.data.includes('Path:audio.metadata')) {
        try { for (const m of JSON.parse(body).Metadata || []) if (m.Type === 'WordBoundary' && m.Data.text) words.push({ text: unxml(m.Data.text.Text), start: (m.Data.Offset || 0) / 1e7, end: ((m.Data.Offset || 0) + (m.Data.Duration || 0)) / 1e7 }); } catch {}
      } else if (e.data.includes('Path:turn.end')) {
        if (!chunks.length) return fail();
        clearTimeout(timer); ws.onclose = ws.onerror = ws.onmessage = null; ok();
      }
    };
    ws.send(`X-RequestId:${uid()}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${new Date(Date.now() + clockOffset)}Z\r\nPath:ssml\r\n\r\n` +
      `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${esc(locale)}'><voice name='Microsoft Server Speech Text to Speech Voice (${esc(locale)}, ${esc(name)})'>` +
      `<prosody pitch='${sign(o.pitch)}Hz' rate='${sign(o.rate)}%' volume='+0%'>${text.replace(/[\x00-\x08\x0b-\x1f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</prosody></voice></speak>`);
  });
  return { mp3: await new Blob(chunks).arrayBuffer(), words };
}
async function request(text, o, job) {
  const tries = [0, 300000, -300000, 0]; // 서버 시각을 못 읽으면 PC 시계가 5분쯤 틀린 경우도 시도
  for (let n = 0; ; n++) {
    if (job.stopped) throw STOPPED;
    try { return await requestOnce(text, o); }
    catch (e) {
      if (n === 3) { if (!clockKnown) clockOffset = 0; throw e; }
      if (e.connect && !clockKnown) clockOffset = tries[n + 1];
      await wait((n + 1) * 1200);
    }
  }
}

// 받은 MP3를 압축된 채로 보관해 긴 원고도 다시 받지 않음
const cache = new Map(); let cacheBytes = 0;
function cachePut(key, v) {
  cache.set(key, v); cacheBytes += v.mp3.byteLength;
  for (const [k, x] of cache) { if (cacheBytes <= CONFIG.cacheMB * 1048576 || k === key) break; cache.delete(k); cacheBytes -= x.mp3.byteLength; }
}
function fetchSpeech(text, o, job) {
  const key = JSON.stringify([text, o.voice, o.rate, o.pitch]);
  const hit = () => { const v = cache.get(key); if (v) { cache.delete(key); cache.set(key, v); } return v; };
  const now = hit(); if (now) return Promise.resolve(now);
  const p = queue.then(async () => { if (job.stopped) throw STOPPED; const v = hit() || await request(text, o, job); if (!cache.has(key)) cachePut(key, v); return v; });
  queue = p.catch(() => {});
  return p;
}

/* ---------- 소리 가공 ---------- */
const decoder = new OfflineAudioContext(1, 1, SR);
function trim(d) {
  let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < 0.0035) a++;
  while (b > a && Math.abs(d[b]) < 0.0035) b--;
  const from = Math.max(0, a - 600), out = d.slice(from, Math.min(d.length, b + 1100)), n = Math.min(120, out.length >> 2);
  for (let i = 0; i < n; i++) { out[i] *= i / n; out[out.length - 1 - i] *= i / n; }
  return { out, lead: from / SR };
}
async function applyEQ(data, preset) {
  if (preset === 'flat' || !data.length) return data;
  const ctx = new OfflineAudioContext(1, data.length, SR), buf = ctx.createBuffer(1, data.length, SR), src = ctx.createBufferSource();
  buf.copyToChannel(data, 0); src.buffer = buf;
  const f = (type, freq, o = {}) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; if (o.q) n.Q.value = o.q; if (o.g) n.gain.value = o.g; return n; };
  const c = (th, ratio, at, rel) => { const n = ctx.createDynamicsCompressor(); n.threshold.value = th; n.ratio.value = ratio; if (at) { n.attack.value = at; n.release.value = rel; } return n; };
  const chain = { lecture: () => [f('highpass', 90), f('peaking', 3200, { q: 1.1, g: 4.2 }), c(-20, 3)], radio: () => [f('lowshelf', 180, { g: 4.5 }), f('highshelf', 6000, { g: 2 }), c(-24, 4.5, 0.005, 0.12)], phone: () => [f('bandpass', 1400, { q: 1.6 })] }[preset]();
  let n = src; for (const x of chain) { n.connect(x); n = x; } n.connect(ctx.destination); src.start();
  return (await ctx.startRendering()).getChannelData(0);
}
// ITU-R BS.1770 방식의 음량(LUFS)
const KW = (() => {
  const shelf = () => { const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / SR), Vh = 10 ** (G / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K; return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; };
  const hp = () => { const f0 = 38.13547087602444, Q = 0.5003270373238773, K = Math.tan(Math.PI * f0 / SR), a0 = 1 + K / Q + K * K; return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; };
  return [shelf(), hp()];
})();
function loudness(d) {
  const [p, q] = KW, step = SR / 10 | 0, sums = []; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, acc = 0, n = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i], y = p[0] * x + p[1] * x1 + p[2] * x2 - p[3] * y1 - p[4] * y2, z = q[0] * y + q[1] * y1 + q[2] * y2 - q[3] * z1 - q[4] * z2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z; acc += z * z;
    if (++n === step) { sums.push(acc / step); acc = 0; n = 0; }
  }
  if (n > step / 2 || !sums.length) sums.push(acc / Math.max(1, n));
  let bl = []; for (let i = 0; i + 4 <= sums.length; i++) bl.push((sums[i] + sums[i + 1] + sums[i + 2] + sums[i + 3]) / 4);
  if (!bl.length) bl = [sums.reduce((a, b) => a + b, 0) / sums.length];
  const L = v => -0.691 + 10 * Math.log10(v + 1e-12), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  let g = bl.filter(v => L(v) > -70); if (!g.length) return -100;
  const rel = L(mean(g)) - 10; g = g.filter(v => L(v) > rel);
  return L(mean(g));
}
const limit = x => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); };

async function renderUnit(k, o, job, at) {
  const d = applyDict(k.value), { mp3, words } = await fetchSpeech(d.spoken, o, job);
  if (job.stopped) throw STOPPED;
  const { out, lead } = trim((await decoder.decodeAudioData(mp3.slice(0))).getChannelData(0));
  let pcm = await applyEQ(out, o.eq), gain = 1 + o.volume / 100;
  if (o.norm) { const l = loudness(pcm); if (l > -60) gain *= clamp(10 ** ((CONFIG.loudness - l) / 20), 0.1, 10); }
  if (gain !== 1) { if (pcm === out) pcm = out; for (let i = 0; i < pcm.length; i++) pcm[i] *= gain; }
  const dur = pcm.length / SR, ws = alignWords(k.value, d, words.map(w => ({ text: w.text, start: clamp(w.start - lead, 0, dur), end: clamp(w.end - lead, 0, dur) })));
  return { pcm, cues: makeCues(k.value, ws, dur, k.speaker, at) };
}
async function renderPart(tokens, o, job) {
  const bits = [], cues = []; let n = 0;
  for (const k of tokens) {
    if (k.type === 'pause') { const len = Math.round(k.sec * SR); bits.push(new Float32Array(len)); n += len; continue; }
    const i = speakerIndex(k.speaker), u = await renderUnit(k, { ...o, voice: i >= 0 && speakers[i].voice || o.voice }, job, n / SR);
    bits.push(u.pcm); cues.push(...u.cues); n += u.pcm.length;
  }
  const pcm = new Float32Array(n); let at = 0; for (const b of bits) { pcm.set(b, at); at += b.length; }
  return { pcm, cues, o };
}

let bgm = null;
function createMixer({ start = 0, speaking = false, edges = false } = {}) {
  const vol = bgm && isOn('bgmEnable') ? $('bgmVol').value / 100 * 0.65 : 0, duck = isOn('bgmDuck'), low = $('duckAmt').value / 100, music = bgm && bgm.data;
  let pos = start, env = duck && speaking ? low : 1;
  return (speech, last = false) => {
    const out = new Float32Array(speech.length);
    if (!vol) { for (let i = 0; i < out.length; i++) out[i] = limit(speech[i]); return out; }
    const fin = SR * 0.5, fout = Math.min(SR * 1.2, speech.length / 3);
    for (let i = 0; i < speech.length; i += 240) {
      const end = Math.min(speech.length, i + 240); let peak = 0;
      if (duck) for (let j = i; j < end; j += 4) peak = Math.max(peak, Math.abs(speech[j]));
      const talk = peak > 0.015; env += ((duck && talk ? low : 1) - env) * (talk ? 0.32 : 0.055);
      for (let j = i; j < end; j++) {
        let e = 1; if (edges && pos + j < fin) e = (pos + j) / fin; if (edges && last && j > speech.length - fout) e *= (speech.length - j) / fout;
        out[j] = limit(speech[j] + music[(pos + j) % music.length] * vol * env * e);
      }
    }
    pos += speech.length; return out;
  };
}
const toInt16 = f => { const a = new Int16Array(f.length); for (let i = 0; i < f.length; i++) a[i] = clamp(f[i], -1, 1) * 32767; return a; };
function wavBlob(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0) * 2, h = new DataView(new ArrayBuffer(44)), w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); h.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, SR, true); h.setUint32(28, SR * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n, true);
  return new Blob([h, ...parts], { type: 'audio/wav' });
}

/* ---------- 재생 ---------- */
const player = $('player');
let play = null;      // 지금 듣는 원고 { parts, made, offs, idx, status, ... }
let loop = false, audioCtx = null, gainNode = null, audioUrl = '', peaks = null, wordEls = [], cueEls = [], onWord = -1, onCue = -1, liveTimer, raf;
const readOptions = () => ({ voice: voiceId, rate: +$('rate').value, pitch: +$('pitch').value, volume: +$('volume').value, eq: $('eqPreset').value, norm: isOn('autoNorm') });
const playing = () => play && play.status === 'playing';

function liveGain() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    try { gainNode = audioCtx.createGain(); audioCtx.createMediaElementSource(player).connect(gainNode).connect(audioCtx.destination); } catch { gainNode = null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function applyLive() { // 속도와 음량은 다시 만들지 않고 바로 반영
  if (!play || !play.cur) return;
  const made = play.cur.o, want = isOn('liveMode') ? readOptions() : made;
  player.playbackRate = clamp((1 + want.rate / 100) / (1 + made.rate / 100) * +$('playSpeed').value, 0.25, 4);
  const g = (1 + want.volume / 100) / (1 + made.volume / 100);
  if (gainNode) gainNode.gain.setTargetAtTime(g, audioCtx.currentTime, 0.02); else player.volume = clamp(g, 0, 1);
}
function setStatus(s, msg = '', bad = false) { if (play) play.status = s; $('msg').textContent = msg; $('msg').classList.toggle('bad', bad); renderPlay(); }
function renderPlay() {
  const s = play ? play.status : 'idle';
  const [ic, label] = { idle: ['play', '전체 듣기'], ended: ['play', '전체 듣기'], loading: ['', '준비 중'], playing: ['pause', '잠시 멈춤'], paused: ['play', '이어 듣기'], error: ['again', '다시 시도'] }[s];
  document.querySelectorAll('[data-main]').forEach(b => { b.innerHTML = (ic ? icon(ic) : '') + label; b.classList.toggle('busy', s === 'loading'); });
  $('restart').hidden = !['playing', 'paused', 'error'].includes(s);
  $('stop').disabled = $('mStop').disabled = s === 'idle' || s === 'ended';
  const many = !!play && play.parts.length > 1;
  $('segNav').hidden = !many;
  if (play) { $('segNow').textContent = play.idx + 1; $('segAll').textContent = play.parts.length; }
  $('mSeg').textContent = many ? `${play.idx + 1}/${play.parts.length}` : '';
  document.querySelectorAll('[data-seg]').forEach(b => { b.disabled = !many || !play.parts[play.idx + +b.dataset.seg]; });
  if ('mediaSession' in navigator && play) navigator.mediaSession.playbackState = s === 'playing' ? 'playing' : 'paused';
}
function makePart(p, i) {
  if (i >= p.parts.length || p.made.has(i)) return;
  const job = renderPart(p.parts[i], isOn('liveMode') ? readOptions() : p.o, p);
  p.made.set(i, job);
  job.then(r => { p.offs[i + 1] = (p.offs[i] ?? 0) + r.pcm.length; }, () => { if (p.made.get(i) === job) p.made.delete(i); }); // 실패한 부분은 지워 다시 요청할 수 있게 함
}
async function playPart(p, i, ratio = 0) {
  if (p !== play || !p.parts[i]) return;
  const turn = ++p.turn, stale = () => p !== play || turn !== p.turn;
  p.idx = i; p.ratio = ratio; player.pause();
  setStatus('loading', p.parts.length > 1 ? `${i + 1}번째 부분을 준비하고 있습니다.` : '음성을 만들고 있습니다.');
  makePart(p, i); const job = p.made.get(i);
  for (let k = 1; k <= CONFIG.prefetch; k++) makePart(p, i + k);
  for (const k of p.made.keys()) if (k < i - 1 || k > i + CONFIG.prefetch) p.made.delete(k);
  try {
    const r = await job; if (stale()) return;
    const pcm = toInt16(createMixer({ start: p.offs[i] ?? 0, speaking: i > 0 })(r.pcm));
    p.cur = r; if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(wavBlob([pcm])); measure(pcm);
    await new Promise((ok, no) => { player.addEventListener('loadedmetadata', ok, { once: true }); player.addEventListener('error', no, { once: true }); player.src = audioUrl; });
    if (stale()) return;
    if (ratio > 0 && ratio < 0.98) player.currentTime = player.duration * ratio;
    applyLive(); renderFollow(r.cues); $('wv').hidden = false; drawWave(); mediaInfo();
    await player.play(); if (stale()) return;
    setStatus('playing'); tick();
  } catch (e) {
    if (stale() || e === STOPPED) return;
    if (e && e.name === 'NotAllowedError') return setStatus('paused', '준비되었습니다. 이어 듣기를 눌러 주세요.');
    setStatus('error', errorText(e), true);
  }
}
const errorText = e => e && e.connect ? '음성 서버에 연결하지 못했습니다. Microsoft Edge로 열었는지, 인터넷과 기기 시계가 맞는지 확인해 주세요.' : '음성을 받지 못했습니다. 인터넷을 확인하고 다시 시도해 주세요.';

function startPlay(text, { speaker = null, idx = 0, ratio = 0, o } = {}) {
  const parts = buildParts(tokenize(text, speaker));
  if (!parts.length) return toast('읽을 글이 없습니다.');
  clearTimeout(liveTimer); if (play) play.stopped = true;
  liveGain();
  const keep = play && play.text === text ? play.offs : [0];
  play = { text, speaker, parts, o: o || readOptions(), made: new Map(), offs: keep, idx: 0, turn: 0, status: 'loading', stopped: false, changed: false };
  playPart(play, Math.min(idx, parts.length - 1), ratio);
}
const again = () => startPlay(play.text, { speaker: play.speaker, idx: play.idx, ratio: player.duration ? player.currentTime / player.duration : 0 });
function stopPlay() {
  clearTimeout(liveTimer); if (play) { play.stopped = true; play = null; }
  player.pause(); if (player.src) player.currentTime = 0;
  $('msg').textContent = ''; $('msg').classList.remove('bad'); clearHighlight(); renderPlay(); drawWave();
}
function mainAction() {
  const s = play ? play.status : 'idle';
  if (s === 'loading') return;
  if (s === 'playing') return player.pause();
  if (s === 'paused') { if (play.changed) return again(); liveGain(); return void player.play(); }
  if (s === 'error') return void playPart(play, play.idx, play.ratio);
  startPlay(t.value);
}
// 다시 만들어야 하는 설정이 바뀌었을 때
function changed() {
  if (!play || !isOn('liveMode') || play.status === 'ended') return;
  if (play.status === 'paused') { play.changed = true; return; }
  clearTimeout(liveTimer); liveTimer = setTimeout(() => { if (!play) return; if (play.status === 'paused') play.changed = true; else if (play.status !== 'ended') again(); }, 450);
}
player.onplay = () => { if (play && play.status !== 'loading') { setStatus('playing'); tick(); } };
player.onpause = () => { if (playing() && !player.ended) setStatus('paused'); };
player.onended = () => {
  if (!play) return;
  if (play.parts[play.idx + 1]) playPart(play, play.idx + 1);
  else if (loop) playPart(play, 0);
  else { setStatus('ended', '끝까지 들었습니다.'); clearHighlight(); }
};
document.querySelectorAll('[data-main]').forEach(b => { b.onclick = mainAction; });
document.querySelectorAll('[data-seg]').forEach(b => { b.onclick = () => play && playPart(play, play.idx + +b.dataset.seg); });
$('restart').onclick = () => startPlay(t.value);
$('stop').onclick = $('mStop').onclick = stopPlay;
$('playCur').onclick = () => { const i = t.selectionStart; startPlay(t.value.slice(i), { speaker: speakerAt(t.value, i) }); };
const playSelection = () => { const a = t.selectionStart, b = t.selectionEnd; startPlay(t.value.slice(a, b), { speaker: speakerAt(t.value, a) }); };
$('playSel').onclick = () => t.selectionStart < t.selectionEnd ? playSelection() : toast('들을 부분을 먼저 끌어서 골라 주세요.');
$('loop').onclick = () => { loop = !loop; $('loop').setAttribute('aria-pressed', loop); };
$('playSpeed').onchange = () => { applyLive(); saveState(); };
function mediaInfo() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: active().title, artist: voiceLabel(voiceId), album: CONFIG.appName });
  const set = (k, f) => { try { navigator.mediaSession.setActionHandler(k, f); } catch {} };
  set('play', mainAction); set('pause', () => player.pause());
  set('previoustrack', () => play && playPart(play, play.idx - 1)); set('nexttrack', () => play && playPart(play, play.idx + 1));
}

/* 파형과 따라 읽기 */
function measure(pcm) { const n = 400, step = Math.max(1, Math.floor(pcm.length / n)); peaks = Array.from({ length: n }, (_, i) => { let p = 0; for (let j = i * step; j < Math.min(pcm.length, (i + 1) * step); j += 6) p = Math.max(p, Math.abs(pcm[j])); return p / 32767; }); }
function drawWave() {
  const c = $('wave'), w = $('waveBox').clientWidth, h = $('waveBox').clientHeight; if (!w || !peaks) return;
  const r = devicePixelRatio || 1; if (c.width !== Math.round(w * r)) c.width = Math.round(w * r); if (c.height !== Math.round(h * r)) c.height = Math.round(h * r);
  const g = c.getContext('2d'), css = getComputedStyle(document.documentElement), a = css.getPropertyValue('--gotx'), b = css.getPropertyValue('--line'), at = player.duration ? player.currentTime / player.duration : 0, bars = Math.floor(w / 6);
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  for (let i = 0; i < bars; i++) { let p = 0; for (let j = Math.floor(i * 400 / bars); j < Math.max(1 + Math.floor(i * 400 / bars), (i + 1) * 400 / bars); j++) p = Math.max(p, peaks[j] || 0); const bh = Math.max(4, p * (h - 4)); g.fillStyle = i / bars <= at && at ? a : b; g.beginPath(); g.roundRect(i * 6, (h - bh) / 2, 3.5, bh, 2); g.fill(); }
}
function showTime() { $('time').textContent = `${fmtTime(player.currentTime)} / ${fmtTime(player.duration || 0)}`; const pc = player.duration ? Math.round(player.currentTime / player.duration * 100) : 0; $('waveBox').setAttribute('aria-valuenow', pc); $('waveBox').setAttribute('aria-valuetext', fmtTime(player.currentTime)); }
function tick() { cancelAnimationFrame(raf); showTime(); drawWave(); highlight(player.currentTime); if (playing()) raf = requestAnimationFrame(tick); }
function seek(sec) { if (!play || !player.duration) return; player.currentTime = clamp(sec, 0, player.duration - 0.05); tick(); }
$('waveBox').onclick = e => { const r = $('waveBox').getBoundingClientRect(); seek((e.clientX - r.left) / r.width * player.duration); };
$('waveBox').onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); seek(player.currentTime + d); } };
addEventListener('resize', drawWave);

function renderFollow(cues) {
  wordEls = []; cueEls = []; onWord = onCue = -1;
  $('followList').replaceChildren(...cues.map((c, ci) => {
    const row = el('div', 'cue'); row.tabIndex = 0; row.setAttribute('role', 'button'); row.dataset.at = c.start;
    if (c.speaker) row.append(el('span', `tg c${colorOf(c.speaker)}`, c.speaker));
    const ws = el('span', 'ws');
    if (c.words.length) c.words.forEach((w, i) => { const s = el('span', 'w', w.text); s.dataset.at = w.start; if (i) ws.append(' '); ws.append(s); wordEls.push({ s, a: w.start, b: w.end, ci }); }); else ws.textContent = c.text;
    row.append(ws, el('span', 'tm', fmtTime(c.start))); cueEls.push({ row, a: c.start, b: c.end }); return row;
  }));
}
const jump = e => { const x = e.target.closest('[data-at]'); if (!x || !play) return; seek(+x.dataset.at); if (player.paused && play.status === 'paused') mainAction(); };
$('followList').onclick = jump;
$('followList').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(e); } };
function highlight(at) {
  const w = wordEls.findIndex(x => at >= x.a - 0.04 && at <= x.b + 0.06);
  if (w !== onWord) { wordEls[onWord]?.s.classList.remove('on'); wordEls[w]?.s.classList.add('on'); onWord = w; }
  const c = w >= 0 ? wordEls[w].ci : cueEls.findIndex(x => at >= x.a - 0.05 && at <= x.b + 0.05);
  if (c !== onCue && c >= 0) { cueEls[onCue]?.row.classList.remove('on'); const r = cueEls[c].row, box = $('followList'); r.classList.add('on'); onCue = c; if (r.offsetTop < box.scrollTop || r.offsetTop + r.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = r.offsetTop - box.clientHeight / 3; }
}
function clearHighlight() { wordEls[onWord]?.s.classList.remove('on'); cueEls[onCue]?.row.classList.remove('on'); onWord = onCue = -1; }
$('followBtn').onclick = () => { const on = $('follow').hidden; $('follow').hidden = !on; $('followBtn').setAttribute('aria-expanded', on); $('followBtn').setAttribute('aria-pressed', on); };

/* ---------- 파일로 저장: 듣기와 따로 움직임 ---------- */
let exporting = null;
function srtTime(sec) { const ms = Math.max(0, Math.round(sec * 1000)), p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; }
const srt = rows => rows.map((r, i) => `${i + 1}\n${srtTime(r.start)} --> ${srtTime(r.end)}\n${r.text}\n`).join('\n');
function shortRows(cues) {
  const rows = [];
  for (const c of cues) {
    if (!c.words.length) { rows.push(c); continue; }
    let buf = [], n = 0; const flush = () => { if (buf.length) rows.push({ text: buf.map(w => w.text).join(' '), start: buf[0].start, end: buf[buf.length - 1].end }); buf = []; n = 0; };
    for (const w of c.words) { if (buf.length && n + w.text.length > CONFIG.subtitleChars) flush(); buf.push(w); n += w.text.length + 1; }
    flush();
  }
  return rows;
}
function download(blob, ext) {
  const a = el('a'); a.href = URL.createObjectURL(blob);
  a.download = `${($('fileName').value.trim() || active().title).replace(/[\\/:*?"<>|]/g, '').trim() || '소리원고'}.${ext}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function exportFile(kind) {
  if (exporting) return toast('다른 파일을 저장하고 있습니다.');
  const parts = buildParts(tokenize(t.value)); if (!parts.length) return toast('저장할 글이 없습니다.');
  const job = exporting = { stopped: false }, o = readOptions(), mix = createMixer({ edges: true }), sound = kind === 'mp3' || kind === 'wav', out = [], cues = [];
  const enc = kind === 'mp3' ? new lamejs.Mp3Encoder(1, SR, 128) : null; let at = 0;
  player.pause(); $('exp').hidden = false; document.querySelectorAll('[data-exp]').forEach(b => { b.disabled = true; });
  try {
    for (let i = 0; i < parts.length; i++) {
      $('expText').textContent = `저장할 파일을 만들고 있습니다. ${i + 1} / ${parts.length}`; $('expBar').style.width = i / parts.length * 100 + '%';
      const r = await renderPart(parts[i], o, job); if (job.stopped) throw STOPPED;
      cues.push(...r.cues.map(c => ({ ...c, start: c.start + at, end: c.end + at, words: c.words.map(w => ({ ...w, start: w.start + at, end: w.end + at })) })));
      at += r.pcm.length / SR;
      if (sound) {
        const pcm = toInt16(mix(r.pcm, i === parts.length - 1));
        if (!enc) out.push(pcm);
        else for (let j = 0, n = 0; j < pcm.length; j += 1152) { const b = enc.encodeBuffer(pcm.subarray(j, j + 1152)); if (b.length) out.push(b); if (++n % 60 === 0) { await wait(0); if (job.stopped) throw STOPPED; } }
      }
    }
    if (enc) { out.push(enc.flush()); download(new Blob(out, { type: 'audio/mpeg' }), 'mp3'); }
    else if (kind === 'wav') download(wavBlob(out), 'wav');
    else download(new Blob([srt(kind === 'srt' ? cues.map(c => ({ ...c, text: (c.speaker ? `[${c.speaker}] ` : '') + c.text })) : shortRows(cues))], { type: 'text/plain;charset=utf-8' }), 'srt');
    toast({ mp3: 'MP3 파일을 저장했습니다.', wav: 'WAV 파일을 저장했습니다.', srt: '자막 파일을 저장했습니다.', shorts: '짧은 자막 파일을 저장했습니다.' }[kind]);
  } catch (e) { if (e !== STOPPED) { $('msg').textContent = '저장하지 못했습니다. ' + errorText(e); $('msg').classList.add('bad'); } else toast('저장을 취소했습니다.'); }
  exporting = null; $('exp').hidden = true; document.querySelectorAll('[data-exp]').forEach(b => { b.disabled = false; });
}
document.querySelectorAll('[data-exp]').forEach(b => { b.onclick = () => exportFile(b.dataset.exp); });
$('expCancel').onclick = () => { if (exporting) exporting.stopped = true; };

/* ---------- 원고 칸 ---------- */
let lineKeys = [];
function lineHtml(line, color) {
  const re = /\[\s*\d+(?:\.\d+)?\s*(?:s|초)\s*\]|\[([^\[\]\n]{1,16})\](?:\s*:)?|(?:[ \u3000]{2})+/gi; let html = '', last = 0, m;
  const plain = s => s ? (color >= 0 ? `<span class="h${color}">${esc(s)}</span>` : esc(s)) : '';
  while ((m = re.exec(line))) {
    const c = m[1] !== undefined ? colorOf(m[1]) : -1;
    if (m[1] !== undefined && c < 0) continue;
    html += plain(line.slice(last, m.index));
    if (c >= 0) { color = c; html += `<span class="g${c}">${esc(m[0])}</span>`; } else html += `<span class="hp">${esc(m[0])}</span>`;
    last = re.lastIndex;
  }
  return [html + plain(line.slice(last)) || '\u200b', color];
}
function renderBackdrop(raw) { // 바뀐 줄만 다시 그림
  let color = -1; const next = raw.split('\n').map(l => { const r = lineHtml(l, color); color = r[1]; return r[0]; }), old = lineKeys, box = $('backdrop');
  let a = 0; while (a < old.length && a < next.length && old[a] === next[a]) a++;
  let b = 0; while (b < old.length - a && b < next.length - a && old[old.length - 1 - b] === next[next.length - 1 - b]) b++;
  for (let i = old.length - b - 1; i >= a; i--) box.children[i].remove();
  const ref = box.children[a] || null, frag = document.createDocumentFragment();
  for (let i = a; i < next.length - b; i++) { const d = el('div'); d.innerHTML = next[i]; frag.append(d); }
  box.insertBefore(frag, ref); lineKeys = next; syncBackdrop();
}
function syncBackdrop() { const b = $('backdrop'); b.style.width = t.clientWidth + 'px'; b.style.height = t.clientHeight + 'px'; b.scrollTop = t.scrollTop; }
t.addEventListener('scroll', syncBackdrop); new ResizeObserver(syncBackdrop).observe(t);

function renderStats() {
  const tokens = tokenize(t.value); let pause = 0, chars = 0;
  for (const k of tokens) if (k.type === 'pause') pause += k.sec; else if (k.type === 'text') chars += k.value.replace(/\s/g, '').length;
  const sec = chars / (5.2 * Math.max(0.4, 1 + $('rate').value / 100)) + pause;
  $('stats').innerHTML = `<span><b>${t.value.length.toLocaleString()}</b>자</span><span>예상 <b>${fmtTime(Math.round(sec))}</b></span><span>쉼 <b>${+pause.toFixed(1)}초</b></span>`;
  if (!$('flowWrap').hidden) $('flow').replaceChildren(...tokens.map(k => k.type === 'text' ? document.createTextNode(k.value) : k.type === 'pause' ? el('mark', 'p', k.label) : el('mark', `c${colorOf(k.tag)}`, k.tag)));
}
let statTimer;
function refresh() { renderBackdrop(t.value); clearTimeout(statTimer); if (t.value.length < 8000) renderStats(); else statTimer = setTimeout(renderStats, 200); }
t.addEventListener('input', () => { markDirty(); refresh(); });

// 되돌리기(Ctrl+Z)가 되도록 넣기
function insert(str) { t.focus(); if (!document.execCommand('insertText', false, str)) { t.setRangeText(str, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); } }
function replaceAll(str) { t.focus(); t.select(); if (!document.execCommand(str ? 'insertText' : 'delete', false, str)) { t.value = str; t.dispatchEvent(new Event('input')); } }
document.querySelectorAll('[data-ins]').forEach(b => { b.onclick = () => insert(b.dataset.ins); });
$('clean').onclick = () => {
  const s = t.value.replace(/https?:\/\/\S+/g, '').replace(/^#{1,6}\s+/gm, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/^\s*[-*•]\s+/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (s === t.value) return toast('정리할 것이 없습니다.'); replaceAll(s); toast('정리했습니다. Ctrl+Z로 되돌릴 수 있습니다.');
};
async function loadFile(f) {
  if (!f) return; const text = await f.text(), name = f.name.replace(/\.[^.]+$/, '');
  if (openNew(name, text)) toast(`"${name}"을 새 원고로 열었습니다.`);
}
$('openFile').onclick = () => $('file').click();
$('file').onchange = e => { loadFile(e.target.files[0]); e.target.value = ''; };
const box = $('edbox');
box.ondragover = e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); box.classList.add('drag'); } };
box.ondragleave = e => { if (!box.contains(e.relatedTarget)) box.classList.remove('drag'); };
box.ondrop = e => { box.classList.remove('drag'); if (e.dataTransfer.files.length) { e.preventDefault(); loadFile(e.dataTransfer.files[0]); } };

/* 높이 조절: 정하지 않으면 화면에 맞춰 늘어남 */
const applyHeight = () => { box.classList.toggle('fixed', !!editorHeight); box.style.height = editorHeight; syncBackdrop(); };
let drag = null; const rz = $('resizer');
rz.onpointerdown = e => { drag = { y: e.clientY, h: box.offsetHeight }; rz.setPointerCapture(e.pointerId); rz.classList.add('on'); };
rz.onpointermove = e => { if (!drag || e.clientY === drag.y) return; editorHeight = Math.max(200, Math.round(drag.h + e.clientY - drag.y)) + 'px'; applyHeight(); };
rz.onpointerup = rz.onpointercancel = () => { if (drag) { drag = null; rz.classList.remove('on'); saveState(); } };
rz.ondblclick = () => { editorHeight = ''; applyHeight(); saveState(); toast('원고 칸을 화면에 맞췄습니다.'); };

/* 더 보기 */
const menu = on => { $('more').hidden = !on; $('moreBtn').setAttribute('aria-expanded', on); };
$('moreBtn').onclick = e => { e.stopPropagation(); menu($('more').hidden); };
document.addEventListener('click', e => { if (!e.target.closest('.menuwrap')) menu(false); });
const flow = on => { $('flowWrap').hidden = !on; $('flowLab').textContent = on ? '미리보기 닫기' : '쉼과 화자 미리보기'; renderStats(); };
$('flowClose').onclick = () => flow(false);
$('more').onclick = async e => {
  const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; menu(false);
  if (m === 'txt') { download(new Blob([t.value], { type: 'text/plain;charset=utf-8' }), 'txt'); toast('원고를 텍스트로 저장했습니다.'); }
  if (m === 'space') insert('  ');
  if (m === 'flow') flow($('flowWrap').hidden);
  if (m === 'clear' && t.value && await ask({ title: '원고를 비울까요?', text: '비운 뒤에도 Ctrl+Z로 되돌릴 수 있습니다.', ok: '비우기' })) replaceAll('');
  if (m === 'demo') {
    const [a, b, c] = [0, 1, 2].map(i => (speakers[i] || speakers[0]).tag);
    if (openNew('대화문 예시', `[${a}] 안녕하세요! 오늘은 조선의 건국을 알아보겠습니다. [0.5s]\n[${b}] 1392년의 일이지요. 이성계가 새 나라를 세웠습니다. [1s]\n[${c}] 저는 도읍 이야기를 준비했습니다. 1394년에 한양으로 옮겼습니다.`)) toast('예시를 새 원고로 열었습니다. 쓰던 원고는 원고 목록에 있습니다.');
  }
};

/* ---------- 목소리 ---------- */
const LANG = { ko: '한국어', en: '영어', ja: '일본어', zh: '중국어', es: '스페인어', fr: '프랑스어', de: '독일어', it: '이탈리아어', pt: '포르투갈어', ru: '러시아어', vi: '베트남어', th: '태국어', id: '인도네시아어', ar: '아랍어', hi: '힌디어', tr: '튀르키예어', nl: '네덜란드어', pl: '폴란드어', sv: '스웨덴어', uk: '우크라이나어' };
const PLACE = { 'ko-KR': '한국', 'ja-JP': '일본', 'en-US': '미국', 'en-GB': '영국', 'en-AU': '호주', 'en-CA': '캐나다', 'en-IN': '인도', 'zh-CN': '간체', 'zh-TW': '대만', 'zh-HK': '홍콩', 'es-ES': '스페인', 'es-MX': '멕시코', 'pt-BR': '브라질', 'pt-PT': '포르투갈', 'fr-FR': '프랑스', 'fr-CA': '캐나다', 'de-DE': '독일', 'de-AT': '오스트리아' };
const BUILTIN = 'ko-KR-SunHi:F ko-KR-InJoon:M ko-KR-HyunsuMultilingual:M en-US-Aria:F en-US-Jenny:F en-US-Guy:M en-US-Christopher:M en-US-Eric:M en-US-Michelle:F en-US-Steffan:M en-US-Ana:F en-US-AvaMultilingual:F en-US-AndrewMultilingual:M en-US-EmmaMultilingual:F en-US-BrianMultilingual:M en-GB-Sonia:F en-GB-Libby:F en-GB-Ryan:M en-GB-Maisie:F en-AU-Natasha:F en-AU-William:M en-CA-Clara:F en-CA-Liam:M ja-JP-Nanami:F ja-JP-Keita:M zh-CN-Xiaoxiao:F zh-CN-Yunxi:M zh-CN-Xiaoyi:F zh-CN-Yunjian:M zh-TW-HsiaoChen:F zh-HK-HiuMaan:F fr-FR-Denise:F fr-FR-Henri:M fr-FR-VivienneMultilingual:F fr-FR-RemyMultilingual:M de-DE-Katja:F de-DE-Conrad:M de-DE-SeraphinaMultilingual:F de-DE-FlorianMultilingual:M es-ES-Elvira:F es-ES-Alvaro:M es-MX-Dalia:F it-IT-Elsa:F pt-BR-Francisca:F ru-RU-Svetlana:F vi-VN-HoaiMy:F th-TH-Premwadee:F'
  .split(' ').map(s => { const [n, g] = s.split(':'); return { ShortName: n + 'Neural', Locale: n.slice(0, 5), Gender: g === 'F' ? 'Female' : 'Male' }; });
let voices = BUILTIN, gender = 'all';
function voiceLabel(id) {
  const v = voices.find(x => x.ShortName === id), multi = id.includes('Multilingual'), name = id.split('-').pop().replace('Neural', '').replace('Multilingual', ''), loc = v ? v.Locale : id.split('-').slice(0, 2).join('-');
  return `${name} · ${v ? (v.Gender === 'Female' ? '여성' : '남성') + ' · ' : ''}${PLACE[loc] || LANG[loc.split('-')[0]] || loc}${multi ? ' · 다국어' : ''}`;
}
function fillSelect(sel, ids, cur) { // 고른 목소리가 목록에 없어도 바꾸지 않고 그대로 보여 줌
  const all = ids.includes(cur) || !cur ? ids : [cur, ...ids];
  sel.replaceChildren(...all.map(id => new Option((favs.has(id) ? '★ ' : '') + voiceLabel(id), id))); sel.value = cur;
}
function fillLang() {
  const n = new Map(); voices.forEach(v => { const c = v.Locale.split('-')[0].toLowerCase(); n.set(c, (n.get(c) || 0) + 1); });
  const pri = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'vi', 'th', 'id'], rank = c => pri.includes(c) ? pri.indexOf(c) : 99, cur = $('lang').value || saved.lang || voiceId.split('-')[0] + '-';
  const codes = [...n.keys()]; if (/^[a-z]+-$/.test(cur) && !n.has(cur.slice(0, -1))) codes.push(cur.slice(0, -1));
  codes.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  $('lang').replaceChildren(new Option('모든 언어', ''), new Option('즐겨찾기', '__fav__'), ...codes.map(c => new Option(LANG[c] || c.toUpperCase(), c + '-'))); $('lang').value = cur;
}
function matching() {
  const lang = $('lang').value, q = $('voiceSearch').value.trim().toLowerCase();
  return voices.filter(v => (lang === '__fav__' ? favs.has(v.ShortName) : v.ShortName.toLowerCase().startsWith(lang)) && (gender === 'all' || (gender === 'multi' ? v.ShortName.includes('Multilingual') : v.Gender === gender)) && (!q || (v.ShortName + ' ' + voiceLabel(v.ShortName)).toLowerCase().includes(q)))
    .map(v => v.ShortName).sort((a, b) => favs.has(b) - favs.has(a) || a.localeCompare(b));
}
function fillVoices() {
  const ids = matching(); fillSelect($('voice'), ids, voiceId);
  $('voiceCount').hidden = !!ids.length; $('voiceCount').textContent = '조건에 맞는 목소리가 없습니다. 지금 목소리는 그대로 둡니다.';
  $('fav').setAttribute('aria-pressed', favs.has(voiceId)); summary();
}
function setVoice(id) { if (!id || id === voiceId) return; voiceId = id; fillVoices(); saveState(); changed(); }
$('voice').onchange = () => setVoice($('voice').value);
$('lang').onchange = () => { const ids = matching(); if (ids.length && !ids.includes(voiceId)) setVoice(ids[0]); fillVoices(); saveState(); };
$('voiceSearch').oninput = fillVoices;
$('gender').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; gender = b.dataset.g; document.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); fillVoices(); };
$('fav').onclick = () => { favs.has(voiceId) ? favs.delete(voiceId) : favs.add(voiceId); fillVoices(); saveState(); };
$('sample').onclick = () => startPlay({ en: 'Hello. This is how your script will sound.', ja: 'こんにちは。この声で原稿を読みます。', zh: '你好，我会用这个声音朗读稿件。', ko: '안녕하세요. 이 목소리로 원고를 읽어 드립니다.' }[voiceId.split('-')[0]] || 'Hello. This is how your script will sound.');
async function fetchVoices(manual) {
  try {
    const r = await fetch(`${E.voices}?trustedclienttoken=${E.token}`), d = r.headers.get('date');
    if (d) { clockKnown = true; const diff = new Date(d) - Date.now(); clockOffset = Math.abs(diff) > 15000 ? diff : 0; }
    const list = await r.json(); if (!Array.isArray(list) || !list.length) throw 0;
    voices = list.filter(v => v && v.ShortName && v.Locale); if (manual) toast(`목소리 ${voices.length}개를 받았습니다.`);
  } catch { if (manual) toast('목록을 받지 못해 기본 목소리만 보여 드립니다.'); }
  fillLang(); fillVoices(); renderSpeakers();
}
$('refresh').onclick = () => fetchVoices(true);

/* ---------- 화자, 발음 사전 ---------- */
function renderSpeakers() {
  $('spkIns').replaceChildren(...speakers.map((s, i) => { const b = el('button', `pill spk c${i % 6}`, s.tag); b.title = `[${s.tag}] 넣기`; b.setAttribute('aria-label', `화자 ${s.tag} 넣기`); b.onclick = () => insert(`[${s.tag}] `); return b; }));
  const ids = voices.map(v => v.ShortName).sort((a, b) => b.startsWith('ko') - a.startsWith('ko') || a.localeCompare(b));
  $('spkList').replaceChildren(...speakers.map((s, i) => {
    const row = el('div', 'li'), tag = el('span', `tagb c${i % 6}`, s.tag), sel = el('select'), del = el('button', 'pill i');
    tag.style.cssText = 'display:grid;place-items:center'; sel.setAttribute('aria-label', `화자 ${s.tag}의 목소리`); fillSelect(sel, ids, s.voice);
    sel.onchange = () => { s.voice = sel.value; saveState(); changed(); };
    del.innerHTML = icon('x'); del.setAttribute('aria-label', `화자 ${s.tag} 빼기`);
    del.onclick = () => { if (speakers.length < 2) return toast('화자는 한 명 이상 있어야 합니다.'); speakers.splice(i, 1); renderSpeakers(); refresh(); saveState(); changed(); };
    row.append(tag, sel, del); return row;
  })); summary();
}
$('addSpk').onclick = () => {
  const tag = $('newSpk').value.replace(/[\[\]]/g, '').trim(); if (!tag) return toast('화자 이름을 적어 주세요.');
  if (speakerIndex(tag) >= 0) return toast('이미 있는 화자입니다.'); if (/^\d+(\.\d+)?\s*(s|초)$/i.test(tag)) return toast('쉼 표시와 같은 이름은 쓸 수 없습니다.');
  speakers.push({ tag, voice: voiceId }); $('newSpk').value = ''; renderSpeakers(); refresh(); saveState();
};
$('newSpk').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) $('addSpk').click(); };
function renderDict() {
  $('dictList').replaceChildren(...dict.map((d, i) => { const row = el('div', 'di'), b = el('button', 'pill i'); b.innerHTML = icon('x'); b.setAttribute('aria-label', `${d.from} 빼기`); b.onclick = () => { dict.splice(i, 1); renderDict(); saveState(); changed(); }; row.append(el('span', '', `${d.from} → ${d.to}`), b); return row; })); summary();
}
$('dictAdd').onclick = () => {
  const from = $('dictFrom').value.trim(), to = $('dictTo').value.trim(); if (!from || !to) return toast('원고 표기와 읽을 소리를 모두 적어 주세요.');
  const x = dict.find(d => d.from === from); if (x) x.to = to; else dict.push({ from, to });
  $('dictFrom').value = $('dictTo').value = ''; $('dictFrom').focus(); renderDict(); saveState(); changed();
};
$('dictTo').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) $('dictAdd').click(); };

/* ---------- 빠르기, 음색, 배경음악 ---------- */
const UNIT = { rate: '%', pitch: 'Hz', volume: '%', pause: '초', paraPause: '초', bgmVol: '%', duckAmt: '%' };
function summary() {
  SLIDERS.forEach(k => { const v = +$(k).value; $(k + 'Out').value = (v > 0 && ['rate', 'pitch', 'volume'].includes(k) ? '+' : '') + v + UNIT[k]; });
  $('sumVoice').textContent = voiceLabel(voiceId).split(' · ').slice(0, 2).join(' · ');
  $('sumParams').textContent = `속도 ${$('rateOut').value}`; $('sumSpk').textContent = speakers.map(s => s.tag).join(', ');
  $('sumTone').textContent = $('eqPreset').selectedOptions[0].text; $('sumBgm').textContent = bgm ? (isOn('bgmEnable') ? bgm.name : '꺼 둠') : '없음'; $('sumDict').textContent = dict.length ? dict.length + '개' : '없음';
  document.querySelectorAll('[data-p]').forEach(b => { const p = CONFIG.presets[b.dataset.p]; b.setAttribute('aria-pressed', Object.keys(p).every(k => +$(k).value === p[k])); });
}
let stateTimer; const saveSoon = () => { clearTimeout(stateTimer); stateTimer = setTimeout(saveState, 300); };
SLIDERS.forEach(k => { $(k).oninput = () => { summary(); if (k === 'rate' || k === 'volume') applyLive(); else changed(); if (k === 'rate' || /ause/.test(k)) renderStats(); saveSoon(); }; });
SWITCHES.forEach(k => { $(k).onclick = () => { setOn(k, !isOn(k)); summary(); saveState(); if (k === 'liveMode') applyLive(); else changed(); }; });
$('eqPreset').onchange = () => { summary(); saveState(); changed(); };
$('presets').onclick = e => { const p = CONFIG.presets[e.target.closest('[data-p]')?.dataset.p]; if (!p) return; Object.entries(p).forEach(([k, v]) => { $(k).value = v; }); summary(); renderStats(); applyLive(); saveState(); changed(); };
$('bgmPick').onclick = () => $('bgmFile').click();
$('bgmFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = await decoder.decodeAudioData(await f.arrayBuffer()), data = new Float32Array(d.length);
    for (let c = 0; c < d.numberOfChannels; c++) { const x = d.getChannelData(c); for (let i = 0; i < x.length; i++) data[i] += x[i] / d.numberOfChannels; }
    if (!data.length) throw 0; bgm = { data, name: f.name }; $('bgmName').textContent = `${f.name} (${fmtTime(data.length / SR)})`; $('bgmInfo').hidden = false; summary(); changed();
  } catch { toast('이 음악 파일은 열 수 없습니다. MP3나 WAV를 골라 주세요.'); }
};
$('bgmClear').onclick = () => { bgm = null; $('bgmInfo').hidden = true; summary(); changed(); };

/* ---------- 설정 접기 ---------- */
const panels = [...document.querySelectorAll('.pn')];
function applyPanels() {
  panels.forEach(p => { const off = collapsed.has(p.dataset.panel), b = p.querySelector('h3 button'); b.setAttribute('aria-expanded', !off); p.querySelector('.pb').hidden = off; });
  $('allPanels').textContent = panels.some(p => collapsed.has(p.dataset.panel)) ? '모두 펼치기' : '모두 접기';
}
panels.forEach(p => { p.querySelector('h3 button').onclick = () => { const k = p.dataset.panel; collapsed.has(k) ? collapsed.delete(k) : collapsed.add(k); applyPanels(); saveState(); }; });
$('allPanels').onclick = () => { const open = panels.some(p => collapsed.has(p.dataset.panel)); panels.forEach(p => open ? collapsed.delete(p.dataset.panel) : collapsed.add(p.dataset.panel)); applyPanels(); saveState(); };

/* ---------- 안내 창, 단축키 ---------- */
document.querySelectorAll('#guide section').forEach((s, i) => { const b = el('button', '', `${i + 1}. ${s.querySelector('h3').textContent}`); b.onclick = () => s.scrollIntoView({ behavior: 'smooth' }); $('toc').append(b); });
$('help').onclick = () => { $('guideDlg').showModal(); $('guide').scrollTop = 0; };
// 휴대폰·태블릿의 다른 브라우저에서는 같은 주소를 Edge 앱으로 넘기는 단추를 보여 줌(저절로 넘기면 브라우저가 막으므로 직접 누르게 함)
function edgeNotice() {
  const ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/Edg(A|iOS)?\//.test(ua) || localStorage.getItem('tts_edge_warn_hide') === new Date().toLocaleDateString('sv')) return;
  const move = (android || ios) && location.protocol === 'https:', here = location.host + location.pathname;
  const store = android ? 'https://play.google.com/store/apps/details?id=com.microsoft.emmx' : 'https://apps.apple.com/app/id1288723196';
  $('edgeP').textContent = '지금 쓰는 브라우저에서는 음성 서버가 응답하지 않아 소리가 나지 않을 수 있습니다. ' + (move ? '원고는 브라우저마다 따로 저장되니, 쓰기 전에 Edge로 옮겨 주세요.' : '원고 쓰기와 저장은 그대로 할 수 있습니다.');
  $('edgeOpen').hidden = $('edgeGet').hidden = !move;
  if (move) {
    $('edgeOpen').href = android ? `intent://${here}#Intent;scheme=https;package=com.microsoft.emmx;S.browser_fallback_url=${encodeURIComponent(store)};end` : 'microsoft-edge-https://' + here;
    $('edgeStore').href = store; $('edgeOk').textContent = '그냥 쓰기'; $('edgeOk').className = 'pill';
  }
  $('edgeDlg').showModal();
  if (move) $('edgeOpen').focus();
}
$('edgeHide').onclick = () => setOn('edgeHide', !isOn('edgeHide'));
$('edgeDlg').addEventListener('close', () => { if (isOn('edgeHide')) try { localStorage.setItem('tts_edge_warn_hide', new Date().toLocaleDateString('sv')); } catch {} });
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { if (!$('more').hidden) { menu(false); $('moreBtn').focus(); } else if (exporting) exporting.stopped = true; else stopPlay(); }
  if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); t.selectionStart < t.selectionEnd && document.activeElement === t ? playSelection() : startPlay(t.value); }
  if (e.code === 'Space' && play && (document.activeElement === document.body || !document.activeElement)) { e.preventDefault(); mainAction(); }
});

/* ---------- 시작 ---------- */
$('ver').textContent = `${CONFIG.appName} v${CONFIG.version} · ${CONFIG.date}`;
applyTheme(); applyPanels(); fillLang(); renderDict(); renderSpeakers(); fillVoices(); renderPlay(); showSave('ok');
applyHeight(); t.value = active().content; rememberActive(); refresh();
fetchVoices(false); edgeNotice();
})();
