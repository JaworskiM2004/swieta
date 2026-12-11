// „Describe & Draw” – jedna osoba opisuje obrazek, reszta rysuje palcem na telefonach.
import { t, getLang, onLang, langSwitch, snow, sfx, audio, $, h, toast, shakeEl, vibrate } from '../common.js?v=2612111109';
import { icon } from '../icons.js?v=2612111109';
import { IMAGES, imageSvg } from './images.js?v=2612111109';
import * as api from './api.js?v=2612111109';

const app = $('#app');
const L = (pl, en) => (getLang() === 'pl' ? pl : en);
const SKEY = 'swieta.dd';
let me = JSON.parse(localStorage.getItem(SKEY) || 'null'); // {code, player, name}
let st = null; // ostatni stan z serwera
let viewKey = '';
let autoRev = {};
let poll = null;
let sent = {}; // runda → wysłane
let revealCache = {};
const DRAFT = 'swieta.dd.draft';
const active = (p) => !p.away;
const isAway = (id) => { const p = st?.players.find((x) => x.id === id); return !p || p.away; };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imgIndex = (room) => (room.seed + room.round) % IMAGES.length;
const nameOf = (id) => st?.players.find((p) => p.id === id)?.name || '—';

// ---------------------------------------------------------------- Start
function home() {
  stopPoll(); viewKey = '';
  const code0 = (new URLSearchParams(location.search).get('k') || '').toUpperCase().slice(0, 4);
  let mode = 'rotate';
  const el = h(`<div class="col grow dd-home">
    <div class="row" style="justify-content:space-between"><a class="chip" href="./">${icon('back', 14)} ${L('Gry', 'Games')}</a><span class="ls"></span></div>
    <div class="col rise" style="gap:6px; margin-top:6px">
      <h1 class="dd-title">Describe <span>&amp;</span> Draw</h1>
      <p class="muted">${L('Jedna osoba widzi obrazek i opisuje go słowami. Reszta rysuje palcem, bez podglądania. Na koniec porównujecie.', 'One person sees a picture and describes it in words. Everyone else draws it with a finger, no peeking. Then you compare.')}</p>
    </div>
    <input class="field rise" id="name" maxlength="24" placeholder="${L('Twoje imię', 'Your name')}" value="${esc(me?.name || localStorage.getItem('swieta.name') || '')}" autocomplete="off">
    <div class="card col dd-box rise" style="animation-delay:.08s">
      <b>${L('Dołącz do gry', 'Join a game')}</b>
      <small class="dim">${L('Kod (4 litery) ma osoba, która stworzyła pokój – albo otwórz link od niej.', 'The 4-letter code is shown to whoever created the room – or open the link they send.')}</small>
      <div class="row"><input class="field code" id="code" maxlength="4" placeholder="${L('KOD', 'CODE')}" value="${esc(code0)}" autocomplete="off" autocapitalize="characters"><button class="btn" id="join">${L('Dołącz', 'Join')}</button></div>
    </div>
    <div class="card col dd-box rise" style="animation-delay:.16s">
      <b>${L('Nowa gra', 'New game')}</b>
      <small class="dim">${L('Dostaniesz kod do pokazania reszcie.', 'You get a code to show the others.')}</small>
      <div class="seg"><button data-m="rotate" class="on">${icon('people', 18)}<span>${L('Drużyna', 'Team')}<small>${L('opisujecie na zmianę', 'take turns describing')}</small></span></button><button data-m="fixed">${icon('mask', 18)}<span>${L('Cała sala', 'Whole room')}<small>${L('opisuje prowadzący', 'the host describes')}</small></span></button></div>
      <button class="btn ghost wide" id="create">${L('Stwórz pokój', 'Create a room')}</button>
    </div>
  </div>`);
  el.querySelector('.ls').append(langSwitch());
  el.querySelectorAll('.seg button').forEach((b) => (b.onclick = () => { mode = b.dataset.m; el.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)); sfx('tick'); }));
  const nameEl = el.querySelector('#name'), codeEl = el.querySelector('#code');
  const needName = () => { const n = nameEl.value.trim(); if (!n) { shakeEl(nameEl); nameEl.focus(); return null; } localStorage.setItem('swieta.name', n); return n; };
  el.querySelector('#create').onclick = async (e) => {
    const n = needName(); if (!n) return;
    audio(); e.target.disabled = true;
    try { const r = await api.createRoom(n, mode); enter({ code: r.code, player: r.player, name: n }); }
    catch (err) { toast(L('Nie udało się utworzyć pokoju', 'Could not create a room')); e.target.disabled = false; }
  };
  el.querySelector('#join').onclick = async (e) => {
    const n = needName(); if (!n) return;
    const c = codeEl.value.trim().toUpperCase();
    if (c.length !== 4) return shakeEl(codeEl);
    audio(); e.target.disabled = true;
    try { const pid = await api.joinRoom(c, n); enter({ code: c, player: pid, name: n }); }
    catch (err) { toast(/not found/.test(err.message) ? L('Nie ma takiego pokoju', 'No such room') : L('Nie udało się dołączyć', 'Could not join')); shakeEl(codeEl); e.target.disabled = false; }
  };
  app.innerHTML = ''; app.append(el);
}
function enter(s) {
  me = s; localStorage.setItem(SKEY, JSON.stringify(me));
  history.replaceState(null, '', `?k=${me.code}`);
  sfx('unlock'); startPoll(); keepAwake();
}
function leave(tellServer) { if (tellServer && me) api.leave(me.code, me.player).catch(() => {}); localStorage.removeItem(SKEY); localStorage.removeItem(DRAFT); me = null; history.replaceState(null, '', location.pathname); home(); }

