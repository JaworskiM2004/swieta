// Escape room „Dwóch Mikołajów” – ekrany, stan gry, zegar.
import { t, getLang, setLang, onLang, langSwitch, snow, sfx, audio, $, h, toast, shakeEl, vibrate, norm, fmtTime, isMuted, setMuted, closeKeyboard } from '../common.js?v=2612111142';
import { icon } from '../icons.js?v=2612111142';
import { STORY, ROOMS, PUZZLES, PENALTY, byId, roomPuzzles, doorCode } from './data.js?v=2612111142';
import { WIDGETS } from './widgets.js?v=2612111142';
import { playGame } from './minigames.js?v=2612111142';

const KEY = 'swieta.escape.v1';
const app = $('#app');
const L = (pl, en) => (getLang() === 'pl' ? pl : en);

// ---------------------------------------------------------------- Stan
// w = stan widżetów (przetarta szyba, ułożone planety…), typed = wpisane, niewysłane odpowiedzi, doorWrong = błędne kody drzwi
const fresh = () => ({ team: '', startedAt: 0, endedAt: 0, room: 0, intro: {}, solved: {}, hints: {}, skips: {}, unlocked: {}, w: {}, typed: {}, doorWrong: 0 });
let S = load();
function load() { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); } }
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
const penalty = () => Object.keys(S.hints).length * PENALTY.hint + Object.keys(S.skips).length * PENALTY.skip + (S.doorWrong || 0) * PENALTY.door;
const elapsed = () => ((S.endedAt || Date.now()) - S.startedAt);
const total = () => elapsed() + penalty();

// ---------------------------------------------------------------- Router
let screen = null;
function render() {
  document.querySelectorAll('.sheet,.menu,.reveal').forEach((e) => e.remove());
  document.body.style.setProperty('--accent', S.room < 3 ? ROOMS[S.room].hue : 'var(--gold)');
  if (!S.startedAt) return show(S.team ? howtoScreen() : introScreen());
  if (S.room >= ROOMS.length) return finale();
  if (!S.intro[S.room]) return show(roomIntro());
  show(roomScreen());
}
function show(el) { app.innerHTML = ''; app.append(el); screen = el; }
onLang(() => {
  const open = document.querySelector('.sheet[data-pid]')?.dataset.pid, door = !!document.querySelector('.sheet[data-door]');
  render(); if (open) openPuzzle(open, true); else if (door) openDoor(true);
});

// ---------------------------------------------------------------- Start
function introScreen() {
  const el = h(`<div class="col grow intro">
    <div class="moon"></div>
    <div class="top"><div class="brand">${icon('star', 16)} ${L('Świąteczna gra', 'Christmas game')}</div></div>
    <div class="col rise">
      <h1 class="hero-title">${t(STORY.title)}</h1>
      <div class="hero-kicker">${t(STORY.kicker)}</div>
    </div>
    <p class="story rise" style="animation-delay:.1s">${t(STORY.intro)}</p>
    <div class="col rise" style="animation-delay:.3s">
      <input class="field" id="team" maxlength="24" enterkeyhint="go" placeholder="${L('Nazwa drużyny', 'Team name')}" value="${escapeHtml(S.team || '')}" autocomplete="off">
      <button class="btn wide" id="go">${L('Dalej', 'Next')} →</button>
    </div>
  </div>`);
  el.querySelector('.top').append(langSwitch());
  const go = el.querySelector('#go'), team = el.querySelector('#team');
  go.onclick = () => {
    const name = team.value.trim();
    if (!name) { shakeEl(team); team.focus(); return; }
    audio(); sfx('unlock');
    S = { ...fresh(), team: name };
    save(); render();
  };
  team.addEventListener('keydown', (e) => e.key === 'Enter' && go.click());
  return el;
}

