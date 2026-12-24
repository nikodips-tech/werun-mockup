// Dati finti del mockup: persone, attività e messaggi inventati. I totali e i badge si calcolano
// da qui, così i numeri delle schermate tornano tra loro.

const ME = { id: 'sam', name: 'Sam', full: 'Sam Carter', email: 'sam@example.com', bg: '#BFD0FF', skin: '#E8B48C', hair: '#5B3A22', style: 'short', shirt: '#2340E8' };

const PEOPLE = {
  mia: { id: 'mia', name: 'Mia', full: 'Mia Torres', bg: '#FFD3A8', skin: '#D99A6C', hair: '#2A1A12', style: 'long', shirt: '#0F766E' },
  jack: { id: 'jack', name: 'Jack', full: 'Jack Nolan', bg: '#BFE6D6', skin: '#F2C6A5', hair: '#C2602B', style: 'cap', shirt: '#334155' },
  ben: { id: 'ben', name: 'Ben', full: 'Ben Okafor', bg: '#FFE08A', skin: '#7A4B2E', hair: '#17100C', style: 'short', shirt: '#B91C4B' },
  ruby: { id: 'ruby', name: 'Ruby', full: 'Ruby Walsh', bg: '#D8CCFF', skin: '#F4CDB0', hair: '#E0B25A', style: 'bun', shirt: '#7C2D92' },
  leo: { id: 'leo', name: 'Leo', full: 'Leo Marino', bg: '#C9E7FA', skin: '#E3AE86', hair: '#3A261A', style: 'curly', shirt: '#EA580C' },
  priya: { id: 'priya', name: 'Priya', full: 'Priya Raman', bg: '#FFC9D4', skin: '#A86B43', hair: '#1D1210', style: 'long', shirt: '#CA8A04' },
  zoe: { id: 'zoe', name: 'Zoe', full: 'Zoe Lindqvist', bg: '#F6D6F0', skin: '#F3C9A8', hair: '#8A4B2A', style: 'curly', shirt: '#0E7490' },
  aiko: { id: 'aiko', name: 'Aiko', full: 'Aiko Mori', bg: '#CDEBD0', skin: '#F0C9A4', hair: '#1B1518', style: 'bun', shirt: '#1D4ED8' },
};

// Chi è fuori adesso. Le coordinate sono quelle della mappa disegnata (780×1200).
// Senza `who` è uno sconosciuto: l'app non sa altro che sport e distanza.
const RUNNERS = [
  { id: 'r1', who: 'mia', sport: 'RUNNING', x: 330, y: 395, km: 0.6 },
  { id: 'r2', who: 'jack', sport: 'CYCLING', x: 515, y: 385, km: 0.8 },
  { id: 'r3', sport: 'RUNNING', x: 488, y: 600, km: 0.6 },
  { id: 'r4', sport: 'RUNNING', x: 262, y: 560, km: 0.7 },
  { id: 'r5', sport: 'CYCLING', x: 250, y: 470, km: 0.7 },
  { id: 'r6', sport: 'TRAIL', x: 150, y: 330, km: 1.4 },
];
const ME_AT = { x: 400, y: 505 };

// "Tante persone": altri 54 sparsi sulla mappa, più fitti sul lungomare e al parco. Il generatore
// parte sempre dallo stesso numero, così la folla è identica a ogni apertura.
const CROWD = (() => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const areas = [[548, 480, 45, 420], [210, 350, 120, 110], [320, 560, 270, 500]]; // centro x, y e ampiezza
  return Array.from({ length: 54 }, (_, i) => {
    const [cx, cy, w, h] = areas[i % 3];
    const x = Math.round(cx + (random() * 2 - 1) * w);
    const y = Math.round(cy + (random() * 2 - 1) * h);
    const luck = random();
    return { id: `c${i}`, who: { 5: 'ben', 14: 'ruby' }[i], sport: luck < 0.65 ? 'RUNNING' : luck < 0.9 ? 'CYCLING' : 'TRAIL', x, y,
      km: Math.max(0.2, Math.round((Math.hypot(x - ME_AT.x, y - ME_AT.y) / 217) * 10) / 10) };
  });
})();
const runnerById = (id) => [...RUNNERS, ...CROWD].find((r) => r.id === id);