// ---------------------------------------------------------------- Odpytywanie
function startPoll() { stopPoll(); tick(); poll = setInterval(tick, 1200); }
function stopPoll() { clearInterval(poll); poll = null; }
let failCount = 0;
async function tick() {
  try {
    const s = await api.state(me.code, me.player);
    failCount = 0;
    if (!s.room) { toast(L('Pokój wygasł', 'The room has expired')); return leave(); }
    if (!s.players.some((p) => p.id === me.player)) { toast(L('Nie ma Cię już w tym pokoju', 'You are no longer in this room')); return leave(); }
    st = s; draw();
  } catch { if (++failCount === 3) toast(L('Słabe połączenie…', 'Weak connection…')); }
}

// ---------------------------------------------------------------- Widoki
function header(sub) {
  const el = h(`<div class="bar"><div class="where"><small>${L('Pokój', 'Room')} ${me.code} · ${esc(me.name)}</small><b>${sub}</b></div><button class="iconbtn" aria-label="menu">${icon('menu', 20)}</button></div>`);
  el.querySelector('.iconbtn').onclick = menu;
  return el;
}
function draw() {
  const r = st.room;
  const isDescriber = r.describer === me.player;
  const isHost = r.host === me.player;
  const role = r.phase === 'draw' ? (isDescriber ? 'desc' : sent[r.round] || st.done.includes(me.player) ? 'sent' : 'draw') : r.phase;
  const key = `${r.phase}:${r.round}:${role}`;
  if (key !== viewKey) {
    viewKey = key;
    app.innerHTML = '';
    if (r.phase === 'lobby') app.append(lobby(isHost));
    else if (role === 'desc') app.append(describer(r));
    else if (role === 'draw') app.append(drawer(r));
    else if (role === 'sent') app.append(waiting(r));
    else app.append(revealView(r, isHost || isDescriber));
  }
  // drobne aktualizacje bez przebudowy
  const drawers = st.players.filter((p) => p.id !== r.describer && (active(p) || st.done.includes(p.id)));
  app.querySelectorAll('.cnt').forEach((e) => (e.textContent = `${st.done.length}/${drawers.length}`));
  const lead = isHost || isAway(r.host);
  app.querySelectorAll('.lead-only').forEach((e) => (e.hidden = !(lead || isAway(r.describer))));
  app.querySelectorAll('.lead-start').forEach((e) => (e.hidden = !lead));
  app.querySelectorAll('.lead-wait').forEach((e) => (e.hidden = lead));
  // opisujący zniknął, a wszyscy już narysowali → pokaż rysunki automatycznie
  if (r.phase === 'draw' && isAway(r.describer) && drawers.length && st.done.length >= drawers.length && !autoRev[r.round]) { autoRev[r.round] = 1; api.reveal(me.code, r.round).catch(() => {}); }
  const pl = app.querySelector('.players');
  if (pl) pl.innerHTML = st.players.map((p) => `<span class="chip ${p.id === r.host ? 'host' : ''} ${p.away ? 'away' : ''}">${p.id === r.host ? icon('star', 13) : ''}${esc(p.name)}</span>`).join('');
  const startBtn = app.querySelector('#start');
  if (startBtn && !startBtn.dataset.busy) startBtn.disabled = st.players.filter(active).length < 2;
  if (role === 'desc' && drawers.length && st.done.length === drawers.length && !app.querySelector('.all-in')) {
    app.querySelector('#show')?.classList.add('pulse', 'all-in'); sfx('hint');
  }
}

