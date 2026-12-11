// Fabuła, pokoje i zagadki escape roomu „Dwóch Mikołajów”.
// Odpowiedzi tekstowe są zapisane jako skróty SHA-256 (testy/hash.mjs), żeby nie dało się ich podejrzeć.
// sol = odpowiedź pokazywana po pominięciu (base64, tylko żeby nie rzucała się w oczy).

export const PENALTY = { hint: 60_000, skip: 180_000 };

export const STORY = {
  title: { pl: 'Dwóch Mikołajów', en: 'Two Nicholases' },
  kicker: { pl: 'Escape room · Kopernik kontra Święty Mikołaj', en: 'Escape room · Copernicus vs Santa Claus' },
  intro: {
    pl: 'Wigilia, Toruń. Sanie Świętego Mikołaja lądują awaryjnie na Starówce — ich nawigacja wciąż liczy trasę tak, jakby Ziemia stała w miejscu. Pomóc może tylko drugi Mikołaj: Kopernik. Ale astronom nie wierzy w latające renifery i stawia warunek — trzy próby, zanim wybije północ.',
    en: 'Christmas Eve in Toruń. Santa\'s sleigh crash-lands in the Old Town — its navigation still thinks the Earth stands still. Only the other Nicholas can help: Copernicus. But the astronomer doesn\'t believe in flying reindeer, so he sets three trials. Beat them before midnight.',
  },
  rules: [
    { icon: 'people', pl: 'Telefon ma tylko lider. Czyta i opisuje, reszta szuka i liczy.', en: 'Only the leader holds the phone: they read and describe, the team searches and solves.' },
    { icon: 'door', pl: 'Trzy pokoje, w każdym 4 zagadki w dowolnej kolejności. Każda daje cyfrę do drzwi.', en: 'Three rooms with 4 puzzles each, in any order. Each one gives a digit for the door.' },
    { icon: 'bulbHint', pl: 'Podpowiedź: +1 min. Pominięcie zagadki: +3 min.', en: 'Hint: +1 min. Skipping a puzzle: +3 min.' },
  ],
  finale: {
    pl: 'Renifery najedzone, mapa nieba poprawiona, światła płoną. Sanie wzbijają się nad toruńską Starówką, a Kopernik patrzy z wieży i kiwa głową: „Ziemia się kręci, sanie latają. Wszystko się zgadza”.',
    en: 'Reindeer fed, star map fixed, lights blazing. The sleigh soars over Toruń\'s Old Town while Copernicus watches from his tower and nods: "The Earth turns and the sleigh flies. It all adds up."',
  },
};

export const ROOMS = [
  {
    id: 'piernikarnia',
    hue: '#e7a86b',
    name: { pl: 'Piernikarnia', en: 'The Gingerbread Bakery' },
    intro: {
      pl: 'Renifery Mikołaja nie polecą bez toruńskich pierników, a piernikarnię zamknięto na cztery spusty. Kopernik zostawił w środku cztery zagadki — każda kryje jedną cyfrę kodu do drzwi.',
      en: 'Santa\'s reindeer won\'t fly without Toruń gingerbread, and the bakery is locked tight. Copernicus left four puzzles inside, and each hides one digit of the door code.',
    },
    door: ['frogs', 'scales', 'frost', 'days'],
  },
  {
    id: 'obserwatorium',
    hue: '#9db0f0',
    name: { pl: 'Obserwatorium', en: 'The Observatory' },
    intro: {
      pl: 'Pierniki zdobyte. Teraz trzeba przestroić nawigację sań — wciąż ma Ziemię w środku świata. Kopernik pokaże, jak to naprawić, jeśli udowodnicie, że rozumiecie niebo.',
      en: 'Gingerbread secured. Now the sleigh\'s navigation needs fixing, since it still puts the Earth at the centre of everything. Copernicus will show you how, once you prove you understand the sky.',
    },
    door: ['cipher', 'planets', 'age', 'morse'],
  },
  {
    id: 'stajnia',
    hue: '#86c9a1',
    name: { pl: 'Stajnia reniferów', en: 'The Reindeer Stable' },
    intro: {
      pl: 'Ostatnia próba. Trzeba zaprząc renifery, nastroić pozytywkę i odpalić światła sań. Do północy zostało niewiele czasu.',
      en: 'The final trial: harness the reindeer, tune the music box and light up the sleigh. Midnight is close.',
    },
    door: ['lights', 'melody', 'kevin', 'harness'],
  },
];