// ---------------------------------------------------------------- Instrukcja
function howtoScreen() {
  const el = h(`<div class="col grow howto">
    <div class="bar"><div class="where"><small>${escapeHtml(S.team)}</small><b>${L('Jak grać', 'How to play')}</b></div><span class="ls"></span></div>
    <div class="steps">${STORY.howto.map((r, i) => `<div class="step rise" style="animation-delay:${i * 0.07}s"><span class="si">${icon(r.icon, 22)}</span><span>${t(r)}</span></div>`).join('')}</div>
    <div class="row" style="gap:10px">
      <button class="btn ghost" id="back" style="flex:.45">${icon('back', 18)}</button>
      <button class="btn" id="start" style="flex:1">${L('Start – włączamy zegar', 'Start the clock')} ✦</button>
    </div>
  </div>`);
  el.querySelector('.ls').append(langSwitch());
  el.querySelector('#back').onclick = () => { S.team = ''; save(); render(); };
  el.querySelector('#start').onclick = () => { audio(); sfx('unlock'); S.startedAt = Date.now(); save(); render(); };
  return el;
}

// ---------------------------------------------------------------- Wejście do pokoju
function roomIntro() {
  const R = ROOMS[S.room];
  const ico = ['gift', 'orbit', 'reindeer'][S.room];
  const el = h(`<div class="col grow roomintro">
    <div class="glyph pop">${icon(ico, 48)}</div>
    <div class="num rise">${L('Próba', 'Trial')} ${S.room + 1} / 3</div>
    <h1 class="rise" style="animation-delay:.1s">${t(R.name)}</h1>
    <p class="rise" style="animation-delay:.25s">${t(R.intro)}</p>
    <div class="sig rise" style="animation-delay:.4s">— M. Kopernik</div>
    <button class="btn wide rise" style="animation-delay:.55s; max-width:380px">${L('Wchodzimy', 'Enter')}</button>
  </div>`);
  el.querySelector('button').onclick = () => { S.intro[S.room] = 1; save(); sfx('tap'); render(); };
  return el;
}

// ---------------------------------------------------------------- Pokój
function topBar() {
  const R = ROOMS[S.room];
  const el = h(`<div class="bar">
    <div class="where"><small>${L('Pokój', 'Room')} ${S.room + 1}/3 · ${escapeHtml(S.team)}</small><b>${t(R.name)}</b></div>
    <div class="row" style="gap:8px">
      <div class="chip timer">${icon('hourglass', 15)}<span class="tv">${fmtTime(total())}</span></div>
      <button class="iconbtn" aria-label="menu">${icon('menu', 20)}</button>
    </div>
  </div>`);
  el.querySelector('.iconbtn').onclick = openMenu;
  return el;
}
setInterval(() => document.querySelectorAll('.tv').forEach((e) => (e.textContent = fmtTime(total()))), 500);

function roomScreen() {
  const ps = roomPuzzles(S.room);
  const done = ps.filter((p) => S.solved[p.id]).length;
  const el = h(`<div class="col grow room"></div>`);
  el.append(topBar());
  el.append(h(`<div class="room-head"><span class="muted" style="font-size:14px">${L('Znajdźcie 4 cyfry kodu', 'Find the 4 code digits')}</span>
    <div class="progress">${ps.map((p) => `<i class="${S.solved[p.id] ? 'on' : ''}"></i>`).join('')}</div></div>`));
  const tiles = h('<div class="tiles"></div>');
  ps.forEach((p, i) => {
    const solved = S.solved[p.id];
    const tile = h(`<button class="tile ${solved ? 'done' : ''}" style="animation-delay:${i * 0.06}s">
      <span class="tico">${icon(p.icon, 26)}</span>
      <span class="digit ${solved ? '' : 'q'}">${solved ? p.digit : '?'}</span><span class="wm">${icon(p.icon, 120)}</span>
      <span><b>${t(p.title)}</b><br><small>${solved ? (S.skips[p.id] ? `<span class="skipped">${L('pominięta', 'skipped')}</span>` : L('rozwiązana', 'solved')) : L('do rozwiązania', 'unsolved')}</small></span>
    </button>`);
    tile.onclick = () => { sfx('tap'); openPuzzle(p.id); };
    tiles.append(tile);
  });
  el.append(tiles);
  const R = ROOMS[S.room];
  const door = h(`<div class="card doorbar">
    <div class="seq">${R.door.map((id) => `<span>${icon(byId[id].icon, 22)}</span>`).join('')}</div>
    <button class="btn">${icon('lock', 20)} ${L('Drzwi', 'Door')}</button>
  </div>`);
  door.querySelector('.btn').onclick = () => { sfx('tap'); openDoor(); };
  if (done === 4) door.querySelector('.btn').classList.add('pulse');
  el.append(door);
  return el;
}