function lobby(isHost) {
  const link = `${location.origin}${location.pathname}?k=${me.code}`;
  const el = h(`<div class="col grow">
    ${header(L('Poczekalnia', 'Lobby')).outerHTML}
    <div class="col center grow" style="gap:16px">
      <small class="dim" style="letter-spacing:.14em; font-weight:700">${L('KOD POKOJU', 'ROOM CODE')}</small>
      <div class="bigcode">${[...me.code].map((c) => `<span>${c}</span>`).join('')}</div>
      <button class="chip" id="share">${L('Wyślij link', 'Share link')}</button>
      <p class="muted" style="font-size:14px; max-width:320px">${st.room.mode === 'fixed' ? L('Tryb „cała sala”: prowadzący opisuje, wszyscy inni rysują.', '"Whole room" mode: the host describes, everyone else draws.') : L('Tryb drużynowy: opisujecie po kolei, każdy po razie.', 'Team mode: you take turns describing, one each.')}</p>
      <div class="players"></div>
    </div>
    <button class="btn wide lead-start" id="start" hidden>${L('Zaczynamy', 'Start')} ✦</button><p class="dim lead-wait" style="text-align:center">${L('Czekamy, aż założyciel pokoju zacznie…', 'Waiting for the room creator to start…')}</p>
  </div>`);
  el.querySelector('.iconbtn').onclick = menu;
  el.querySelector('#share').onclick = async () => {
    try { if (navigator.share) await navigator.share({ title: 'Describe & Draw', url: link }); else { await navigator.clipboard.writeText(link); toast(L('Skopiowano link', 'Link copied')); } } catch {}
  };
  const sb = el.querySelector('#start');
  if (sb) sb.onclick = async () => { sb.disabled = true; sb.dataset.busy = 1; sfx('unlock'); await api.nextRound(me.code, st.room.round).catch(() => {}); tick(); };
  return el;
}

function describer(r) {
  const im = IMAGES[imgIndex(r)];
  const el = h(`<div class="col grow">
    ${header(`${L('Runda', 'Round')} ${r.round} · ${L('Ty opisujesz', 'You describe')}`).outerHTML}
    <div class="paper rise">${imageSvg(imgIndex(r))}</div>
    <div class="tipbox">${icon('mask', 18)}<span>${L('Opisz kształty, linie i ich położenie. Nie mów, co to jest! (to: ', 'Describe shapes, lines and where they are. Don\'t say what it is! (it\'s: ')}<b>${t(im)}</b>)</span></div>
    <div class="row" style="justify-content:space-between"><span class="muted">${L('Gotowe rysunki', 'Drawings in')}: <b class="cnt"></b></span></div>
    <button class="btn wide" id="show">${L('Pokaż rysunki', 'Show the drawings')}</button>
  </div>`);
  el.querySelector('.iconbtn').onclick = menu;
  el.querySelector('#show').onclick = async (e) => { e.target.disabled = true; sfx('unlock'); await api.reveal(me.code, r.round).catch(() => {}); tick(); };
  return el;
}

