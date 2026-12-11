// Świąteczne kalambury – jeden telefon, osoba pokazująca widzi hasło. Bez zegara.
import { getLang, onLang, langSwitch, snow, sfx, audio, $, h, vibrate, shuffle } from './common.js?v=2612111126';
import { icon } from './icons.js?v=2612111126';

const L = (pl, en) => (getLang() === 'pl' ? pl : en);
const PROMPTS = [
  // rzeczy i postacie
  ['Choinka', 'Christmas tree'], ['Bałwan', 'Snowman'], ['Święty Mikołaj', 'Santa Claus'], ['Renifer', 'Reindeer'],
  ['Elf', 'Elf'], ['Aniołek', 'Angel'], ['Prezent', 'Present'], ['Bombka', 'Bauble'], ['Gwiazda', 'Star'],
  ['Sanie', 'Sleigh'], ['Dzwonek', 'Bell'], ['Świeczka', 'Candle'], ['Skarpeta na prezenty', 'Christmas stocking'],
  ['Komin', 'Chimney'], ['Śnieżka', 'Snowball'], ['Płatek śniegu', 'Snowflake'], ['Pingwin', 'Penguin'],
  ['Niedźwiedź polarny', 'Polar bear'], ['Sopel lodu', 'Icicle'], ['Czapka Mikołaja', 'Santa hat'], ['Szalik', 'Scarf'],
  ['Rękawiczki', 'Gloves'], ['Narty', 'Skis'], ['Łyżwy', 'Ice skates'], ['Sanki', 'Sled'], ['Piernik', 'Gingerbread'],
  ['Karp', 'Carp'], ['Pierogi', 'Dumplings'], ['Gorąca czekolada', 'Hot chocolate'], ['Laska cukrowa', 'Candy cane'],
  ['Lampki choinkowe', 'Fairy lights'], ['Kominek', 'Fireplace'], ['Jemioła', 'Mistletoe'], ['Dziadek do orzechów', 'Nutcracker'],
  ['Wieniec', 'Wreath'], ['Kartka świąteczna', 'Christmas card'], ['Igloo', 'Igloo'], ['Szklana kula ze śniegiem', 'Snow globe'],
  ['Fajerwerki', 'Fireworks'], ['Szampan', 'Champagne'], ['Grinch', 'Grinch'], ['Rudolf', 'Rudolph'],
  ['Pluszowy miś', 'Teddy bear'], ['Ciuchcia', 'Toy train'], ['Lalka', 'Doll'], ['Świąteczny sweter', 'Christmas sweater'],
  ['Kopernik', 'Copernicus'], ['Zamieć śnieżna', 'Blizzard'],
  // czynności i scenki
  ['Ubieranie choinki', 'Decorating the tree'], ['Lepienie bałwana', 'Building a snowman'], ['Bitwa na śnieżki', 'Snowball fight'],
  ['Jazda na łyżwach', 'Ice skating'], ['Zjazd na sankach', 'Sledding'], ['Jazda na nartach', 'Skiing'],
  ['Pakowanie prezentu', 'Wrapping a present'], ['Otwieranie prezentu', 'Opening a present'], ['Potrząsanie prezentem', 'Shaking a present'],
  ['Prezent, który się nie podoba', 'A present you don\'t like'], ['Śpiewanie kolęd', 'Singing carols'], ['Pieczenie pierników', 'Baking gingerbread'],
  ['Lepienie pierogów', 'Making dumplings'], ['Pisanie listu do Mikołaja', 'Writing a letter to Santa'], ['Wieszanie lampek', 'Hanging the lights'],
  ['Zaplątane lampki', 'Tangled lights'], ['Aniołek na śniegu', 'Snow angel'], ['Poślizg na lodzie', 'Slipping on ice'],
  ['Odśnieżanie', 'Shoveling snow'], ['Łapanie śniegu językiem', 'Catching snow on your tongue'], ['Ogrzewanie rąk', 'Warming your hands'],
  ['Zimno mi!', 'I\'m freezing!'], ['Przeziębienie', 'Having a cold'], ['Ubieranie się na mróz', 'Bundling up for the cold'],
  ['Przejedzenie', 'Eating too much'], ['Drzemka po obiedzie', 'Nap after dinner'], ['Taniec wokół choinki', 'Dancing around the tree'],
  ['Zapalanie świeczki', 'Lighting a candle'], ['Sprzątanie przed świętami', 'Cleaning before Christmas'], ['Świąteczne zakupy', 'Christmas shopping'],
  ['Szukanie pierwszej gwiazdki', 'Looking for the first star'], ['Mikołaj wchodzi przez komin', 'Santa coming down the chimney'],
  ['Latający renifer', 'Flying reindeer'], ['Mikołaj na saniach', 'Santa on his sleigh'], ['Wieszanie skarpety', 'Hanging a stocking'],
  ['Zdjęcie przy choince', 'Photo by the tree'], ['Oglądanie świątecznego filmu', 'Watching a Christmas movie'], ['Kevin sam w domu', 'Home Alone'],
  ['Pocałunek pod jemiołą', 'Kiss under the mistletoe'], ['Toast noworoczny', 'New Year\'s toast'], ['Odliczanie do północy', 'Countdown to midnight'],
  ['Hokej', 'Ice hockey'], ['Morsowanie', 'Ice swimming'], ['Kot zrzuca bombki', 'Cat knocking off baubles'],
  ['Pies w świątecznym sweterku', 'Dog in a Christmas sweater'], ['Choinka się przewraca', 'The tree falls over'], ['Topniejący bałwan', 'Melting snowman'],
  ['Padający śnieg', 'Falling snow'], ['Gra w planszówkę', 'Playing a board game'], ['Granie na konsoli', 'Playing video games'],
  ['Mleko i ciastka dla Mikołaja', 'Milk and cookies for Santa'], ['Elf w warsztacie', 'Elf in the workshop'], ['Przytulanie się pod kocem', 'Cuddling under a blanket'],
];

