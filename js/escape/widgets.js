// Interaktywne części zagadek. Każdy widżet: mount(el, puzzle, api) → funkcja sprzątająca.
// api: { solved: bool, solve(): void, saved: zapisany postęp widżetu, keep(v): zapisz postęp na telefonie }
import { t, sfx, audio, tone, h, shakeEl, vibrate, shuffle, getLang } from '../common.js?v=2612111142';

const NS = 'http://www.w3.org/2000/svg';

// ---------------------------------------------------------------- Szron
function frost(el, p, api) {
  const box = h(`<div class="frost">
    <div class="frost-text"><span>${t(p.secret)}</span></div>
    <canvas></canvas>
    <div class="frost-tip">${getLang() === 'pl' ? 'Pocieraj palcem' : 'Rub with your finger'}</div>
  </div>`);
  el.append(box);
  const cv = box.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const tip = box.querySelector('.frost-tip');
  let dpr = Math.min(devicePixelRatio || 1, 2);
  // Przetarte miejsca: kreski o współrzędnych 0–1000 względem szyby, zapisywane na telefonie.
  const strokes = Array.isArray(api.saved) ? api.saved : [];
  const W = 34; // grubość palca w px
  function line(pts) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = W * dpr;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const x = (pts[i] / 1000) * cv.width, y = (pts[i + 1] / 1000) * cv.height;
      if (i === 0) { ctx.moveTo(x, y); ctx.lineTo(x + 0.01, y); } else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  let sized = '';
  function paint() {
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    sized = `${Math.round(r.width)}x${Math.round(r.height)}`;
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, '#dfe9f2'); g.addColorStop(0.5, '#c4d3e2'); g.addColorStop(1, '#e8eef4');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    // kryształki lodu
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1 * dpr;
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * cv.width, y = Math.random() * cv.height, len = (6 + Math.random() * 26) * dpr;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + i;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      }
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
      ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, dpr * 1.5, dpr * 1.5);
    }
    strokes.forEach(line);
  }
  // Szyba zmienia rozmiar (np. przy klawiaturze) → maluj od nowa razem z przetartymi miejscami.
  const ro = new ResizeObserver(() => { const r = box.getBoundingClientRect(); if (`${Math.round(r.width)}x${Math.round(r.height)}` !== sized) paint(); });
  if (api.solved) { cv.remove(); tip.remove(); }
  else { requestAnimationFrame(paint); ro.observe(box); }
  if (strokes.length) tip.style.opacity = 0;
  let down = false, cur = null, rubbed = 0;
  function rub(e) {
    const r = cv.getBoundingClientRect();
    const nx = Math.round(((e.clientX - r.left) / r.width) * 1000), ny = Math.round(((e.clientY - r.top) / r.height) * 1000);
    const n = cur.length;
    if (n && Math.abs(nx - cur[n - 2]) * r.width < 4000 && Math.abs(ny - cur[n - 1]) * r.height < 4000) return; // < 4 px od poprzedniego punktu
    cur.push(nx, ny);
    line(cur.length > 2 ? cur.slice(-4) : cur);
    if (++rubbed === 6) tip.style.opacity = 0;
    if (rubbed % 12 === 0) { tone(2400 + Math.random() * 800, 0, 0.03, { gain: 0.015, type: 'triangle' }); }
  }
  const end = () => { if (!down) return; down = false; if (cur?.length) { strokes.push(cur); api.keep?.(strokes); } cur = null; };
  cv.addEventListener('pointerdown', (e) => { down = true; cur = []; cv.setPointerCapture(e.pointerId); rub(e); });
  cv.addEventListener('pointermove', (e) => down && rub(e));
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  return () => { end(); ro.disconnect(); };
}

