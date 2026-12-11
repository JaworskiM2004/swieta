// Minigry, które otwierają pole odpowiedzi. Osoba z telefonem gra, a reszta drużyny w tym czasie szuka odpowiedzi.
// Każda zagadka ma inną: ubieranie choinki, lukrowanie piernika, gwiazdy do zapamiętania, pary kart.
// playGame(kind) → Promise (spełnia się po wygranej).
import { getLang, sfx, tone, vibrate, h, shakeEl, shuffle } from '../common.js?v=2612111142';
import { icon } from '../icons.js?v=2612111142';

const NS = 'http://www.w3.org/2000/svg';
const TXT = {
  tree: { pl: ['Ubierz choinkę!', 'Przeciągnij każdą ozdobę na jej miejsce na choince.'], en: ['Decorate the tree!', 'Drag each decoration onto its spot on the tree.'] },
  icing: { pl: ['Polukruj piernika!', 'Prowadź palcem po kropkach, aż cały lukier będzie biały.'], en: ['Ice the gingerbread man!', 'Trace the dots with your finger until all the icing is white.'] },
  stars: { pl: ['Powtórz gwiazdy!', 'Gwiazdy mrugają po kolei. Zapamiętaj i dotknij ich w tej samej kolejności.'], en: ['Repeat the stars!', 'The stars twinkle one by one. Remember them and tap in the same order.'] },
  memory: { pl: ['Znajdź pary!', 'Odkrywaj po dwie karty i znajdź wszystkie pary.'], en: ['Find the pairs!', 'Flip two cards at a time and find all the pairs.'] },
};

export function playGame(kind = 'tree') {
  const run = GAMES[kind] ? kind : 'tree';
  const pl = getLang() === 'pl';
  const [title, tip] = TXT[run][pl ? 'pl' : 'en'];
  return new Promise((resolve) => {
    const el = h(`<div class="catch mg mg-${run}">
      <div class="catch-top"><b>${title}</b><span class="catch-n"></span></div>
      <div class="mg-stage"></div>
      <div class="catch-tip">${tip}<br>${pl ? 'Reszta drużyny w tym czasie szuka odpowiedzi.' : 'Meanwhile the rest of the team looks for the answer.'}</div>
    </div>`);
    document.body.append(el);
    const nEl = el.querySelector('.catch-n');
    let done = false;
    const api = {
      pl,
      count: (t) => (nEl.textContent = t),
      finish() {
        if (done) return; done = true;
        sfx('ok'); vibrate([20, 50, 30]);
        el.classList.add('won');
        el.querySelector('.catch-top b').textContent = pl ? 'Brawo! Pole odpowiedzi otwarte' : 'Nice! The answer box is open';
        setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); resolve(); }, 300); }, 900);
      },
    };
    GAMES[run](el.querySelector('.mg-stage'), api);
    if (localStorage.getItem('swieta.test') === '1') setTimeout(api.finish, 1600); // tylko testy automatyczne
  });
}

