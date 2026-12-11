// Świąteczne kalambury – jeden telefon, osoba pokazująca widzi hasło.
import { t, getLang, onLang, langSwitch, snow, sfx, audio, tone, $, h, vibrate, shuffle } from './common.js';
import { icon } from './icons.js';

const L = (pl, en) => (getLang() === 'pl' ? pl : en);
const PROMPTS = [
  ['Ubieranie choinki', 'Decorating the tree'], ['Lepienie pierogów', 'Making dumplings'], ['Karp w wannie', 'A carp in the bathtub'],
  ['Kevin sam w domu', 'Home Alone'], ['Mikołaj utknął w kominie', 'Santa stuck in a chimney'], ['Lepienie bałwana', 'Building a snowman'],
  ['Bitwa na śnieżki', 'Snowball fight'], ['Jazda na łyżwach', 'Ice skating'], ['Zjazd na sankach', 'Sledding downhill'],
  ['Rozpakowywanie prezentu', 'Unwrapping a present'], ['Pakowanie prezentu', 'Wrapping a present'], ['Śpiewanie kolęd', 'Singing carols'],
  ['Łamanie się opłatkiem', 'Sharing the Christmas wafer'], ['Szukanie pierwszej gwiazdki', 'Looking for the first star'], ['Pieczenie pierników', 'Baking gingerbread'],
  ['Pocałunek pod jemiołą', 'A kiss under the mistletoe'], ['Renifer Rudolf', 'Rudolph the reindeer'], ['Elf w warsztacie', 'An elf in the workshop'],
  ['Grinch kradnie święta', 'The Grinch stealing Christmas'], ['Aniołek na śniegu', 'Snow angel'], ['Gorąca czekolada', 'Hot chocolate'],
  ['Brzydki świąteczny sweter', 'Ugly Christmas sweater'], ['Bombka spada z choinki', 'A bauble falling off the tree'], ['Zaplątane lampki', 'Tangled fairy lights'],
  ['Kulig', 'Sleigh ride'], ['Fajerwerki w Sylwestra', 'New Year\'s fireworks'], ['Zakupy w świątecznym tłumie', 'Christmas shopping in a crowd'],
  ['Przejedzenie po Wigilii', 'Too full after Christmas dinner'], ['Mikołaj na saniach', 'Santa on his sleigh'], ['Choinka się przewraca', 'The tree falling over'],
  ['Pisanie listu do Mikołaja', 'Writing a letter to Santa'], ['Wieszanie skarpety', 'Hanging a stocking'], ['Topniejący bałwan', 'A melting snowman'],
  ['Zimny prysznic w zimie', 'A cold shower in winter'], ['Odśnieżanie auta', 'Clearing snow off a car'], ['Poślizg na lodzie', 'Slipping on ice'],
  ['Kopernik patrzy w gwiazdy', 'Copernicus stargazing'], ['Toruński piernik', 'Toruń gingerbread'], ['Lepienie igloo', 'Building an igloo'],
  ['Pingwin', 'Penguin'], ['Niedźwiedź polarny', 'Polar bear'], ['Opowiadanie dowcipu przy stole', 'Telling a joke at dinner'],
  ['Mikołaj na diecie', 'Santa on a diet'], ['Zamarznięty nos', 'A frozen nose'], ['Narciarz', 'Skier'],
];

let deck = shuffle(PROMPTS.map((_, i) => i));
let idx = 0, score = 0, dur = +(localStorage.getItem('swieta.kal.dur') || 60);
let timer = null, endAt = 0, phase = 'hidden'; // hidden | live | over

const app = $('#app');
function render() {
  app.innerHTML = '';
  const el = h(`<div class="col grow kal">
    <div class="row" style="justify-content:space-between"><a class="chip" href="./">${icon('back', 14)} ${L('Gry', 'Games')}</a><span class="ls"></span></div>
    <div class="row" style="justify-content:space-between; margin-top:4px">
      <h1 class="kal-title">${L('Kalambury', 'Charades')}</h1>
      <div class="row" style="gap:8px"><button class="chip" id="dur">${icon('hourglass', 14)} ${dur} s</button><span class="chip">${icon('check', 14)} <b id="score">${score}</b></span></div>
    </div>
    <div class="kal-card grow" id="card"></div>
    <div class="row kal-actions" id="acts"></div>
  </div>`);
  el.querySelector('.ls').append(langSwitch());
  el.querySelector('#dur').onclick = () => { if (phase === 'live') return; dur = dur === 60 ? 90 : dur === 90 ? 120 : 60; localStorage.setItem('swieta.kal.dur', dur); sfx('tick'); render(); };
  app.append(el);
  drawCard();
}
function drawCard() {
  const card = $('#card'), acts = $('#acts');
  const p = PROMPTS[deck[idx % deck.length]];
  const word = getLang() === 'pl' ? p[0] : p[1];
  if (phase === 'hidden') {
    card.className = 'kal-card grow hidden';
    card.innerHTML = `<div class="center col" style="gap:14px">${icon('mask', 56)}<b>${L('Pokazujący: dotknij, żeby zobaczyć hasło', 'Actor: tap to see the word')}</b><small class="dim">${L('Reszta – nie podglądać!', 'Everyone else – no peeking!')}</small></div>`;
    card.onclick = () => { audio(); sfx('unlock'); phase = 'live'; endAt = Date.now() + dur * 1000; tickTimer(); timer = setInterval(tickTimer, 200); drawCard(); };
    acts.innerHTML = '';
    return;
  }
  card.onclick = null;
  card.className = `kal-card grow ${phase}`;
  card.innerHTML = `<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="bg"/><circle cx="60" cy="60" r="54" class="fg" id="fg"/></svg>
    <div class="center col" style="gap:10px; position:relative">
      <small class="dim" id="tl"></small>
      <div class="kal-word pop">${word}</div>
      ${phase === 'over' ? `<b style="color:var(--red)">${L('Czas minął!', 'Time\'s up!')}</b>` : ''}
    </div>`;
  if (phase === 'live') {
    acts.innerHTML = `<button class="btn ghost" id="skip">${L('Pomiń', 'Skip')}</button><button class="btn" id="got">${icon('check', 20)} ${L('Zgadli!', 'Guessed!')}</button>`;
    $('#got').onclick = () => { score++; sfx('ok'); vibrate([20, 40, 20]); next(); };
    $('#skip').onclick = () => { sfx('tap'); next(); };
  } else {
    acts.innerHTML = `<button class="btn wide" id="nx">${L('Następne hasło', 'Next word')}</button>`;
    $('#nx').onclick = () => { sfx('tap'); idx++; phase = 'hidden'; render(); };
  }
  tickTimer();
}
function tickTimer() {
  const fg = $('#fg'), tl = $('#tl');
  if (!fg) return;
  const left = phase === 'live' ? Math.max(0, endAt - Date.now()) : 0;
  const frac = left / (dur * 1000);
  fg.style.strokeDashoffset = String(339.3 * (1 - frac));
  if (tl) tl.textContent = phase === 'live' ? `${Math.ceil(left / 1000)} s` : '';
  if (phase === 'live') {
    const s = Math.ceil(left / 1000);
    if (s <= 5 && s > 0 && s !== tickTimer.last) { tickTimer.last = s; tone(880, 0, 0.08, { gain: 0.08, type: 'triangle' }); }
    if (left <= 0) { clearInterval(timer); phase = 'over'; sfx('wrong'); vibrate([200, 80, 200]); drawCard(); }
  }
}
function next() { clearInterval(timer); idx++; phase = 'hidden'; render(); }
onLang(() => render());
snow({ density: 0.6 });
render();