// ---------------------------------------------------------------- Zagadka
let cleanup = null;
// Przycisk „wstecz” telefonu: zamyka otwartą zagadkę / drzwi / menu, zamiast wyrzucać z gry.
function pushBack(el) { if (!history.state?.sheet) history.pushState({ sheet: 1 }, ''); el.dataset.back = 1; }
addEventListener('popstate', () => {
  const m = document.querySelector('.menu'); if (m) { m.remove(); return; }
  const sh = [...document.querySelectorAll('.sheet:not([data-closing])')].pop();
  if (sh && !document.querySelector('.catch,.reveal')) { sh.dataset.popped = 1; sh.querySelector('.back')?.click(); }
});
function closeSheet(sheet, then) {
  if (sheet.dataset.closing) return;
  sheet.dataset.closing = 1;
  if (sheet.dataset.back && !sheet.dataset.popped && history.state?.sheet) history.back();
  cleanup?.(); cleanup = null;
  sheet.classList.add('out');
  setTimeout(() => { sheet.remove(); then?.(); }, 220);
}
function openPuzzle(id, instant) {
  const p = byId[id];
  const solved = () => !!S.solved[p.id];
  const sheet = h(`<div class="sheet" data-pid="${p.id}"><div class="inner">
    <div class="head">
      <button class="iconbtn back" aria-label="back">${icon('back', 22)}</button>
      <div class="tt"><small>${t(ROOMS[p.room].name)}</small><h2>${t(p.title)}</h2></div>
      <div class="chip timer" style="margin-left:auto">${icon('hourglass', 15)}<span class="tv">${fmtTime(total())}</span></div>
      <span class="ls"></span>
    </div>
    <div class="body"><p class="ptext">${t(p.text)}</p><div class="widget"></div><div class="extra col"></div></div>
    <div class="foot col" style="gap:8px"></div>
  </div></div>`);
  if (instant) sheet.style.animation = 'none';
  sheet.querySelector('.ls').append(langSwitch());
  document.body.append(sheet);
  pushBack(sheet);
  sheet.querySelector('.back').onclick = () => { sfx('tap'); closeSheet(sheet, render); };

  const widgetEl = sheet.querySelector('.widget');
  const extra = sheet.querySelector('.extra');
  const foot = sheet.querySelector('.foot');
  // saved / keep(): postęp w widżecie zapisany na telefonie – po wyjściu i powrocie nic nie trzeba robić od nowa
  const api = { solved: solved(), solve: () => win(), saved: S.w[p.id], keep: (v) => { S.w[p.id] = v; save(); } };
  cleanup = WIDGETS[p.type] ? WIDGETS[p.type](widgetEl, p, api) : null;

  function drawExtra() {
    extra.innerHTML = '';
    if (S.hints[p.id]) extra.append(h(`<div class="hintbox">${icon('bulbHint', 18)}<span>${t(p.hint)}</span></div>`));
    if (solved()) {
      const ans = p.sol ? decodeSol(p.sol) : '';
      extra.append(h(`<div class="solvedbox"><span>${S.skips[p.id] ? L('Pominięte', 'Skipped') : L('Rozwiązane', 'Solved')}${ans ? ` · ${L('odpowiedź', 'answer')}: <strong>${escapeHtml(ans)}</strong>` : ''}</span><b>${p.digit}</b></div>`));
    }
  }
  function drawFoot() {
    foot.innerHTML = '';
    if (solved()) {
      const b = h(`<button class="btn wide">${L('Wróć do pokoju', 'Back to the room')}</button>`);
      b.onclick = () => closeSheet(sheet, render);
      foot.append(b);
      return;
    }
    if (p.input && p.game && !S.unlocked[p.id]) {
      const lockBtn = h(`<button class="btn wide seal">${icon('lock', 20)} ${L('Odblokuj pole odpowiedzi', 'Unlock the answer box')}</button>`);
      lockBtn.onclick = async () => { if (lockBtn.disabled) return; lockBtn.disabled = true; audio(); sfx('tap'); await playGame(p.game); S.unlocked[p.id] = 1; save(); drawFoot(); };
      foot.append(lockBtn);
    } else if (p.input) {
      const row = h(`<form class="answer"><input class="field" enterkeyhint="go" inputmode="${p.input === 'number' ? 'numeric' : 'text'}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${L('Odpowiedź', 'Answer')}"><button class="btn" aria-label="check">${icon('check', 22)}</button></form>`);
      const inp = row.querySelector('input');
      inp.value = S.typed[p.id] || '';
      inp.addEventListener('input', () => { S.typed[p.id] = inp.value; save(); });
      row.onsubmit = async (e) => {
        e.preventDefault();
        const v = norm(inp.value);
        if (!v) return shakeEl(inp);
        closeKeyboard();
        if (accepts(p, inp.value)) { delete S.typed[p.id]; win(); }
        else { sfx('wrong'); shakeEl(row); toast(L('To nie to – spróbujcie jeszcze raz', 'Not quite – try again')); }
      };
      foot.append(row);
    }
    const acts = h(`<div class="actions">
      <button class="btn ghost hintb" ${S.hints[p.id] ? 'disabled' : ''}>${icon('bulbHint', 17)} ${L('Podpowiedź', 'Hint')} <span class="pen">+1:00</span></button>
      <button class="btn ghost skipb">${icon('skip', 17)} ${L('Pomiń', 'Skip')} <span class="pen">+3:00</span></button>
    </div>`);
    const hb = acts.querySelector('.hintb'), sb = acts.querySelector('.skipb');
    let armH = false, armS = false;
    hb.onclick = () => {
      if (!armH) { armH = true; hb.innerHTML = `${L('Na pewno? +1 min', 'Sure? +1 min')}`; setTimeout(() => { armH = false; drawFoot(); }, 2600); return; }
      S.hints[p.id] = 1; save(); sfx('hint'); flyPenalty(hb, '+1:00'); drawExtra(); drawFoot();
    };
    sb.onclick = () => {
      if (!armS) { armS = true; sb.innerHTML = `${L('Na pewno? +3 min', 'Sure? +3 min')}`; setTimeout(() => { armS = false; drawFoot(); }, 2600); return; }
      S.skips[p.id] = 1; save(); flyPenalty(sb, '+3:00'); win(true);
    };
    foot.append(acts);
  }
  function win(skipped) {
    if (solved()) return;
    S.solved[p.id] = 1; save();
    api.solved = true;
    if (!skipped) sfx('ok'); else sfx('tap');
    vibrate([20, 60, 40]);
    revealDigit(p, () => { drawExtra(); drawFoot(); });
  }
  drawExtra(); drawFoot();
}
// Czy odpowiedź jest dobra? Liczby: dokładnie ta liczba (może być z dopiskiem, np. „1233 r.”).
// Słowa: odpowiedź zawiera rdzeń (marynarz → marynarzem, „to był marynarz”), od 5 liter wybaczamy jedną literówkę.
function accepts(p, raw) {
  const n = norm(raw);
  if (!n || n.length > 30) return false;
  const nums = String(raw).match(/\d+/g) || [];
  return decodeSol(p.ok || '').split('|').filter(Boolean).some((a) =>
    /^\d+$/.test(a) ? nums.length === 1 && nums[0] === a : n.includes(a) || (a.length >= 5 && nearIn(n, a)));
}
function nearIn(n, a) {
  for (let len = a.length - 1; len <= a.length + 1; len++) for (let i = 0; i + len <= n.length; i++) if (typo(n.slice(i, i + len), a) <= 1) return true;
  return false;
}
function typo(s, t) { // odległość edycyjna (z zamianą sąsiednich liter)
  const d = Array.from({ length: s.length + 1 }, (_, i) => Array.from({ length: t.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= s.length; i++) for (let j = 1; j <= t.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[s.length][t.length];
}
function decodeSol(s) { try { return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); } catch { return ''; } }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function flyPenalty(near, txt) {
  const r = near.getBoundingClientRect();
  const el = h(`<div class="penalty-fly" style="left:${r.left + r.width / 2 - 24}px; top:${r.top - 30}px">${txt}</div>`);
  document.body.append(el); setTimeout(() => el.remove(), 1500);
  vibrate(80);
}

function revealDigit(p, after) {
  const el = h(`<div class="reveal"><div class="rc">
    ${icon(p.icon, 34)}
    <small>${L('Cyfra do drzwi', 'Door digit')}</small>
    <div class="big">${p.digit}</div>
    <button class="btn ghost" style="margin-top:14px">${L('Zapamiętane', 'Got it')}</button>
  </div></div>`);
  document.body.append(el);
  burst();
  const close = () => { el.remove(); after?.(); };
  el.querySelector('button').onclick = close;
}

// Iskierki (canvas jednorazowy)
function burst(n = 70) {
  const c = h('<canvas class="burst"></canvas>');
  document.body.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const ctx = c.getContext('2d');
  const cx = c.width / 2, cy = c.height * 0.45;
  const cols = ['#f6dea8', '#e7c27d', '#ffffff', '#e07a6b', '#7fc8a0'];
  const ps = Array.from({ length: n }, () => { const a = Math.random() * 6.28, v = (3 + Math.random() * 7) * dpr; return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * dpr, r: (1.5 + Math.random() * 2.5) * dpr, c: cols[(Math.random() * cols.length) | 0], life: 1 }; });
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.18 * dpr; p.vx *= 0.985; p.life -= 0.012; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
    if (++f < 90) requestAnimationFrame(loop); else c.remove();
  })();
}