// ---------------------------------------------------------------- Piernikowa waga
const COOKIE = {
  heart: '<path d="M0 9C-9 3-11-4-6.5-7.5-3.6-9.6-1-8.4 0-6c1-2.4 3.6-3.6 6.5-1.5C11-4 9 3 0 9z"/>',
  star: '<path d="M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5L-9.5-3.1l6.6-.9z"/>',
  bell: '<path d="M-8 6c1.5-2 1.6-4 1.6-7.5 0-4 2.6-7 6.4-7s6.4 3 6.4 7c0 3.5.1 5.5 1.6 7.5z"/><circle cx="0" cy="8.4" r="2"/>',
  tree: '<path d="M0-12l7 9h-3.5l6 8H-10.5l6-8H-8z"/><rect x="-2" y="5" width="4" height="4"/>',
};
function cookie(kind, x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" class="ck">
    <g fill="#b9773f" stroke="#7a4a22" stroke-width="1.2" stroke-linejoin="round">${COOKIE[kind]}</g>
    <g fill="none" stroke="#f6ead6" stroke-width="0.9" stroke-dasharray="1.6 1.8" transform="scale(.72)">${COOKIE[kind]}</g>
  </g>`;
}
function scales(el) {
  const rows = [
    [['star'], ['heart', 'heart']],
    [['bell', 'heart'], ['star', 'star']],
    [['tree'], ['bell', 'star']],
  ];
  const W = 320, RH = 92;
  let svg = `<svg class="scales" viewBox="0 0 ${W} ${rows.length * RH}" width="100%">`;
  rows.forEach(([L, R], i) => {
    const y = i * RH;
    const pan = (items, cx) => {
      const n = items.length, gap = 26;
      return items.map((k, j) => cookie(k, cx + (j - (n - 1) / 2) * gap, y + 36, 1.05)).join('') +
        `<path d="M${cx - 38} ${y + 48}q38 16 76 0" fill="none" stroke="#c9a46b" stroke-width="2.2" stroke-linecap="round"/>
         <path d="M${cx - 36} ${y + 48}L${cx} ${y + 14}L${cx + 36} ${y + 48}" fill="none" stroke="rgba(201,164,107,.45)" stroke-width="1"/>`;
    };
    svg += `<g class="sway" style="animation-delay:${-i * 0.9}s; transform-origin:160px ${y + 14}px">
      <path d="M70 ${y + 14}H250" stroke="#d7b57a" stroke-width="3" stroke-linecap="round"/>
      ${pan(L, 70)}${pan(R, 250)}
    </g>
    <path d="M160 ${y + 14}V${y + 66}M146 ${y + 70}h28" stroke="#8d7a5c" stroke-width="3" stroke-linecap="round"/>
    <circle cx="160" cy="${y + 14}" r="4" fill="#e7c27d"/>
    ${i === 2 ? `<text x="160" y="${y + 88}" text-anchor="middle" class="scales-q">🎄 = ? ♥</text>` : ''}`;
  });
  svg += '</svg>';
  el.append(h(`<div class="scales-wrap">${svg}</div>`));
  return () => {};
}

// ---------------------------------------------------------------- Planety
const PLANETS = [
  { id: 'mercury', r: 11, draw: (r) => `<circle r="${r}" fill="url(#gMer)"/><circle cx="-3" cy="-2" r="2.2" fill="#7d7a75" opacity=".7"/><circle cx="4" cy="3" r="1.6" fill="#7d7a75" opacity=".6"/><circle cx="1" cy="-6" r="1.1" fill="#7d7a75" opacity=".6"/>` },
  { id: 'venus', r: 14, draw: (r) => `<circle r="${r}" fill="url(#gVen)"/><path d="M-11 -3q6 -4 12 0t10 1M-12 4q7 -3 13 1t9 0" stroke="#f6ecd0" stroke-width="1.6" fill="none" opacity=".7"/>` },
  { id: 'earth', r: 14, draw: (r) => `<circle r="${r}" fill="url(#gEar)"/><path d="M-8-7c3-2 7 0 6 3s-5 2-6 5-4 1-4-2 1-4 4-6zM4 2c3-1 6 1 5 4s-4 4-6 2-2-5 1-6z" fill="#6fae6a"/><path d="M-6 -12a14 14 0 0 1 12 0" stroke="#fff" stroke-width="2" opacity=".7" fill="none"/>` },
  { id: 'mars', r: 12, draw: (r) => `<circle r="${r}" fill="url(#gMar)"/><ellipse cx="0" cy="-10" rx="5" ry="2" fill="#f3ece6"/><circle cx="3" cy="3" r="2.2" fill="#8f3c22" opacity=".6"/>` },
  { id: 'jupiter', r: 21, draw: (r) => `<circle r="${r}" fill="url(#gJup)"/><g clip-path="url(#cJup)"><path d="M-22-9h44M-22-3h44M-22 5h44M-22 11h44" stroke="#9c6a45" stroke-width="2.4" opacity=".65"/></g><ellipse cx="7" cy="7" rx="4.5" ry="2.6" fill="#b4492e"/>` },
  { id: 'saturn', r: 15, draw: (r) => `<ellipse rx="27" ry="7" fill="none" stroke="#cdb57a" stroke-width="3.2" transform="rotate(-18)" opacity=".9"/><circle r="${r}" fill="url(#gSat)"/><path d="M-27 0a27 7 0 0 0 54 0" fill="none" stroke="#e0cc90" stroke-width="3.2" transform="rotate(-18)"/>` },
];
const PLANET_DEFS = `<defs>
  <radialGradient id="gMer" cx=".35" cy=".35"><stop offset="0" stop-color="#cfcbc4"/><stop offset="1" stop-color="#77736d"/></radialGradient>
  <radialGradient id="gVen" cx=".35" cy=".35"><stop offset="0" stop-color="#fbf0cf"/><stop offset="1" stop-color="#cdb07a"/></radialGradient>
  <radialGradient id="gEar" cx=".35" cy=".35"><stop offset="0" stop-color="#8cc0f0"/><stop offset="1" stop-color="#2f5f9e"/></radialGradient>
  <radialGradient id="gMar" cx=".35" cy=".35"><stop offset="0" stop-color="#f09a70"/><stop offset="1" stop-color="#a6452a"/></radialGradient>
  <radialGradient id="gJup" cx=".35" cy=".35"><stop offset="0" stop-color="#f4dcc0"/><stop offset="1" stop-color="#c08f64"/></radialGradient>
  <radialGradient id="gSat" cx=".35" cy=".35"><stop offset="0" stop-color="#fbeac0"/><stop offset="1" stop-color="#bf9f5d"/></radialGradient>
  <radialGradient id="gSun"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#f6c45a"/><stop offset="1" stop-color="#f6a63a" stop-opacity="0"/></radialGradient>
  <clipPath id="cJup"><circle r="21"/></clipPath>
</defs>`;
function planets(el, p, api) {
  const S = 300, C = S / 2;
  const orbitR = [42, 60, 78, 96, 116, 138];
  const angles = [-40, 200, 120, 20, 250, 155];
  const wrap = h(`<div class="planets">
    <svg class="sky" viewBox="0 0 ${S} ${S}" width="100%">${PLANET_DEFS}
      ${orbitR.map((r) => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-dasharray="2 4"/>`).join('')}
      <circle cx="${C}" cy="${C}" r="34" fill="url(#gSun)" class="sun-glow"/>
      <circle cx="${C}" cy="${C}" r="15" fill="#fbe39a"/>
      <g class="placed"></g>
    </svg>
    <div class="tray"></div>
  </div>`);
  el.append(wrap);
  const placed = wrap.querySelector('.placed');
  const tray = wrap.querySelector('.tray');
  let next = 0;
  const order = shuffle(PLANETS.map((_, i) => i));
  const btns = order.map((i) => {
    const pl = PLANETS[i];
    const b = h(`<button class="pl" data-n="${i}" aria-label="planet"><svg viewBox="-30 -30 60 60" width="48" height="48">${PLANET_DEFS}${pl.draw(pl.r)}</svg></button>`);
    b.onclick = () => pick(i, b);
    tray.append(b);
    return [i, b];
  });
  function place(i, animate) {
    const pl = PLANETS[i];
    const a = (angles[i] * Math.PI) / 180;
    const x = C + Math.cos(a) * orbitR[i], y = C + Math.sin(a) * orbitR[i];
    const s = 0.62;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
    g.innerHTML = pl.draw(pl.r);
    if (animate) g.classList.add('pl-in');
    placed.append(g);
  }
  function pick(i, b) {
    if (api.solved) return;
    if (i === next) {
      sfx('tap'); vibrate(15);
      b.classList.add('used');
      place(i, true);
      next++; api.keep?.(next);
      if (next === PLANETS.length) setTimeout(() => api.solve(), 500);
    } else {
      sfx('wrong'); shakeEl(wrap);
      next = 0; api.keep?.(0); placed.innerHTML = '';
      btns.forEach(([, bb]) => bb.classList.remove('used'));
    }
  }
  if (api.solved) next = PLANETS.length;
  else if (Number.isInteger(api.saved)) next = Math.max(0, Math.min(PLANETS.length - 1, api.saved));
  for (let i = 0; i < next; i++) place(i, false);
  btns.forEach(([i, b]) => b.classList.toggle('used', i < next));
  return () => {};
}

// ---------------------------------------------------------------- Morse
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
function morse(el, p) {
  const U = 0.2; // sekundy na „kropkę”
  const word = p.word;
  const box = h(`<div class="morse">
    <div class="beacon"><svg viewBox="0 0 24 24" width="74" height="74"><path d="M12 2.5l2.8 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.2l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 2.5z" fill="currentColor"/></svg></div>
    <div class="slots">${[...word].map(() => '<span></span>').join('')}</div>
    <button class="btn play">${playLabel()}</button>
    <p class="dim morse-note">${getLang() === 'pl' ? 'Brak dźwięku? Podgłośnij telefon albo wyłącz tryb cichy. Gwiazda też miga.' : 'No sound? Turn the volume up or switch off silent mode. The star blinks too.'}</p>
  </div>`);
  el.append(box);
  const beacon = box.querySelector('.beacon');
  const slots = [...box.querySelectorAll('.slots span')];
  const btn = box.querySelector('.play');
  function playLabel(on) { return (on ? '■ ' : '▶ ') + (getLang() === 'pl' ? (on ? 'Nadaje…' : 'Odtwórz sygnał') : (on ? 'Transmitting…' : 'Play the signal')); }
  let timers = [], playing = false;
  function stop() { timers.forEach(clearTimeout); timers = []; playing = false; beacon.classList.remove('on'); slots.forEach((s) => s.classList.remove('cur')); btn.innerHTML = playLabel(false); }
  btn.onclick = () => {
    if (playing) return stop();
    const ctx = audio();
    playing = true; btn.innerHTML = playLabel(true);
    let at = 0.25;
    [...word].forEach((ch, li) => {
      timers.push(setTimeout(() => { slots.forEach((s) => s.classList.remove('cur')); slots[li].classList.add('cur'); }, at * 1000));
      for (const sym of MORSE[ch]) {
        const d = sym === '.' ? U : U * 3;
        tone(620, at, d, { gain: 0.22, attack: 0.008, release: 0.02, ctx, force: true });
        timers.push(setTimeout(() => { beacon.classList.add('on'); vibrate(Math.round(d * 1000)); }, at * 1000));
        timers.push(setTimeout(() => beacon.classList.remove('on'), (at + d) * 1000));
        at += d + U;
      }
      at += U * 3;
    });
    timers.push(setTimeout(stop, at * 1000));
  };
  return stop;
}

// ---------------------------------------------------------------- Astrolabium (szyfr Cezara)
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function cipher(el, p, api) {
  const S = 300, C = S / 2, step = 360 / 26;
  const ring = (r, cls, size) => [...ABC].map((ch, i) => {
    const a = (i * step - 90) * Math.PI / 180;
    return `<text x="${C + Math.cos(a) * r}" y="${C + Math.sin(a) * r}" transform="rotate(${i * step} ${C + Math.cos(a) * r} ${C + Math.sin(a) * r})" class="${cls}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${ch}</text>`;
  }).join('');
  const box = h(`<div class="cipher">
    <div class="code">${[...p.code].map((c) => `<span>${c}</span>`).join('')}</div>
    <div class="dial-wrap">
      <svg viewBox="0 0 ${S} ${S}" width="100%" class="dial">
        <defs><radialGradient id="brass" cx=".4" cy=".35"><stop offset="0" stop-color="#5c4a2c"/><stop offset="1" stop-color="#2b2419"/></radialGradient></defs>
        <circle cx="${C}" cy="${C}" r="146" fill="url(#brass)" stroke="#c9a46b" stroke-width="2"/>
        <circle cx="${C}" cy="${C}" r="118" fill="none" stroke="rgba(231,194,125,.35)"/>
        ${ring(132, 'outer', 15)}
        <g class="inner" style="transform-origin:${C}px ${C}px">
          <circle cx="${C}" cy="${C}" r="116" fill="#1d2230" stroke="#c9a46b" stroke-width="1.5"/>
          <circle cx="${C}" cy="${C}" r="74" fill="none" stroke="rgba(231,194,125,.25)"/>
          ${ring(100, 'innerL', 14)}
          ${[...Array(26)].map((_, i) => { const a = (i * step - 90 + step / 2) * Math.PI / 180; return `<line x1="${C + Math.cos(a) * 86}" y1="${C + Math.sin(a) * 86}" x2="${C + Math.cos(a) * 114}" y2="${C + Math.sin(a) * 114}" stroke="rgba(231,194,125,.18)"/>`; }).join('')}
          <g opacity=".85"><path d="M${C} ${C - 60}l7 50-7 10-7-10z" fill="#e7c27d"/><path d="M${C} ${C + 60}l7-50-7-10-7 10z" fill="#8d7a5c"/></g>
          <circle cx="${C}" cy="${C}" r="7" fill="#e7c27d"/>
        </g>
        <path d="M${C} 2l6 10h-12z" fill="#e07a6b"/>
      </svg>
    </div>
    <p class="dim cipher-note">${getLang() === 'pl' ? 'Zewnętrzny pierścień = szyfr, wewnętrzny = tekst. Kręć środkiem.' : 'Outer ring = cipher, inner ring = plain text. Spin the centre.'}</p>
  </div>`);
  el.append(box);
  const inner = box.querySelector('.inner');
  const svg = box.querySelector('svg');
  let rot = Number.isFinite(api.saved) ? api.saved : 0, dragging = false, startA = 0, startRot = 0, lastStep = Math.round(rot / step);
  const angleAt = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  const apply = (anim) => { inner.style.transition = anim ? 'transform .25s cubic-bezier(.2,.8,.2,1)' : 'none'; inner.style.transform = `rotate(${rot}deg)`; };
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); startA = angleAt(e); startRot = rot; });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    let d = angleAt(e) - startA; if (d > 180) d -= 360; if (d < -180) d += 360;
    rot = startRot + d; startA = angleAt(e); startRot = rot; apply(false);
    const s = Math.round(rot / step); if (s !== lastStep) { lastStep = s; sfx('tick'); vibrate(5); }
  });
  const end = () => { if (!dragging) return; dragging = false; rot = Math.round(rot / step) * step; apply(true); api.keep?.(rot); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  if (rot) apply(false);
  return () => {};
}