// ---------------------------------------------------------------- pomocnicze
function svgEl(vb, inner) { const d = document.createElement('div'); d.innerHTML = `<svg xmlns="${NS}" viewBox="${vb}">${inner}</svg>`; return d.firstElementChild; }
function toSvg(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
const chime = (n) => tone(660 + n * 60, 0, 0.12, { gain: 0.07, type: 'triangle' });

// ---------------------------------------------------------------- 1. Ubierz choinkę (przeciąganie)
const ball = (c) => `<rect x="-3.5" y="-17" width="7" height="5" rx="1.2" fill="#c9a46b"/><circle r="12.5" fill="${c}"/><circle cx="-4" cy="-4" r="3.5" fill="#fff" opacity=".45"/><path d="M-12.5 0q12.5 6 25 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".5"/>`;
const DECO = {
  star: '<path d="M0-19l5.6 11.4 12.5 1.8-9.1 8.8 2.2 12.5L0 9.6l-11.2 5.9 2.2-12.5-9.1-8.8 12.5-1.8z" fill="#f2d27e" stroke="#fff3c4" stroke-width="1.5" stroke-linejoin="round"/>',
  red: ball('#e0675a'), blue: ball('#7f9be6'), purple: ball('#b48ce0'),
  bell: '<path d="M-11 8c2-3 2.4-6 2.4-10.5C-8.6-8-4.8-12 0-12s8.6 4 8.6 9.5c0 4.5.4 7.5 2.4 10.5z" fill="#e7c27d" stroke="#fff3c4" stroke-width="1.2"/><circle cy="11" r="3" fill="#e7c27d"/><path d="M-3-12q3-5 6 0" fill="none" stroke="#e0675a" stroke-width="2"/>',
  cane: '<path d="M4 15V-6a6 6 0 0 0-12 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M4 15V-6a6 6 0 0 0-12 0" fill="none" stroke="#e0675a" stroke-width="6" stroke-dasharray="3.5 3.5"/>',
  drop: '<path d="M0-15C6-6 11-1 11 5a11 11 0 0 1-22 0c0-6 5-11 11-20z" fill="#6fbf8a" stroke="#d9f5e3" stroke-width="1.2"/><path d="M-5 3a6 6 0 0 0 3 6" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>',
  heart: '<path d="M0 13C-13 4-15-5-9-10c4-3 7.5-1.5 9 1.5 1.5-3 5-4.5 9-1.5 6 5 4 14-9 23z" fill="#b9773f" stroke="#f6ead6" stroke-width="1.3" stroke-dasharray="2 2"/>',
  flake: '<g stroke="#e8f3ff" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M0-14v28M-12-7l24 14M-12 7l24-14"/><path d="M-3-11l3 3 3-3M-3 11l3-3 3 3"/></g>',
};
const SPOTS = { star: [150, 46], red: [128, 138], bell: [174, 148], flake: [150, 198], blue: [108, 222], purple: [192, 228], cane: [150, 290], drop: [84, 308], heart: [216, 304] };
function tree(stage, api) {
  const kinds = Object.keys(SPOTS);
  const trayPos = [[38, 412], [94, 412], [150, 412], [206, 412], [262, 412], [66, 454], [122, 454], [178, 454], [234, 454]];
  const home = {};
  shuffle(kinds).forEach((k, i) => (home[k] = { x: trayPos[i][0], y: trayPos[i][1] }));
  const lights = Array.from({ length: 16 }, (_, i) => { const y = 90 + i * 15, hw = y < 165 ? 65 * (y - 55) / 110 : y < 255 ? 95 * (y - 115) / 140 : 125 * (y - 190) / 150; const x = 150 + (((i * 47) % 100) / 100 - 0.5) * 1.6 * hw; return `<circle cx="${x.toFixed(1)}" cy="${y}" r="1.8" fill="#ffe7a3" opacity=".55"/>`; }).join('');
  const svg = svgEl('0 0 300 476', `
    <path d="M150 190L275 340Q150 356 25 340Z" fill="#24563c"/>
    <path d="M150 115L245 255Q150 270 55 255Z" fill="#2c6647"/>
    <path d="M150 55L215 165Q150 178 85 165Z" fill="#357652"/>
    <rect x="136" y="345" width="28" height="30" rx="3" fill="#6b4528"/>
    ${lights}
    ${kinds.map((k) => `<g transform="translate(${SPOTS[k][0]} ${SPOTS[k][1]})"><circle r="21" fill="rgba(0,0,0,.12)" stroke="rgba(255,255,255,.4)" stroke-dasharray="3 4"/><g opacity=".3">${DECO[k]}</g></g>`).join('')}
    <rect x="6" y="388" width="288" height="86" rx="18" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.08)"/>
    ${kinds.map((k) => `<g class="it" data-k="${k}" style="transform:translate(${home[k].x}px,${home[k].y}px)"><circle r="24" fill="transparent"/>${DECO[k]}</g>`).join('')}
  `);
  svg.classList.add('mg-svg');
  stage.append(svg);
  let placed = 0, drag = null;
  api.count(`0 / ${kinds.length}`);
  const put = (g, x, y, s = 1) => (g.style.transform = `translate(${x}px,${y}px) scale(${s})`);
  const LIFT = 26; // ozdoba nad palcem, żeby było ją widać
  svg.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.it'); if (!g || g.classList.contains('placed') || drag) return;
    e.preventDefault();
    drag = { g, k: g.dataset.k, id: e.pointerId };
    try { svg.setPointerCapture(e.pointerId); } catch {}
    g.parentNode.append(g); g.style.transition = 'none';
    const p = toSvg(svg, e); put(g, p.x, p.y - LIFT, 1.25); sfx('tick');
  });
  svg.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const p = toSvg(svg, e); put(drag.g, p.x, p.y - LIFT, 1.25); });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { g, k } = drag; drag = null;
    const p = toSvg(svg, e); p.y -= LIFT;
    const s = { x: SPOTS[k][0], y: SPOTS[k][1] };
    g.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)';
    if (dist(p, s) < 26) {
      g.classList.add('placed'); put(g, s.x, s.y); placed++; chime(placed); vibrate(15);
      api.count(`${placed} / ${kinds.length}`);
      if (placed === kinds.length) setTimeout(api.finish, 450);
    } else {
      const wrong = kinds.some((kk) => kk !== k && dist(p, { x: SPOTS[kk][0], y: SPOTS[kk][1] }) < 26);
      if (wrong) { sfx('wrong'); vibrate([30, 40, 30]); }
      put(g, home[k].x, home[k].y);
    }
  };
  svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
}