// ---------------------------------------------------------------- Drzwi
function openDoor(instant) {
  const R = ROOMS[S.room];
  const ps = roomPuzzles(S.room);
  let code = '';
  const sheet = h(`<div class="sheet" data-door="1"><div class="inner">
    <div class="head">
      <button class="iconbtn back">${icon('back', 22)}</button>
      <div class="tt"><small>${t(R.name)}</small><h2>${L('Drzwi', 'The door')}</h2></div>
      <div class="chip timer" style="margin-left:auto">${icon('hourglass', 15)}<span class="tv">${fmtTime(total())}</span></div>
      <span class="ls"></span>
    </div>
    <div class="body" style="justify-content:center; gap:18px">
      <p class="muted" style="text-align:center; font-size:14.5px">${L('Wpiszcie cyfry w kolejności symboli na drzwiach.', 'Enter the digits in the order of the symbols on the door.')}</p>
      <div class="door-seq">${R.door.map((id) => `<div class="ds"><span class="di">${icon(byId[id].icon, 26)}</span><span class="dv"></span></div>`).join('')}</div>
      <p class="door-note">${L('Błędny kod', 'Wrong code')}: <b>+1:00</b>${S.doorWrong ? ` · ${L('pomyłki', 'mistakes')}: ${S.doorWrong}` : ''}</p>
      <div class="found">${ps.filter((p) => S.solved[p.id]).map((p) => `<span class="f">${icon(p.icon, 16)} <b>${p.digit}</b></span>`).join('') || `<span class="dim" style="font-size:13px">${L('Nie macie jeszcze żadnej cyfry.', 'You haven\'t found any digits yet.')}</span>`}</div>
    </div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="del">⌫</button><button data-k="0">0</button><button data-k="ok" style="color:var(--accent)">${icon('check', 26, 'style="margin:auto"')}</button></div>
  </div></div>`);
  if (instant) sheet.style.animation = 'none';
  sheet.querySelector('.ls').append(langSwitch());
  document.body.append(sheet);
  pushBack(sheet);
  const vals = [...sheet.querySelectorAll('.dv')];
  const seq = sheet.querySelector('.door-seq');
  const okBtn = sheet.querySelector('[data-k="ok"]');
  const draw = () => { vals.forEach((v, i) => { v.textContent = code[i] || ''; v.classList.toggle('cur', i === code.length); }); okBtn.classList.toggle('ready', code.length === 4); };
  draw();
  sheet.querySelector('.back').onclick = () => closeSheet(sheet);
  sheet.querySelector('.keypad').addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (checking || opened) return;
    if (k === 'del') { code = code.slice(0, -1); sfx('tick'); draw(); return; }
    if (k === 'ok') { if (code.length === 4) check(); else shakeEl(seq); return; }
    if (code.length >= 4) return;
    code += k; sfx('tick'); vibrate(8); draw();
  });
  let checking = false, opened = false;
  function check() {
    if (checking) return; checking = true;
    setTimeout(() => {
      checking = false;
      if (opened) return;
      if (code === doorCode(S.room)) {
        opened = true;
        sfx('unlock'); vibrate([30, 50, 30, 50, 120]);
        const anim = h('<div class="door-anim"><i></i><i></i></div>');
        document.body.append(anim);
        setTimeout(() => {
          S.room++;
          if (S.room >= ROOMS.length) S.endedAt = Date.now();
          save(); render();
        }, 900);
        setTimeout(() => anim.remove(), 2000);
      } else {
        // każdy błędny kod: +1 min (zapisane od razu, więc wyjście z drzwi nie kasuje kary)
        S.doorWrong = (S.doorWrong || 0) + 1; save();
        sfx('wrong'); shakeEl(seq); flyPenalty(seq, '+1:00'); code = ''; draw();
        const note = sheet.querySelector('.door-note');
        if (note) note.innerHTML = `${L('Błędny kod', 'Wrong code')}: <b>+1:00</b> · ${L('pomyłki', 'mistakes')}: ${S.doorWrong}`;
      }
    }, 250);
  }
}

