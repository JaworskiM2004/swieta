// Wspólne: język PL/EN, śnieg w tle, dźwięki, drobiazgi.

// ---------- Język ----------
const LANG_KEY = 'swieta.lang';
let lang = localStorage.getItem(LANG_KEY) || (navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en');
const langListeners = new Set();

export const getLang = () => lang;
export function setLang(l) {
  lang = l;
  localStorage.setItem(LANG_KEY, l);
  document.documentElement.lang = l;
  langListeners.forEach((fn) => fn(l));
}
export const onLang = (fn) => langListeners.add(fn);
/** t({pl, en}) albo t('tekst') */
export const t = (v) => (v && typeof v === 'object' && 'pl' in v ? v[lang] ?? v.pl : v);

/** Przełącznik PL/EN – zwraca element. */
export function langSwitch() {
  const el = document.createElement('div');
  el.className = 'lang';
  const draw = () => {
    el.innerHTML = ['pl', 'en'].map((l) => `<button data-l="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('');
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.l !== lang) { setLang(b.dataset.l); sfx('tick'); }
  });
  onLang(draw);
  draw();
  return el;
}
document.documentElement.lang = lang;

// ---------- Śnieg + gwiazdy (lekki canvas) ----------
export function snow({ density = 1, stars = true } = {}) {
  const c = document.createElement('canvas');
  c.id = 'snow';
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  let w, h, dpr, flakes = [], twinkles = [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
    c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    const n = Math.round((innerWidth * innerHeight) / 9000 * density);
    flakes = Array.from({ length: n }, () => newFlake(true));
    twinkles = stars ? Array.from({ length: Math.round(n * 0.9) }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.6, r: (Math.random() * 0.9 + 0.3) * dpr, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6,
    })) : [];
  }
  function newFlake(any) {
    const z = Math.random();
    return { x: Math.random() * w, y: any ? Math.random() * h : -10, r: (0.6 + z * 2.2) * dpr, vy: (0.25 + z * 0.9) * dpr, ph: Math.random() * 6.28, a: 0.25 + z * 0.55 };
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 16.7; last = now;
    ctx.clearRect(0, 0, w, h);
    const tt = now / 1000;
    for (const s of twinkles) {
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(tt * s.s + s.p));
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      f.y += f.vy * dt; f.ph += 0.01 * dt; f.x += Math.sin(f.ph) * 0.3 * dpr * dt;
      if (f.y > h + 10) Object.assign(f, newFlake(false));
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

// ---------- Dźwięk (WebAudio, bez plików) ----------
let ac, silentLoop;
const wake = () => { try { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } catch {} };
export function audio() {
  if (!ac || ac.state === 'closed') {
    // 'playback' = gra też przy wyciszonym iPhonie (przełącznik/tryb cichy), jak muzyka, a nie dźwięk systemowy
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ac.state !== 'running') wake(); // iPhone po zablokowaniu ekranu / innej aplikacji ma stan 'interrupted'
  return ac;
}
// Safari wznawia dźwięk tylko w reakcji na dotyk – próbujemy przy każdym. Starszy iOS bez audioSession gra
// w trybie cichym dopiero, gdy leci element <audio> – wtedy puszczamy cichą pętlę.
function unlockAudio() {
  if (ac && ac.state !== 'running') wake();
  if (!navigator.audioSession && !silentLoop && /iP(hone|ad|od)/.test(navigator.userAgent)) {
    silentLoop = document.createElement('audio');
    silentLoop.setAttribute('x-webkit-airplay', 'deny'); silentLoop.loop = true; silentLoop.src = silentWav();
    const r = silentLoop.play(); if (r && r.catch) r.catch(() => (silentLoop = null));
  }
}
['touchend', 'click', 'keydown'].forEach((ev) => addEventListener(ev, unlockAudio, { capture: true, passive: true }));
function silentWav() {
  const n = 1600, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
let muted = localStorage.getItem('swieta.mute') === '1';
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('swieta.mute', m ? '1' : '0'); }

/** Pojedynczy ton. */
// Wyciszenie (menu „Dźwięk”) dotyczy wszystkich tonów; force = dźwięk potrzebny do zagadki (Morse, pozytywka).
export function tone(freq, start, dur, { type = 'sine', gain = 0.18, attack = 0.01, release = 0.08, ctx, force = false } = {}) {
  if (muted && !force) return null;
  ctx = ctx || audio();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.setValueAtTime(gain, t0 + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
  return o;
}
/** Dzwoneczek (kilka harmonicznych). */
function bell(freq, start, dur = 1.2, gain = 0.12) {
  const ctx = audio();
  [[1, 1], [2.76, 0.35], [5.4, 0.15]].forEach(([m, a]) => tone(freq * m, start, dur, { gain: gain * a, attack: 0.005, release: dur * 0.9, ctx }));
}
const SFX = {
  tick: () => tone(1500, 0, 0.04, { gain: 0.05, type: 'triangle' }),
  tap: () => tone(880, 0, 0.06, { gain: 0.06, type: 'triangle' }),
  wrong: () => { tone(220, 0, 0.16, { type: 'square', gain: 0.05 }); tone(165, 0.13, 0.22, { type: 'square', gain: 0.05 }); },
  ok: () => [784, 988, 1319].forEach((f, i) => bell(f, i * 0.09, 0.9, 0.1)),
  unlock: () => { tone(140, 0, 0.12, { type: 'square', gain: 0.07 }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, 0.12 + i * 0.08, 1.4, 0.09)); },
  win: () => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, i * 0.12, 1.6, 0.09)),
  hint: () => [660, 880].forEach((f, i) => bell(f, i * 0.08, 0.6, 0.07)),
};
export function sfx(name) { if (muted) return; try { SFX[name]?.(); } catch {} }

// ---------- Drobiazgi ----------
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export function toast(msg, ms = 2200) {
  document.querySelectorAll('.toast').forEach((e) => e.remove());
  const el = h(`<div class="toast">${msg}</div>`);
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}
export function vibrate(p) { try { navigator.vibrate?.(p); } catch {} }
export function shakeEl(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); vibrate([30, 40, 30]); }

/** Ujednolicenie odpowiedzi: małe litery, bez polskich znaków, tylko litery i cyfry. */
export function norm(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]/g, '');
}
export async function sha(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('swieta·' + s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function fmtTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
export function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- Klawiatura na telefonie ----------
// Telefon przy otwartej klawiaturze nie zmniejsza strony, tylko ją przesuwa. Dlatego:
// --vvh / --vvtop = widoczna część ekranu (okna z zagadką się do niej dopasowują), klasa .kb = klawiatura otwarta,
// Enter i dotknięcie poza polem zamykają klawiaturę, a po zamknięciu strona wraca na swoje miejsce.
const vv = window.visualViewport;
const root = document.documentElement;
function fitViewport() {
  if (!vv) return;
  root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
  root.style.setProperty('--vvtop', `${Math.round(vv.offsetTop)}px`);
}
if (vv) { vv.addEventListener('resize', fitViewport); vv.addEventListener('scroll', fitViewport); fitViewport(); }
const isField = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
export const closeKeyboard = () => { if (isField(document.activeElement)) document.activeElement.blur(); };
document.addEventListener('focusin', (e) => { if (isField(e.target)) root.classList.add('kb'); });
document.addEventListener('focusout', () => setTimeout(() => {
  if (isField(document.activeElement)) return;
  root.classList.remove('kb');
  window.scrollTo(0, 0); document.scrollingElement && (document.scrollingElement.scrollTop = 0);
  fitViewport();
}, 80));
document.addEventListener('pointerdown', (e) => {
  if (isField(document.activeElement) && !e.target.closest('input, textarea, button, a, label, select')) closeKeyboard();
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && isField(e.target)) setTimeout(closeKeyboard, 0); }, true);