// ---------------------------------------------------------------- 2. Polukruj piernika (rysowanie po kropkach)
const BODY = 'M128 122A48 48 0 1 1 172 122L240 132A26 26 0 0 1 240 184L196 190L200 262L236 360A24 24 0 0 1 194 382L150 300L106 382A24 24 0 0 1 64 360L100 262L104 190L60 184A26 26 0 0 1 60 132Z';
const SMILE = 'M134 94Q150 110 166 94';
function icing(stage, api) {
  const K = 0.84, CX = 150, CY = 215; // lukier biegnie trochę wewnątrz brzegu
  const svg = svgEl('20 20 260 385', `
    <path d="${BODY}" fill="#b9773f" stroke="#7a4a22" stroke-width="3" stroke-linejoin="round"/>
    <path class="src" d="${BODY}" fill="none" stroke="none"/><path class="src" d="${SMILE}" fill="none" stroke="none"/>
    <circle cx="136" cy="72" r="5" fill="#3b2a1e"/><circle cx="164" cy="72" r="5" fill="#3b2a1e"/>
    <circle cx="150" cy="200" r="7" fill="#e0675a"/><circle cx="150" cy="232" r="7" fill="#6fbf8a"/><circle cx="150" cy="264" r="7" fill="#e7c27d"/>
    <g class="dots"></g><g class="ice"></g>
  `);
  svg.classList.add('mg-svg');
  stage.append(svg);
  const pts = [];
  svg.querySelectorAll('.src').forEach((path, j) => {
    const L = path.getTotalLength(), step = 10, n = Math.max(3, Math.round(L / step));
    for (let i = 0; i < n; i++) {
      const q = path.getPointAtLength((i / n) * L);
      // obrys: zmniejszony do środka; uśmiech: bez zmian
      pts.push(j === 0 ? { x: CX + (q.x - CX) * K, y: CY + (q.y - CY) * K } : { x: q.x, y: q.y });
    }
  });
  const dotsG = svg.querySelector('.dots'), iceG = svg.querySelector('.ice');
  dotsG.innerHTML = pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8"/>`).join('');
  const dots = [...dotsG.children];
  const iced = new Set();
  const need = pts.length - 2; // dwie zgubione kropki wybaczamy
  api.count('0 %');
  let line = null, last = null, n = 0;
  const TOL = 14;
  function paint(p) {
    if (last && dist(p, last) < 2) return;
    if (line) line.setAttribute('points', `${line.getAttribute('points')} ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    const a = last || p;
    let got = 0;
    pts.forEach((q, i) => { if (!iced.has(i) && segDist(q, a, p) < TOL) { iced.add(i); dots[i].classList.add('on'); got++; } });
    last = p;
    if (got) {
      if (++n % 4 === 0) tone(1800 + Math.random() * 600, 0, 0.03, { gain: 0.02, type: 'triangle' });
      const pct = Math.min(100, Math.round((iced.size / need) * 100));
      api.count(`${pct} %`);
      if (pct >= 80) svg.classList.add('hunt');
      if (iced.size >= need) { svg.classList.add('done'); setTimeout(api.finish, 400); }
    }
  }
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { svg.setPointerCapture(e.pointerId); } catch {}
    line = document.createElementNS(NS, 'polyline'); line.setAttribute('points', ''); iceG.append(line);
    last = null; paint(toSvg(svg, e));
  });
  svg.addEventListener('pointermove', (e) => { if (line) paint(toSvg(svg, e)); });
  const end = () => { line = null; last = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
}

// ---------------------------------------------------------------- 3. Powtórz gwiazdy (pamięć sekwencji)
const STAR = 'M0-24l7 14.3 15.8 2.3-11.4 11.1 2.7 15.7L0 12-14.1 19.4l2.7-15.7L-22.8-7.4l15.8-2.3z';
function stars(stage, api) {
  const POS = [[70, 92], [152, 58], [236, 108], [208, 214], [100, 226], [156, 318]];
  const COL = ['#fff3c4', '#f2d27e', '#9db0f0', '#e8a0c8', '#86c9a1', '#f0a868'];
  const FREQ = [523, 587, 659, 784, 880, 1047];
  const LENS = [4, 5, 6];
  const status = h('<div class="mg-status"></div>');
  const svg = svgEl('0 0 300 370', `
    <path d="M${POS.map((p) => p.join(' ')).join('L')}Z" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="1.5" stroke-dasharray="3 6"/>
    ${POS.map(([x, y], i) => `<g class="st" data-i="${i}" transform="translate(${x} ${y})" style="--c:${COL[i]}"><circle class="halo" r="40"/><circle r="36" fill="transparent"/><path d="${STAR}"/></g>`).join('')}
  `);
  svg.classList.add('mg-svg');
  stage.append(status, svg);
  const gs = [...svg.querySelectorAll('.st')];
  const seq = [];
  while (seq.length < LENS[LENS.length - 1]) { const r = (Math.random() * 6) | 0; if (r !== seq[seq.length - 1]) seq.push(r); }
  let round = 0, pos = 0, phase = 'show', timers = [];
  const flash = (i, ms = 420) => { gs[i].classList.add('on'); tone(FREQ[i], 0, ms / 1000, { gain: 0.12, attack: 0.01, release: 0.12 }); timers.push(setTimeout(() => gs[i].classList.remove('on'), ms)); };
  function show() {
    phase = 'show'; pos = 0;
    api.count(`${api.pl ? 'Runda' : 'Round'} ${round + 1} / ${LENS.length}`);
    status.textContent = api.pl ? 'Patrz uważnie…' : 'Watch closely…';
    svg.classList.add('watch');
    const len = LENS[round];
    for (let k = 0; k < len; k++) timers.push(setTimeout(() => flash(seq[k]), 700 + k * 650));
    timers.push(setTimeout(() => { phase = 'input'; svg.classList.remove('watch'); status.textContent = api.pl ? 'Teraz Ty! Dotknij w tej samej kolejności' : 'Your turn! Tap in the same order'; }, 700 + len * 650));
  }
  svg.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.st'); if (!g || phase !== 'input') return;
    const i = +g.dataset.i;
    flash(i, 260);
    if (i !== seq[pos]) {
      phase = 'wait'; sfx('wrong'); shakeEl(svg);
      status.textContent = api.pl ? 'Pomyłka! Jeszcze raz…' : 'Oops! Once more…';
      timers.push(setTimeout(show, 1100));
      return;
    }
    pos++;
    if (pos === LENS[round]) {
      phase = 'wait'; round++;
      if (round === LENS.length) { status.textContent = '✦'; setTimeout(api.finish, 400); return; }
      status.textContent = api.pl ? 'Dobrze! Następna runda' : 'Correct! Next round';
      sfx('hint');
      timers.push(setTimeout(show, 1100));
    }
  });
  show();
}

// ---------------------------------------------------------------- 4. Znajdź pary (memory)
const CARDS = [['gift', '#e0675a'], ['star', '#f2d27e'], ['reindeer', '#d0a274'], ['frost', '#9db0f0'], ['cookie', '#d79a5e'], ['bulb', '#f6c45a'], ['note', '#86c9a1'], ['house', '#e8a0c8']];
function memory(stage, api) {
  const deck = shuffle([...CARDS.keys(), ...CARDS.keys()]);
  const grid = h(`<div class="mg-grid">${deck.map((k) => `<button class="card" data-k="${k}" aria-label="card"><span class="back">✦</span><span class="face" style="--c:${CARDS[k][1]}">${icon(CARDS[k][0], 34)}</span></button>`).join('')}</div>`);
  stage.append(grid);
  let open = [], found = 0, busy = false;
  const flip = (c, on) => { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); c.classList.toggle('open', on); };
  api.count(`0 / ${CARDS.length}`);
  grid.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (!c || busy || c.classList.contains('open')) return;
    flip(c, true); sfx('tick'); open.push(c);
    if (open.length < 2) return;
    const [a, b] = open; open = [];
    if (a.dataset.k === b.dataset.k) {
      found++; api.count(`${found} / ${CARDS.length}`);
      setTimeout(() => { a.classList.add('done'); b.classList.add('done'); chime(found); vibrate(15); }, 250);
      if (found === CARDS.length) setTimeout(api.finish, 700);
    } else {
      busy = true;
      setTimeout(() => { flip(a, false); flip(b, false); busy = false; }, 900);
    }
  });
}

const GAMES = { tree, icing, stars, memory };