// ---------------------------------------------------------------- Menu
function openMenu() {
  sfx('tap');
  const m = h(`<div class="menu"><div class="panel">
    <div class="mrow"><b>${L('Język', 'Language')}</b><span class="ls"></span></div>
    <div class="mrow"><b>${L('Dźwięk', 'Sound')}</b><button class="btn ghost small snd">${isMuted() ? L('wyłączony', 'off') : L('włączony', 'on')}</button></div>
    <div class="mrow"><span class="muted" style="font-size:13px">${L('Kary', 'Penalties')}: ${Object.keys(S.hints).length}× ${L('podpowiedź', 'hint')}, ${Object.keys(S.skips).length}× ${L('pominięcie', 'skip')}, ${S.doorWrong || 0}× ${L('zły kod', 'wrong code')}</span></div>
    <button class="btn ghost wide reset">${L('Zacznij od nowa', 'Start over')}</button>
    <button class="btn wide close">${L('Zamknij', 'Close')}</button>
  </div></div>`);
  m.querySelector('.ls').append(langSwitch());
  m.onclick = (e) => { if (e.target === m) m.remove(); };
  m.querySelector('.close').onclick = () => m.remove();
  m.querySelector('.snd').onclick = (e) => { setMuted(!isMuted()); e.target.textContent = isMuted() ? L('wyłączony', 'off') : L('włączony', 'on'); };
  let arm = 0;
  m.querySelector('.reset').onclick = (e) => {
    if (++arm < 2) { e.target.textContent = L('Na pewno? Cały postęp zniknie', 'Sure? All progress will be lost'); e.target.style.color = 'var(--red)'; return; }
    localStorage.removeItem(KEY); S = load(); render();
  };
  document.body.append(m);
}