// Attività dalla più recente. `ago`: giorni fa. `path`: percorso in un riquadro 100×100. `who` e `min`: chi
// ha corso con me più a lungo, `also` gli altri. `met` conta anche chi ho solo incrociato.
const ACTIVITIES = [
  { id: 'a1', sport: 'RUNNING', ago: 0, at: '06:40', km: 5.24, sec: 1702, who: 'aiko', min: 24, also: [['ben', 11], ['zoe', 7]], met: 4, cheers: 2, path: 'M60 90 C69 64 55 41 62 14 C64 9 54 11 48 15 S40 23 36 26' },
  { id: 'a2', sport: 'CYCLING', ago: 2, at: '17:15', km: 24.6, sec: 3780, who: 'jack', min: 19, also: [['ben', 8]], met: 2, cheers: 1, path: 'M10 60 C20 20 50 12 66 24 S92 50 80 68 S40 92 24 80 S8 72 10 60' },
  { id: 'a3', sport: 'RUNNING', ago: 4, at: '05:48', km: 6.1, sec: 2044, who: 'mia', min: 17, also: [['leo', 7]], met: 2, cheers: 3, path: 'M20 88 C16 66 30 60 28 44 S40 14 58 18 S72 40 86 36' },
  { id: 'a4', sport: 'RUNNING', ago: 5, at: '18:05', km: 4.8, sec: 1608, who: 'priya', min: 18, also: [['mia', 12], ['leo', 8]], met: 4, cheers: 0, path: 'M12 40 C30 30 42 52 56 44 S70 20 86 28 S78 66 60 70 S28 72 20 86' },
  { id: 'a5', sport: 'RUNNING', ago: 8, at: '06:10', km: 7.4, sec: 2516, who: 'mia', min: 14, met: 1, cheers: 1, path: 'M50 90 C30 84 14 64 24 44 S52 12 70 20 S90 52 78 70 S62 90 50 90' },
  { id: 'a6', sport: 'CYCLING', ago: 11, at: '16:30', km: 27.3, sec: 4310, who: 'ben', min: 12, met: 1, cheers: 0, path: 'M8 82 C24 78 22 52 38 50 S56 62 64 44 S74 14 92 12' },
  { id: 'a7', sport: 'RUNNING', ago: 13, at: '18:20', km: 3.9, sec: 1330, who: 'ruby', min: 9, met: 2, cheers: 1, path: 'M18 20 C40 14 44 36 60 36 S88 44 82 62 S52 74 40 88' },
  { id: 'a8', sport: 'RUNNING', ago: 16, at: '06:30', km: 4.2, sec: 1441, who: 'leo', min: 11, met: 1, cheers: 0, path: 'M84 84 C66 88 60 70 46 68 S16 62 18 44 S38 22 54 26 S76 20 84 12' },
  { id: 'a9', sport: 'RUNNING', ago: 18, at: '18:40', km: 3.1, sec: 1112, who: 'mia', min: 6, met: 1, cheers: 0, path: 'M22 70 C26 40 48 30 60 40 S78 70 88 58' },
  { id: 'a10', sport: 'RUNNING', ago: 21, at: '18:10', km: 2.4, sec: 902, who: null, min: 0, met: 0, cheers: 0, path: 'M24 76 C34 60 30 40 48 36 S72 44 78 26' },
];

// Un'uscita di gruppo, per vedere il riepilogo con tante persone
const GROUP = [['aiko', 24], ['ben', 22], ['zoe', 21], ['mia', 19], ['leo', 16], ['ruby', 12], ['jack', 9], ['priya', 6]];

const FRIENDS = ['mia', 'jack', 'ben', 'ruby', 'leo'];