// ---------------------------------------------------------------- Pozytywka (Cicha noc)
const SILENT_NIGHT = [
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['B4', 3],
  ['C5', 2], ['C5', 1], ['G4', 3],
];
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25 };
function melody(el) {
  const box = h(`<div class="mbox">
    <svg viewBox="0 0 200 150" width="230" class="mbox-svg">
      <defs><linearGradient id="wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a5a35"/><stop offset="1" stop-color="#5a3820"/></linearGradient></defs>
      <path d="M30 40L100 18l70 22-70 22z" fill="#a06c42" stroke="#3d2614" stroke-width="1.5"/>
      <path d="M30 40v62l70 26V62z" fill="url(#wood)" stroke="#3d2614" stroke-width="1.5"/>
      <path d="M170 40v62l-70 26V62z" fill="#6d4527" stroke="#3d2614" stroke-width="1.5"/>
      <path d="M48 62l34 12M48 72l34 12M48 82l34 12" stroke="#e7c27d" stroke-width="1" opacity=".5"/>
      <g class="crank" style="transform-origin:178px 74px"><path d="M170 74h8v-18h8" stroke="#e7c27d" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="186" cy="56" r="4" fill="#e7c27d"/></g>
      <circle cx="178" cy="74" r="3" fill="#c9a46b"/>
    </svg>
    <div class="notes"></div>
    <button class="btn play">${getLang() === 'pl' ? '▶ Nakręć pozytywkę' : '▶ Wind the music box'}</button>
    <p class="dim morse-note">${getLang() === 'pl' ? 'Brak dźwięku? Podgłośnij telefon albo wyłącz tryb cichy.' : 'No sound? Turn the volume up or switch off silent mode.'}</p>
  </div>`);
  el.append(box);
  const btn = box.querySelector('.play');
  const notesEl = box.querySelector('.notes');
  let timers = [];
  btn.onclick = () => {
    const ctx = audio();
    timers.forEach(clearTimeout); timers = [];
    box.classList.add('on');
    let at = 0.15; const beat = 0.42;
    for (const [n, d] of SILENT_NIGHT) {
      const f = NOTE[n];
      [[1, .16], [2, .05], [3.01, .03], [4.2, .015]].forEach(([m, g]) => tone(f * m, at, Math.min(1.6, d * beat + 0.8), { gain: g, attack: 0.004, release: 1.1, ctx, force: true }));
      timers.push(setTimeout(() => {
        const s = h(`<span style="left:${20 + Math.random() * 60}%">${Math.random() < .5 ? '♪' : '♫'}</span>`);
        notesEl.append(s); setTimeout(() => s.remove(), 2200);
      }, at * 1000));
      at += d * beat;
    }
    timers.push(setTimeout(() => box.classList.remove('on'), at * 1000 + 600));
  };
  return () => timers.forEach(clearTimeout);
}