// ---------------------------------------------------------------- Finał
function finale() {
  app.innerHTML = '';
  const W = 400, H = 800;
  const sky = h(`<div class="finale">
    <div class="scene-wrap"><svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
      <defs>
        <radialGradient id="moonG" cx=".4" cy=".4"><stop offset="0" stop-color="#fff6dc"/><stop offset="1" stop-color="#e6cf98"/></radialGradient>
        <radialGradient id="moonHalo"><stop offset="0" stop-color="rgba(255,236,190,.35)"/><stop offset="1" stop-color="rgba(255,236,190,0)"/></radialGradient>
        <linearGradient id="river" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a3358"/><stop offset="1" stop-color="#151a30"/></linearGradient>
      </defs>
      <g class="stars">${Array.from({ length: 90 }, () => `<circle cx="${(Math.random() * W).toFixed(1)}" cy="${(Math.random() * H * 0.6).toFixed(1)}" r="${(Math.random() * 1.3 + 0.3).toFixed(2)}" fill="#fff" opacity="${(Math.random() * 0.6 + 0.2).toFixed(2)}"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="${(2 + Math.random() * 4).toFixed(1)}s" repeatCount="indefinite" begin="${(Math.random() * 3).toFixed(1)}s"/></circle>`).join('')}</g>
      <circle cx="300" cy="150" r="120" fill="url(#moonHalo)"/>
      <circle cx="300" cy="150" r="46" fill="url(#moonG)"/>
      <g id="sleigh" opacity="0">${sleighSvg()}</g>
      ${skyline(W)}
      <rect x="0" y="${H - 120}" width="${W}" height="120" fill="url(#river)"/>
      <g opacity=".25" transform="translate(0 ${2 * (H - 120)}) scale(1 -1)">${skyline(W, true)}</g>
    </svg></div>
    <div class="result">
      <div class="card">
        <span class="chip" style="align-self:flex-start">${icon('star', 14)} ${escapeHtml(S.team)}</span>
        <div class="bigtime">${fmtTime(total())}</div>
        <div class="breakdown">
          <span class="chip">${L('Gra', 'Play')} ${fmtTime(elapsed())}</span>
          <span class="chip">${L('Kary', 'Penalties')} +${fmtTime(penalty())}</span>
          <span class="chip">${plural(Object.keys(S.hints).length, ['podpowiedź', 'podpowiedzi', 'podpowiedzi'], ['hint', 'hints'])} · ${plural(Object.keys(S.skips).length, ['pominięcie', 'pominięcia', 'pominięć'], ['skip', 'skips'])} · ${plural(S.doorWrong || 0, ['zły kod', 'złe kody', 'złych kodów'], ['wrong code', 'wrong codes'])}</span>
        </div>
        <p class="story">${t(STORY.finale)}</p>
      </div>
      <button class="btn ghost wide again">${L('Nowa gra', 'New game')}</button>
    </div>
  </div>`);
  document.body.append(sky);
  sfx('win');
  setTimeout(() => burst(120), 3000);
  // lot sań po krzywej Béziera
  const g = sky.querySelector('#sleigh');
  const P = [[-60, 640], [90, 420], [230, 260], [470, 60]];
  const bez = (t, i) => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i];
  const t0 = performance.now() + 500, dur = 4200;
  (function fly(now) {
    const k = Math.min(1, Math.max(0, (now - t0) / dur));
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const x = bez(e, 0), y = bez(e, 1), s = 1.1 - e * 0.7;
    g.setAttribute('transform', `translate(${x} ${y}) scale(${s}) rotate(-14)`);
    g.setAttribute('opacity', k <= 0 ? 0 : k > 0.92 ? (1 - k) / 0.08 : 1);
    if (k < 1) requestAnimationFrame(fly);
  })(performance.now());
  let arm = 0;
  sky.querySelector('.again').onclick = (e) => {
    if (++arm < 2) { e.target.textContent = L('Na pewno? Wynik zniknie', 'Sure? The result will be cleared'); return; }
    localStorage.removeItem(KEY); S = load(); sky.remove(); render();
  };
}
function sleighSvg() {
  const deer = (x) => `<g transform="translate(${x} 0)" fill="#0d1020"><path d="M0 0c4-3 12-3 16 0l3-6 2 1-2 6c2 1 3 3 3 5l-2 0c-1 4-1 8 0 12h-2l-1-10-12 0-1 10h-2c1-4 1-8 0-12-2-1-3-3-2-6z"/><path d="M19-6l-2-6M19-6l4-5M17-9l-3-2" stroke="#0d1020" stroke-width="1.4" fill="none"/></g>`;
  return `<g>
    <path d="M-10 8 Q30 4 60 8" stroke="#0d1020" stroke-width="1" fill="none"/>
    ${deer(-48)}${deer(-22)}
    <path d="M0 4h34c6 0 8-10 14-12l2 2c-4 3-4 14-12 16H6c-4 0-6-2-6-6z" fill="#0d1020"/>
    <path d="M-2 18h48" stroke="#0d1020" stroke-width="2"/>
    <circle cx="-44" cy="-4" r="1.8" fill="#ff6a5a"><animate attributeName="opacity" values="1;.4;1" dur=".8s" repeatCount="indefinite"/></circle>
    <g fill="#ffe7a3">${Array.from({ length: 10 }, (_, i) => `<circle cx="${50 + i * 9}" cy="${10 + i * 5}" r="${1.6 - i * 0.12}" opacity="${0.9 - i * 0.08}"/>`).join('')}</g>
  </g>`;
}
function skyline(W, flat) {
  // Uproszczona sylwetka toruńskiej Starówki: kamienice, ratusz, katedra, Mariacki, Krzywa Wieża.
  const base = 680;
  const col = flat ? '#141a33' : '#0b0f22';
  const win = flat ? '' : '#f4c56b';
  const houses = [];
  let x = 0;
  const widths = [26, 22, 30, 20, 24, 28, 22, 26, 30, 24, 20, 28, 24, 26, 22, 30];
  widths.forEach((w, i) => {
    const hgt = 60 + ((i * 37) % 40);
    houses.push(`<path d="M${x} ${base}V${base - hgt}l${w / 2} -${16 + (i % 3) * 6}l${w / 2} ${16 + (i % 3) * 6}V${base}z"/>`);
    if (win && i % 2 === 0) houses.push(`<rect x="${x + w / 2 - 2.5}" y="${base - hgt + 14}" width="5" height="7" fill="${win}" opacity=".8"/><rect x="${x + w / 2 - 2.5}" y="${base - hgt + 32}" width="5" height="7" fill="${win}" opacity=".5"/>`);
    x += w;
  });
  return `<g fill="${col}">
    ${houses.join('')}
    <!-- katedra św. Janów: masywna wieża -->
    <path d="M40 ${base}V${base - 150}h46V${base}z"/><path d="M36 ${base - 150}h54l-6-10H42z"/>
    <!-- ratusz -->
    <path d="M150 ${base}V${base - 110}h70V${base}z"/><path d="M175 ${base - 110}V${base - 190}h20V${base - 110}z"/><path d="M172 ${base - 190}l13-30 13 30z"/>
    <!-- kościół Mariacki: wysoki dach -->
    <path d="M250 ${base}V${base - 100}l40-60 40 60V${base}z"/><path d="M286 ${base - 160}v-26M282 ${base - 178}h8" stroke="${col}" stroke-width="3"/>
    <!-- Krzywa Wieża -->
    <g transform="rotate(5 360 ${base})"><path d="M348 ${base}V${base - 96}h26V${base}z"/><path d="M344 ${base - 96}l17-22 17 22z"/></g>
    ${win ? `<rect x="181" y="${base - 170}" width="8" height="12" rx="4" fill="${win}" opacity=".9"/><circle cx="185" cy="${base - 140}" r="6" fill="${win}" opacity=".7"/>` : ''}
  </g>`;
}

function plural(n, pl, en) {
  if (getLang() !== 'pl') return `${n} ${n === 1 ? en[0] : en[1]}`;
  const k = n === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2;
  return `${n} ${pl[k]}`;
}

// ---------------------------------------------------------------- start
snow({ density: 0.8 });
render();
let wake = null;
async function keepAwake() { try { if (S.startedAt && !S.endedAt && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => (wake = null)); } } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
addEventListener('pointerdown', keepAwake, { passive: true });