let deck = shuffle(PROMPTS.map((_, i) => i));
let idx = 0, score = 0, phase = 'hidden'; // hidden | live

const app = $('#app');
function render() {
  app.innerHTML = '';
  const el = h(`<div class="col grow kal">
    <div class="row" style="justify-content:space-between"><a class="chip" href="./">${icon('back', 14)} ${L('Gry', 'Games')}</a><span class="ls"></span></div>
    <div class="row" style="justify-content:space-between; margin-top:4px">
      <h1 class="kal-title">${L('Kalambury', 'Charades')}</h1>
      <span class="chip">${icon('check', 14)} <b id="score">${score}</b></span>
    </div>
    <div class="kal-card grow" id="card"></div>
    <div class="row kal-actions" id="acts"></div>
  </div>`);
  el.querySelector('.ls').append(langSwitch());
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
    card.onclick = () => { audio(); sfx('unlock'); phase = 'live'; drawCard(); };
    acts.innerHTML = '';
    return;
  }
  card.onclick = null;
  card.className = 'kal-card grow';
  card.innerHTML = `<div class="center col"><div class="kal-word pop">${word}</div></div>`;
  acts.innerHTML = `<button class="btn ghost" id="skip">${L('Pomiń', 'Skip')}</button><button class="btn" id="got">${icon('check', 20)} ${L('Zgadli!', 'Guessed!')}</button>`;
  $('#got').onclick = () => { score++; sfx('ok'); vibrate([20, 40, 20]); next(); };
  $('#skip').onclick = () => { sfx('tap'); next(); };
}
function next() { idx++; if (idx % deck.length === 0) deck = shuffle(deck); phase = 'hidden'; render(); }
onLang(() => render());
snow({ density: 0.6 });
render();