// ---------------------------------------------------------------- Zaprzęg
const SCARF = { red: '#e0675a', green: '#6fbf8a', gold: '#e7c27d', blue: '#7f9be6' };
const SCARF_NAME = { red: { pl: 'czerwony', en: 'red' }, green: { pl: 'zielony', en: 'green' }, gold: { pl: 'złoty', en: 'gold' }, blue: { pl: 'niebieski', en: 'blue' } };
function deer(color, size = 54) {
  return `<svg viewBox="0 0 40 44" width="${size}" height="${size * 1.1}">
    <g stroke="#a7825c" stroke-width="2" stroke-linecap="round" fill="none"><path d="M14 12c-1-4-4-5-5-9M11 7L6 6M26 12c1-4 4-5 5-9M29 7l5-1"/></g>
    <path d="M12 16c0-3 3.5-4 8-4s8 1 8 4c0 5-2 7-3 12-.6 3-2 5-5 5s-4.4-2-5-5c-1-5-3-7-3-12z" fill="#b98a5e"/>
    <ellipse cx="9.5" cy="15" rx="3.5" ry="2" fill="#a7784d" transform="rotate(-25 9.5 15)"/><ellipse cx="30.5" cy="15" rx="3.5" ry="2" fill="#a7784d" transform="rotate(25 30.5 15)"/>
    <circle cx="16.5" cy="19" r="1.3" fill="#2b2118"/><circle cx="23.5" cy="19" r="1.3" fill="#2b2118"/>
    <circle cx="20" cy="31" r="2.6" fill="#3b2a1e"/>
    <path d="M10 36c4 3 16 3 20 0l1 4c-5 3-17 3-22 0z" fill="${SCARF[color]}"/><path d="M26 38l3 6 3-1-2-6" fill="${SCARF[color]}"/>
  </svg>`;
}
function harness(el, p, api) {
  const box = h(`<div class="harness">
    <ol class="clues">${p.clues.map((c) => `<li>${t(c)}</li>`).join('')}</ol>
    <div class="lane">
      <span class="lane-lbl">${getLang() === 'pl' ? 'przód' : 'front'}</span>
      ${[0, 1, 2, 3].map((i) => `<button class="slot" data-i="${i}"><b>${i + 1}</b></button>`).join('')}
      <span class="sleigh">🛷</span>
    </div>
    <div class="herd">${shuffle(Object.keys(SCARF)).map((c) => `<button class="deer" data-c="${c}">${deer(c)}<small>${t(SCARF_NAME[c])}</small></button>`).join('')}</div>
  </div>`);
  el.append(box);
  const slots = [...box.querySelectorAll('.slot')];
  let lane = [null, null, null, null];
  function draw() {
    slots.forEach((s, i) => { s.innerHTML = lane[i] ? deer(lane[i], 44) : `<b>${i + 1}</b>`; s.classList.toggle('full', !!lane[i]); });
    box.querySelectorAll('.deer').forEach((d) => d.classList.toggle('used', lane.includes(d.dataset.c)));
  }
  box.querySelector('.herd').addEventListener('click', (e) => {
    const d = e.target.closest('.deer'); if (!d || api.solved || lane.includes(d.dataset.c)) return;
    const i = lane.indexOf(null); if (i < 0) return;
    lane[i] = d.dataset.c; sfx('tap'); draw(); api.keep?.(lane);
    if (!lane.includes(null)) {
      if (lane.join() === p.order.join()) setTimeout(() => api.solve(), 350);
      else setTimeout(() => { sfx('wrong'); shakeEl(box.querySelector('.lane')); lane = [null, null, null, null]; draw(); api.keep?.(lane); }, 350);
    }
  });
  box.querySelector('.lane').addEventListener('click', (e) => {
    const s = e.target.closest('.slot'); if (!s || api.solved) return;
    lane[+s.dataset.i] = null; draw(); api.keep?.(lane);
  });
  if (api.solved) { lane = p.order.slice(); draw(); }
  else if (Array.isArray(api.saved) && api.saved.length === 4 && api.saved.includes(null)) { lane = api.saved.map((c) => (c in SCARF ? c : null)); draw(); }
  return () => {};
}