function drawer(r) {
  const el = h(`<div class="col grow">
    ${header(`${L('Runda', 'Round')} ${r.round} · ${L('opisuje', 'describing')}: ${esc(nameOf(r.describer))}`).outerHTML}
    <div class="paper draw rise"><canvas width="600" height="600"></canvas></div>
    <p class="dim" style="font-size:13px; text-align:center">${L('Tylko czarny, bez gumki. Co narysujesz, zostaje.', 'Black only, no eraser. What you draw stays.')}</p>
    <button class="btn wide" id="send">${L('Gotowe – wyślij', 'Done – send')}</button>
  </div>`);
  el.querySelector('.iconbtn').onclick = menu;
  const cv = el.querySelector('canvas');
  const ctx = cv.getContext('2d');
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a2522'; ctx.lineWidth = 9;
  let pts = null, strokes = 0, pid = null;
  const draftKey = `${me.code}:${r.round}`;
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d && d.k === draftKey) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, 600, 600); im.src = d.png; strokes = d.n || 1; } } catch {}
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ k: draftKey, png: cv.toDataURL('image/png'), n: strokes })); } catch {} };
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 600, ((e.clientY - b.top) / b.height) * 600]; };
  cv.addEventListener('pointerdown', (e) => { if (pid !== null) return; pid = e.pointerId; cv.setPointerCapture(e.pointerId); pts = [pos(e)]; const [x, y] = pts[0]; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.28); ctx.fillStyle = '#2a2522'; ctx.fill(); strokes++; });
  cv.addEventListener('pointermove', (e) => {
    if (!pts || e.pointerId !== pid) return;
    for (const ev of e.getCoalescedEvents?.() || [e]) {
      pts.push(pos(ev));
      const n = pts.length;
      if (n < 3) continue;
      const [a, b, c] = [pts[n - 3], pts[n - 2], pts[n - 1]];
      ctx.beginPath();
      ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      ctx.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
      ctx.stroke();
    }
  });
  const end = (e) => { if (e.pointerId !== pid) return; pts = null; pid = null; saveDraft(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  let arm = false;
  el.querySelector('#send').onclick = async (e) => {
    if (!strokes && !arm) { arm = true; e.target.textContent = L('Pusta kartka? Dotknij jeszcze raz', 'Blank page? Tap again'); return; }
    e.target.disabled = true;
    const out = document.createElement('canvas'); out.width = out.height = 420;
    const o = out.getContext('2d'); o.fillStyle = '#fbf7f0'; o.fillRect(0, 0, 420, 420); o.drawImage(cv, 0, 0, 420, 420);
    try {
      await api.submit(me.code, r.round, me.player, out.toDataURL('image/png'));
      sent[r.round] = true; localStorage.removeItem(DRAFT); sfx('ok'); vibrate(30); tick();
    } catch (err) {
      toast(/wrong round/.test(err.message) ? L('Runda już się skończyła', 'The round is already over') : L('Nie wysłano, spróbuj jeszcze raz', 'Not sent, try again'));
      e.target.disabled = false;
    }
  };
  return el;
}

function waiting(r) {
  const el = h(`<div class="col grow">
    ${header(`${L('Runda', 'Round')} ${r.round}`).outerHTML}
    <div class="col center grow" style="gap:14px">
      <div class="okmark pop">${icon('check', 44)}</div>
      <h2>${L('Wysłane!', 'Sent!')}</h2>
      <p class="muted">${L('Czekamy na resztę', 'Waiting for the others')}: <b class="cnt"></b></p>
    </div>
    <button class="btn ghost wide lead-only" id="force" hidden>${L('Pokaż rysunki teraz', 'Show the drawings now')}</button>
  </div>`);
  el.querySelector('.iconbtn').onclick = menu;
  let armF = false;
  el.querySelector('#force').onclick = async (e) => { if (!armF) { armF = true; e.target.textContent = L('Nie wszyscy skończyli – na pewno?', 'Not everyone is done – sure?'); return; } e.target.disabled = true; await api.reveal(me.code, r.round).catch(() => {}); tick(); };
  return el;
}

function revealView(r, canNext) {
  const im = IMAGES[imgIndex(r)];
  const el = h(`<div class="col grow">
    ${header(`${L('Runda', 'Round')} ${r.round}: ${t(im)}`).outerHTML}
    <div class="gallery grow">
      <figure class="orig pop"><div class="paper">${imageSvg(imgIndex(r))}</div><figcaption>${L('Oryginał', 'Original')} · ${L('opisywał(a)', 'described by')} ${esc(nameOf(r.describer))}</figcaption></figure>
      <div class="grid2"><p class="dim">${L('Ładuję rysunki…', 'Loading drawings…')}</p></div>
    </div>
    <button class="btn wide ${canNext ? '' : 'lead-start'}" id="next" ${canNext ? '' : 'hidden'}>${L('Następna runda', 'Next round')} →</button>${canNext ? '' : `<p class="dim lead-wait" style="text-align:center; font-size:13px">${L('Za chwilę następna runda…', 'Next round coming up…')}</p>`}
  </div>`);
  el.querySelector('.iconbtn').onclick = menu;
  sfx('win');
  const grid = el.querySelector('.grid2');
  const show = (list) => {
    if (!list.length) { grid.innerHTML = `<p class="dim">${L('Nikt nic nie wysłał.', 'Nobody sent anything.')}</p>`; return; }
    list = list.filter((d) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.png));
    if (!list.length) { grid.innerHTML = `<p class="dim">${L('Nikt nic nie wysłał.', 'Nobody sent anything.')}</p>`; return; }
    grid.innerHTML = list.map((d, i) => `<figure class="pop" style="animation-delay:${0.15 + i * 0.12}s"><img src="${d.png}" alt=""><figcaption>${esc(nameOf(d.player))}</figcaption></figure>`).join('');
  };
  const ck = `${me.code}:${r.round}`;
  if (revealCache[ck]) show(revealCache[ck]);
  else api.drawings(me.code, r.round).then((l) => { revealCache[ck] = l; show(l); }).catch(() => (grid.innerHTML = `<p class="dim">${L('Nie udało się pobrać rysunków.', 'Could not load drawings.')}</p>`));
  const nb = el.querySelector('#next');
  if (nb) nb.onclick = async () => { nb.disabled = true; sfx('tap'); await api.nextRound(me.code, r.round).catch(() => {}); tick(); };
  return el;
}