export const PUZZLES = [
  // ---------- Pokój 1: Piernikarnia ----------
  {
    id: 'frost', room: 0, icon: 'frost', digit: 4, type: 'frost',
    title: { pl: 'Zamarznięta szyba', en: 'Frozen window' },
    text: { pl: 'Na szybie piernikarni ktoś coś napisał, ale wszystko zamarzło. Zetrzyjcie szron palcem.', en: 'Someone wrote on the bakery window, but it froze over. Rub the frost off with your finger.' },
    secret: { pl: 'W KTÓRYM ROKU TORUŃ OTRZYMAŁ PRAWA MIEJSKIE?', en: 'IN WHAT YEAR DID TORUŃ RECEIVE ITS TOWN CHARTER?' },
    input: 'number',
    hint: { pl: 'Napis jest od środka szyby, więc w lustrzanym odbiciu. Szukajcie: „Toruń przywilej chełmiński”.', en: 'The writing is on the inside of the glass, so it\'s mirrored. Search for: "Toruń Chełmno charter".' },
    ans: ['b41d82d7d6992abe36f65b11'], sol: 'MTIzMw==',
  },
  {
    id: 'days', room: 0, icon: 'gift', digit: 7, type: 'text',
    title: { pl: 'Dwanaście dni', en: 'Twelve days' },
    text: {
      pl: 'W angielskiej kolędzie „The Twelve Days of Christmas” ukochany przez 12 dni daje prezenty. Pierwszego dnia 1 (kuropatwę na gruszy). Drugiego 2 turkawki i znów kuropatwę. Trzeciego 3 kury, 2 turkawki i kuropatwę… Każdego dnia wszystkie wcześniejsze prezenty przychodzą od nowa.\n\nIle prezentów dostanie łącznie przez 12 dni?',
      en: 'In the carol "The Twelve Days of Christmas", a true love gives gifts for 12 days. Day one: 1 (a partridge in a pear tree). Day two: 2 turtle doves and another partridge. Day three: 3 hens, 2 doves and a partridge… Every day all the earlier gifts arrive again.\n\nHow many gifts in total after 12 days?',
    },
    input: 'number',
    hint: { pl: 'Dzień n to 1 + 2 + … + n prezentów (dzień 3 = 6). Zsumujcie wszystkie 12 dni.', en: 'Day n brings 1 + 2 + … + n gifts (day 3 = 6). Add up all 12 days.' },
    ans: ['c4aa90e15999c5760d71c0bc'], sol: 'MzY0',
  },
  {
    id: 'frogs', room: 0, icon: 'frog', digit: 1, type: 'text',
    title: { pl: 'Legenda flisaka', en: 'The raftsman\'s legend' },
    text: {
      pl: 'Przy toruńskim ratuszu stoi fontanna z flisakiem grającym na skrzypcach. Według legendy jego muzyka wyprowadziła z miasta plagę, która nękała mieszczan.\n\nJakie zwierzęta wyprowadził flisak?',
      en: 'Next to Toruń\'s town hall stands a fountain with a raftsman playing the violin. Legend says his music led a plague out of the town.\n\nWhat animals did the raftsman lead away?',
    },
    input: 'text',
    hint: { pl: 'Popatrzcie na zdjęcia fontanny: kto siedzi u stóp flisaka?', en: 'Look at photos of the fountain: who is sitting at the raftsman\'s feet?' },
    ans: ['c617dc2671db8f8256be006c', '2a851df0dd23069f55c1c4bc', 'a6dd5ecf03db9fe7bcbbbe70', '0f756ea731a058d7563d7087', 'c79da04b02343ec91fee362f', '077a0bc30164bd49a1996d65', 'da9428752e6ec76485df9e3b', '49adcb94ef2c42b146201128', 'b53f8812ed782e38228568c5', '8616bf81c1f2731e5de7d0cc', '5c994ab18b31ffcf0296f6dd'],
    sol: 'xbxhYnkgLyBmcm9ncw==',
  },
  {
    id: 'scales', room: 0, icon: 'scales', digit: 9, type: 'scales',
    title: { pl: 'Piernikowa waga', en: 'Gingerbread scales' },
    text: { pl: 'Wagi są w równowadze. Ile piernikowych serc waży choinka?', en: 'The scales are balanced. How many gingerbread hearts does the tree weigh?' },
    input: 'number',
    hint: { pl: 'Gwiazdka = 2 serca. Dzwonek + serce = 2 gwiazdki = 4 serca.', en: 'A star = 2 hearts. Bell + heart = 2 stars = 4 hearts.' },
    ans: ['bf6813255836309d0c9e0abb', '8d90efbf7fac3d1a83cb0ef0', 'ab597e1d09a371f186acbfa0'], sol: 'NQ==',
  },

  // ---------- Pokój 2: Obserwatorium ----------
  {
    id: 'planets', room: 1, icon: 'orbit', digit: 6, type: 'planets',
    title: { pl: 'Porządek nieba', en: 'Order of the heavens' },
    text: { pl: 'Kopernik postawił Słońce w środku, a wokół niego sześć planet znanych w jego czasach. Dotykajcie ich po kolei, od najbliższej Słońcu. Pomyłka = od nowa.', en: 'Copernicus put the Sun in the middle with the six planets known in his time around it. Tap them in order, starting nearest the Sun. One mistake = start over.' },
    hint: { pl: 'Kolejność: Merkury, Wenus, Ziemia, Mars, Jowisz, Saturn. Wygoogle\'ujcie, jak wyglądają.', en: 'Order: Mercury, Venus, Earth, Mars, Jupiter, Saturn. Google what they look like.' },
    sol: '',
  },
  {
    id: 'morse', room: 1, icon: 'morse', digit: 2, type: 'morse', word: 'ORION',
    title: { pl: 'Sygnał z gwiazd', en: 'Signal from the stars' },
    text: { pl: 'Teleskop odbiera sygnał. Lider słucha i mówi na głos: „krótki” albo „długi”. Drużyna odszyfrowuje słowo alfabetem Morse\'a.', en: 'The telescope is picking up a signal. The leader listens and calls out "short" or "long". The team decodes the word using Morse code.' },
    input: 'text',
    hint: { pl: 'To gwiazdozbiór, 5 liter. Pierwsza litera to trzy długie: O.', en: 'It\'s a constellation, 5 letters. The first letter is three longs: O.' },
    ans: ['e350e9a0c75aade950f5e36a'], sol: 'T1JJT04=',
  },
  {
    id: 'age', room: 1, icon: 'hourglass', digit: 8, type: 'text',
    title: { pl: 'Klepsydra Kopernika', en: 'Copernicus\'s hourglass' },
    text: {
      pl: 'Mikołaj Kopernik urodził się w Toruniu. Według tradycji tuż przed śmiercią wziął do rąk pierwszy wydrukowany egzemplarz swojego dzieła „O obrotach sfer niebieskich”.\n\nIle lat miał Kopernik w roku wydania tej książki?',
      en: 'Nicolaus Copernicus was born in Toruń. Tradition says that just before he died, he held the first printed copy of his book "On the Revolutions of the Heavenly Spheres".\n\nHow old was Copernicus in the year the book came out?',
    },
    input: 'number',
    hint: { pl: 'Urodził się w lutym. Odejmijcie rok urodzenia od roku wydania.', en: 'He was born in February. Subtract his birth year from the publication year.' },
    ans: ['f54e8e224cbc659dca59cd1f', '56e5e18f1d9b2b680324210c', '475f338f5f77fd6ed2bd4152', '92ebcffe246464a1074affbc'], sol: 'NzA=',
  },
  {
    id: 'cipher', room: 1, icon: 'wheel', digit: 3, type: 'cipher', code: 'ZUXAT',
    title: { pl: 'Astrolabium', en: 'The astrolabe' },
    text: { pl: 'Na astrolabium wyryto szyfr. Każdą literę przesunięto w alfabecie o tyle miejsc, ile planet znał Kopernik. Obracajcie tarczę i odczytajcie słowo.', en: 'A cipher is engraved on the astrolabe. Each letter was shifted along the alphabet by the number of planets Copernicus knew. Turn the dial and read the word.' },
    input: 'text',
    hint: { pl: 'Kopernik znał 6 planet (razem z Ziemią). Cofnijcie każdą literę o 6: Z → T.', en: 'Copernicus knew 6 planets (Earth included). Move each letter back by 6: Z → T.' },
    ans: ['287d1a9f35f6635267e9821c'], sol: 'VE9SVcWD',
  },

  // ---------- Pokój 3: Stajnia ----------
  {
    id: 'melody', room: 2, icon: 'note', digit: 5, type: 'melody',
    title: { pl: 'Pozytywka', en: 'The music box' },
    text: { pl: 'W stajni stoi stara pozytywka. Lider słucha i nuci melodię drużynie.\n\nRozpoznajcie kolędę. W jakim kraju powstała?', en: 'An old music box stands in the stable. The leader listens and hums the tune to the team.\n\nName the carol. In which country was it written?' },
    input: 'text',
    hint: { pl: 'To „Cicha noc” („Silent Night”). Pierwszy raz zaśpiewano ją w 1818 roku w Oberndorfie.', en: 'It\'s "Silent Night". It was first sung in 1818 in Oberndorf.' },
    ans: ['2a77ff47ee1cd51c8c41e663', '7cff5c6cef1a0e0e695994a5', 'e22e453c030987c4e0b3e8eb', 'bc4cfd5a89999f19e9f1b43e'], sol: 'QXVzdHJpYQ==',
  },
  {
    id: 'harness', room: 2, icon: 'reindeer', digit: 0, type: 'harness',
    title: { pl: 'Zaprzęg', en: 'The harness' },
    text: { pl: 'Cztery renifery w kolorowych szalikach. Ustawcie je od pierwszego (na przedzie) do ostatniego (przy saniach).', en: 'Four reindeer in coloured scarves. Line them up from the first (at the front) to the last (next to the sleigh).' },
    clues: [
      { pl: 'Złoty nie biegnie ani na przedzie, ani na końcu.', en: 'Gold runs neither at the front nor at the back.' },
      { pl: 'Zielony biegnie tuż za czerwonym.', en: 'Green runs right behind red.' },
      { pl: 'Niebieski biegnie gdzieś przed złotym.', en: 'Blue runs somewhere in front of gold.' },
    ],
    order: ['blue', 'gold', 'red', 'green'],
    hint: { pl: 'Złoty może być tylko 2. albo 3. Sprawdźcie, gdzie zmieści się para czerwony–zielony.', en: 'Gold can only be 2nd or 3rd. Check where the red–green pair can fit.' },
    sol: '',
  },
  {
    id: 'kevin', room: 2, icon: 'house', digit: 7, type: 'text',
    title: { pl: 'Sam w domu', en: 'Home alone' },
    text: {
      pl: 'W Polsce święta bez tego filmu się nie liczą — leci w telewizji co roku od lat 90. Rodzina zapomina o ośmioletnim chłopcu i leci na święta za granicę.\n\nDo jakiego miasta?',
      en: 'In Poland, Christmas doesn\'t count without this film, which has been on TV every year since the 90s. A family forgets their 8-year-old son and flies abroad for Christmas.\n\nTo which city?',
    },
    input: 'text',
    hint: { pl: '„Kevin sam w domu” („Home Alone”, 1990).', en: '"Home Alone" (1990).' },
    ans: ['971e8205d510fc3e9872363b', '0d48389df8d8855b8eb101ef', '7c678e88d2996135de32265e', '73e452df6103de232b2c6a71'], sol: 'UGFyecW8IC8gUGFyaXM=',
  },
  {
    id: 'lights', room: 2, icon: 'bulb', digit: 2, type: 'lights',
    title: { pl: 'Światła sań', en: 'Sleigh lights' },
    text: { pl: 'Zapalcie wszystkie 9 lampek. Dotknięcie przełącza lampkę i jej sąsiadów: z góry, z dołu, z lewej i z prawej.', en: 'Switch on all 9 lights. Tapping one toggles it and its neighbours above, below, left and right.' },
    start: [0, 0, 0, 0, 1, 0, 0, 0, 1],
    hint: { pl: 'Wystarczą 3 dotknięcia: lewy górny róg, środek prawej kolumny i środek dolnego rzędu.', en: 'Three taps are enough: the top-left corner, the middle of the right column and the middle of the bottom row.' },
    sol: '',
  },
];

export const byId = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
export const roomPuzzles = (r) => PUZZLES.filter((p) => p.room === r);
export const doorCode = (r) => ROOMS[r].door.map((id) => byId[id].digit).join('');