// Le attività che ogni amico mostra. `fives`: quanti gli hanno battuto il cinque, `mine` se ci sono anch'io.
const FRIEND_ACTIVITIES = {
  mia: [
    { id: 'm1', sport: 'RUNNING', ago: 1, km: 6.2, sec: 1980, fives: 1, path: ACTIVITIES[7].path },
    { id: 'm2', sport: 'RUNNING', ago: 4, km: 7.05, sec: 2310, fives: 3, mine: true, path: ACTIVITIES[2].path },
    { id: 'm3', sport: 'RUNNING', ago: 8, km: 8.1, sec: 2705, fives: 2, path: ACTIVITIES[4].path },
    { id: 'm4', sport: 'TRAIL', ago: 11, km: 9.4, sec: 4120, fives: 4, mine: true, path: ACTIVITIES[3].path },
    { id: 'm5', sport: 'RUNNING', ago: 18, km: 4.4, sec: 1490, fives: 0, path: ACTIVITIES[8].path },
  ],
  jack: [
    { id: 'j1', sport: 'CYCLING', ago: 2, km: 31.2, sec: 4710, fives: 2, path: ACTIVITIES[1].path },
    { id: 'j2', sport: 'CYCLING', ago: 6, km: 18.5, sec: 2930, fives: 0, path: ACTIVITIES[5].path },
  ],
  ben: [{ id: 'b1', sport: 'CYCLING', ago: 11, km: 40.6, sec: 6240, fives: 1, path: ACTIVITIES[5].path }],
  ruby: [{ id: 'u1', sport: 'RUNNING', ago: 13, km: 5, sec: 1755, fives: 1, path: ACTIVITIES[6].path }],
  leo: [],
  priya: [{ id: 'p1', sport: 'RUNNING', ago: 5, km: 6.3, sec: 2085, fives: 0, path: ACTIVITIES[3].path }],
  aiko: [],
  zoe: [],
};

// Messaggi: `me` se è mio, testo [inglese, italiano], `ago` in giorni.
const CHATS = {
  mia: { unread: 2, msgs: [
    { text: ['Seventeen minutes and you never stopped talking', 'Diciassette minuti e non hai mai smesso di parlare'], at: '07:02', ago: 4 },
    { me: 1, text: ['That was the only way to keep up with you', "Era l'unico modo per starti dietro"], at: '07:05', ago: 4 },
    { me: 1, text: ['Same loop on Thursday?', 'Stesso giro giovedì?'], at: '19:31', ago: 1 },
    { text: ["Can't Thursday, but I'm heading out now", 'Giovedì non posso, ma sto uscendo adesso'], at: '06:12', ago: 0 },
    { text: ["Look for me on the map, I'm by the lake", 'Cercami sulla mappa, sono al lago'], at: '06:13', ago: 0 },
  ] },
  jack: { unread: 0, msgs: [
    { text: ['That last climb was brutal', "L'ultima salita era tremenda"], at: '18:40', ago: 2 },
    { me: 1, text: ['My legs are still complaining', 'Le mie gambe si lamentano ancora'], at: '19:02', ago: 2 },
  ] },
  ben: { unread: 0, msgs: [
    { me: 1, text: ['Which tyres are you on?', 'Che gomme monti?'], at: '20:10', ago: 10 },
    { text: ['28s. I send you the link', 'Da 28. Ti mando il link'], at: '20:24', ago: 10 },
  ] },
  ruby: { unread: 0, msgs: [
    { text: ['Thanks for waiting at the lights!', 'Grazie per avermi aspettata al semaforo!'], at: '19:15', ago: 13 },
  ] },
  leo: { unread: 0, msgs: [] },
  priya: { unread: 0, msgs: [] },
  aiko: { unread: 0, msgs: [] },
  zoe: { unread: 0, msgs: [] },
};

// Avanzamento dei badge: quello che si può si calcola dalle attività, il resto è inventato.
const totalKm = ACTIVITIES.reduce((sum, a) => sum + a.km, 0);
const everyone = ACTIVITIES.flatMap((a) => [a.who, ...(a.also || []).map(([id]) => id)]).filter(Boolean);
const timesWith = everyone.reduce((m, id) => ({ ...m, [id]: (m[id] || 0) + 1 }), {});
const BADGE_PROGRESS = {
  'first-company': { earned: 18 },
  'side-by-side': { earned: 0 },
  'five-faces': { earned: 5 },
  regulars: { n: Math.max(...Object.values(timesWith)), of: 5 },
  'first-cheer': { earned: 16 },
  supporter: { n: 32, of: 50 },
  tailwind: { n: Math.max(...ACTIVITIES.map((a) => a.cheers)), of: 5 },
  'high-five': { n: 11, of: 20 },
  'out-the-door': { earned: 21 },
  'early-light': { earned: 4 },
  'all-terrain': { n: new Set(ACTIVITIES.map((a) => a.sport)).size, of: 3 },
  hundred: { n: Math.floor(totalKm), of: 100 },
};