// ---------------------------------------------------------------- Światła
function lights(el, p, api) {
  const ok = Array.isArray(api.saved) && api.saved.length === 9 && !api.saved.every(Boolean);
  let st = api.solved ? Array(9).fill(1) : ok ? api.saved.slice() : p.start.slice();
  const box = h(`<div class="lights">
    <div class="grid9">${st.map((_, i) => `<button class="bulb" data-i="${i}"><i></i></button>`).join('')}</div>
    <button class="btn ghost small reset">${getLang() === 'pl' ? 'Od nowa' : 'Reset'}</button>
  </div>`);
  el.append(box);
  const bulbs = [...box.querySelectorAll('.bulb')];
  const draw = () => bulbs.forEach((b, i) => b.classList.toggle('on', !!st[i]));
  const nb = (i) => { const r = (i / 3) | 0, c = i % 3, o = [i]; if (r > 0) o.push(i - 3); if (r < 2) o.push(i + 3); if (c > 0) o.push(i - 1); if (c < 2) o.push(i + 1); return o; };
  box.querySelector('.grid9').addEventListener('click', (e) => {
    const b = e.target.closest('.bulb'); if (!b || api.solved) return;
    nb(+b.dataset.i).forEach((j) => (st[j] ^= 1)); api.keep?.(st);
    tone(500 + st.reduce((a, x) => a + x, 0) * 80, 0, 0.08, { gain: 0.06, type: 'triangle' }); vibrate(10);
    draw();
    if (st.every(Boolean)) { box.classList.add('win'); setTimeout(() => api.solve(), 700); }
  });
  box.querySelector('.reset').onclick = () => { if (api.solved) return; st = p.start.slice(); api.keep?.(st); draw(); sfx('tick'); };
  draw();
  return () => {};
}

// ---------------------------------------------------------------- Zdjęcie (lider opisuje)
function photo(el, p) {
  const box = h(`<figure class="photo loading">
    <img alt="" referrerpolicy="no-referrer" src="${p.photo}">
    <figcaption>${p.credit || ''}</figcaption>
  </figure>`);
  el.append(box);
  const img = box.querySelector('img');
  img.onload = () => box.classList.remove('loading');
  img.onerror = () => { box.classList.remove('loading'); box.classList.add('err'); };
  return () => {};
}

export const WIDGETS = { photo, frost, scales, planets, morse, cipher, melody, harness, lights };