function menu() {
  sfx('tap');
  const m = h(`<div class="menu"><div class="panel">
    <div class="mrow"><b>${L('Język', 'Language')}</b><span class="ls"></span></div>
    <div class="mrow"><span class="muted">${L('Kod pokoju', 'Room code')}: <b>${me.code}</b></span></div>
    <button class="btn ghost wide" id="leave">${L('Wyjdź z pokoju', 'Leave the room')}</button>
    <button class="btn wide close">${L('Zamknij', 'Close')}</button>
  </div></div>`);
  m.querySelector('.ls').append(langSwitch());
  m.onclick = (e) => { if (e.target === m) m.remove(); };
  m.querySelector('.close').onclick = () => m.remove();
  let armL = false;
  m.querySelector('#leave').onclick = (e) => { if (!armL) { armL = true; e.target.textContent = L('Na pewno wyjść?', 'Leave for sure?'); return; } m.remove(); leave(true); };
  document.body.append(m);
}
onLang(() => { if (me && st) { viewKey = ''; draw(); } else if (!me) home(); });

snow({ density: 0.5 });
const kParam = (new URLSearchParams(location.search).get('k') || '').toUpperCase();
if (me && kParam && kParam !== me.code) { me = null; localStorage.removeItem(SKEY); }
if (me) startPoll(); else home();
// telefon wrócił z uśpienia / innej karty → od razu odśwież
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) { tick(); keepAwake(); } });
// ekran nie gaśnie w trakcie gry
let wake = null;
async function keepAwake() { try { if (me && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => (wake = null)); } } catch {} }
