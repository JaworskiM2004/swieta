// Zręcznościówka: łap spadające pierniki / gwiazdki / prezenty. Zwraca Promise, gdy złapane GOAL.
import { getLang, sfx, tone, vibrate, h } from '../common.js';

const GOAL = 8;
const SHAPES = {
  cookies: { path: 'M0 9C-9 3-11-4-6.5-7.5-3.6-9.6-1-8.4 0-6c1-2.4 3.6-3.6 6.5-1.5C11-4 9 3 0 9z', fill: '#b9773f', stroke: '#f6ead6', pl: 'Złap 8 pierników!', en: 'Catch 8 gingerbreads!' },
  stars: { path: 'M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5L-9.5-3.1l6.6-.9z', fill: '#f2d27e', stroke: '#fff6dc', pl: 'Złap 8 spadających gwiazd!', en: 'Catch 8 falling stars!' },
  gifts: { path: 'M-8-3h16v11h-16zM-9-7h18v4h-18zM0-7v15M0-7c-2-4-7-5-6-1M0-7c2-4 7-5 6-1', fill: '#e0675a', stroke: '#fbe7c0', pl: 'Złap 8 prezentów!', en: 'Catch 8 presents!' },
};
// Zwykły „ludzik” piernikowy wygląda lepiej niż serce – nadpisujemy kształt.
SHAPES.cookies.path = 'M14.8 5.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 1 1 5.6 0zM9.6 8.4c-1.6.3-3.6.6-4.6 1.3-1 .7-.2 2 .9 1.8l3-.5c-.5 2.2-1.2 4.2-2.4 6.3-.7 1.2.7 2.2 1.7 1.2L12 15.2l3.8 3.3c1 1 2.4 0 1.7-1.2-1.2-2.1-1.9-4.1-2.4-6.3l3 .5c1.1.2 1.9-1.1.9-1.8-1-.7-3-1-4.6-1.3z';
SHAPES.cookies.off = [-12, -11.5]; SHAPES.cookies.k = 1.35;

export function playCatch(kind = 'cookies') {
  const S = SHAPES[kind] || SHAPES.cookies;
  const pl = getLang() === 'pl';
  return new Promise((resolve) => {
    const el = h(`<div class="catch">
      <div class="catch-top"><b>${pl ? S.pl : S.en}</b><span class="catch-n">0 / ${GOAL}</span></div>
      <canvas></canvas>
      <div class="catch-tip">${pl ? 'Dotykaj spadających – reszta drużyny w tym czasie szuka odpowiedzi.' : 'Tap them as they fall – meanwhile the team searches for the answer.'}</div>
    </div>`);
    document.body.append(el);
    const cv = el.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const nEl = el.querySelector('.catch-n');
    const shape = new Path2D(S.path);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W, H;
    const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
    size(); addEventListener('resize', size);
    const items = [], sparks = [];
    let caught = 0, last = performance.now(), spawnIn = 0, done = false;
    function spawn() {
      const sc = 2.2 + Math.random() * 0.8;
      items.push({ x: 30 + Math.random() * (W - 60), y: -30, vy: 90 + Math.random() * 60 + caught * 9, vx: (Math.random() - .5) * 40, rot: Math.random() * 6, vr: (Math.random() - .5) * 2.5, sc });
    }
    function hit(e) {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (Math.hypot(it.x - x, it.y - y) < 14 * it.sc + 14) {
          items.splice(i, 1); caught++;
          nEl.textContent = `${Math.min(caught, GOAL)} / ${GOAL}`;
          for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 160; sparks.push({ x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 }); }
          tone(700 + caught * 70, 0, 0.09, { gain: 0.07, type: 'triangle' }); vibrate(12);
          if (caught >= GOAL) finish();
          return;
        }
      }
    }
    cv.addEventListener('pointerdown', hit);
    if (localStorage.getItem('swieta.test') === '1') setTimeout(() => { caught = GOAL; finish(); }, 1600); // tylko testy automatyczne
    function finish() {
      done = true; sfx('ok'); vibrate([20, 50, 30]);
      el.classList.add('won');
      el.querySelector('.catch-top b').textContent = pl ? 'Brawo! Pole odpowiedzi otwarte' : 'Nice! The answer box is open';
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); removeEventListener('resize', size); resolve(); }, 300); }, 900);
    }
    (function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!done && (spawnIn -= dt) <= 0) { spawn(); spawnIn = 0.55 + Math.random() * 0.5; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt; it.x += it.vx * dt; it.rot += it.vr * dt;
        if (it.y > H + 40) { items.splice(i, 1); continue; }
        ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.scale(it.sc * (S.k || 1), it.sc * (S.k || 1)); if (S.off) ctx.translate(S.off[0], S.off[1]);
        ctx.fillStyle = S.fill; ctx.fill(shape);
        ctx.lineWidth = 1.1; ctx.strokeStyle = S.stroke; ctx.setLineDash([1.6, 1.8]); ctx.stroke(shape);
        ctx.restore();
      }
      ctx.setLineDash([]);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt * 1.6;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = p.life; ctx.fillStyle = '#ffe3a3'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 6.28); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (el.isConnected) requestAnimationFrame(loop);
    })(performance.now());
  });
}
