// Componenti base: ogni funzione diventa un componente React Native con le stesse classi.
// Solo flexbox, niente hover né pseudo-elementi: vedi README, "Note per NativeWind".

// --- Testi e formati --------------------------------------------------------

const lang = () => (state.lang === 'it' ? 1 : 0);
const pick = (pair) => pair[lang()];
const t = (key, vars = {}) =>
  pick(STRINGS[key]).replace(/\{(\w+)\}/g, (_, name) => vars[name]);
const locale = () => (state.lang === 'it' ? 'it-IT' : 'en-AU');
const esc = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const KM_PER_MI = 1.609344;
const isMi = () => state.units === 'mi';
const number = (value, digits) =>
  value.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
const distValue = (km, digits = 2) => number(isMi() ? km / KM_PER_MI : km, digits);
const dist = (km, digits = 1) => `${distValue(km, digits)} ${t(isMi() ? 'mi' : 'km')}`;
/** Oltre i 100 una cifra sola dopo la virgola, così il numero grande ci sta sempre. */
const liveDistance = (km) => distValue(km, km >= 100 ? 1 : 2);
const near = (km) => (!isMi() && km < 1 ? `${Math.round(km * 1000)} m` : dist(km));
const clock = (sec) => {
  const [h, m, s] = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, Math.floor(sec) % 60];
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};
/** L'ora in cui un'attività è finita: partenza più durata. */
const endTime = ({ at, sec }) => {
  const minutes = Number(at.slice(0, 2)) * 60 + Number(at.slice(3)) + Math.floor(sec / 60);
  return [Math.floor(minutes / 60) % 24, minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
};
const paceOf = (km, sec) => {
  const perUnit = Math.round(sec / (isMi() ? km / KM_PER_MI : km));
  return `${Math.floor(perUnit / 60)}:${String(perUnit % 60).padStart(2, '0')}`;
};
const speedOf = (km, sec) => distValue(km / (sec / 3600), 1);
const unitPace = () => `/${t(isMi() ? 'mi' : 'km')}`;
const unitSpeed = () => (isMi() ? 'mph' : 'km/h');

const dateAgo = (ago) => {
  const date = new Date();
  date.setDate(date.getDate() - ago);
  return date;
};
/** "Today", "Yesterday", "Saturday", poi "3 December". */
const dayLabel = (ago) => {
  if (ago === 0) return t('today');
  if (ago === 1) return t('yesterday');
  const options = ago < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' };
  const text = dateAgo(ago).toLocaleDateString(locale(), options);
  return text[0].toUpperCase() + text.slice(1);
};
/** Lo stesso giorno dentro una frase: "on Saturday", "sabato". */
const dayInline = (ago) => {
  const label = dayLabel(ago);
  if (state.lang === 'it') return ago < 7 ? label.toLowerCase() : `il ${label}`;
  return ago < 2 ? label.toLowerCase() : `on ${label}`;
};

// --- Tono: in prova, forte ovunque oppure più calmo dove ci si ferma a leggere ----------------------

const CALM_SCREENS = ['activities', 'archive', 'people', 'chat', 'friend', 'profile', 'badges', 'editProfile', 'notifications', 'security', 'flow', 'welcome'];
const isCalm = () => state.tone === 'calm' && CALM_SCREENS.includes(currentRoute().name);
const calmer = (bold, calm) => (isCalm() ? calm : bold);
/** Voci dello stesso argomento: nel tono calmo stanno insieme in una card. */
const group = (rows) => (isCalm() ? `<div class="rounded-card bg-surface px-4 py-1">${rows}</div>` : rows);

// --- Pezzi piccoli ----------------------------------------------------------

const icon = (name, cls = 'w-6 h-6', stroke = 2) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${cls}" aria-hidden="true">${ICONS[name]}</svg>`;

const SPORT_ICON = { RUNNING: 'run', CYCLING: 'bike', TRAIL: 'trekking' };
const MODE_ICON = { PUBLIC: 'world', FRIENDS_ONLY: 'users', STEALTH: 'eye-off', PRIVATE: 'lock' };

const act = (name, value) => `data-act="${name}"${value === undefined ? '' : ` data-v="${value}"`}`;

const BUTTON = {
  me: 'bg-me text-on-me active:opacity-80',
  ink: 'bg-ink text-bg active:opacity-80',
  people: 'bg-people text-on-people active:opacity-80',
  cheer: 'bg-cheer text-on-cheer active:opacity-80',
  soft: 'bg-surface-2 text-ink active:opacity-70',
  danger: 'bg-negative text-on-negative active:opacity-80',
  onPeople: 'bg-on-people text-white active:opacity-80',
  onColor: 'bg-white text-black active:opacity-80',
  plain: 'text-ink active:opacity-60',
};
const button = (label, { variant = 'me', size = 'md', iconName, on = '', cls = '', disabled } = {}) => {
  const sizes = { sm: 'h-11 px-4 text-[15px]', md: 'h-14 px-6 text-base', lg: 'h-16 px-6 text-xl', xl: 'h-[72px] px-6 text-xl' };
  return `<button type="button" ${on} ${disabled ? 'disabled' : ''} class="flex-row flex items-center justify-center gap-2 rounded-full font-semibold ${sizes[size]} ${disabled ? 'bg-surface-2 text-muted' : BUTTON[variant]} ${cls}">${iconName ? icon(iconName, size === 'sm' ? 'w-5 h-5' : 'w-6 h-6') : ''}<span>${label}</span></button>`;
};
const iconButton = (name, label, on, cls = 'bg-surface text-ink') =>
  `<button type="button" ${on} aria-label="${label}" class="w-11 h-11 rounded-full flex items-center justify-center active:opacity-70 ${cls}">${icon(name)}</button>`;

const chip = (label, active, on, sport) =>
  `<button type="button" ${on} aria-pressed="${active}" class="h-11 ${sport ? 'pl-1.5' : 'pl-4'} pr-4 rounded-full flex flex-row items-center gap-2 text-[15px] font-semibold shrink-0 ${active ? 'bg-ink text-bg' : 'bg-surface text-ink active:bg-surface-2'}">${sport ? sportMark(sport, 'w-8 h-8', 'w-5 h-5') : ''}<span>${label}</span></button>`;

/** Scelta tra poche opzioni affiancate. */
const segmented = (options, value, actName) =>
  `<div class="flex flex-row p-1 gap-1 rounded-2xl bg-surface-2">${options
    .map(([id, label]) => `<button type="button" ${act(actName, id)} aria-pressed="${id === value}" class="flex-1 h-10 rounded-xl text-[15px] font-semibold ${id === value ? `${calmer('bg-bg', 'bg-surface')} text-ink` : 'text-muted active:opacity-60'}">${label}</button>`)
    .join('')}</div>`;

const toggle = (on) =>
  `<span class="w-[52px] h-8 rounded-full p-1 flex flex-row shrink-0 ${on ? 'bg-me justify-end' : 'bg-faint justify-start'}"><span class="w-6 h-6 rounded-full bg-white"></span></span>`;

/** Riga di elenco: icona o figura, titolo, sottotitolo, coda. Senza `on` è ferma. */
const row = ({ lead, title, sub, tail = '', on, tone = 'text-ink', label }) => {
  const body = `${lead || ''}<span class="flex-1 min-w-0 flex flex-col"><span class="text-base font-medium ${tone}">${title}</span>${sub ? `<span class="text-sm text-muted">${sub}</span>` : ''}</span>${tail}`;
  const cls = 'w-full min-h-14 py-2 flex flex-row items-center gap-3 text-left';
  return on ? `<button type="button" ${on} ${label || ''} class="${cls} active:opacity-60">${body}</button>` : `<div class="${cls}">${body}</div>`;
};
const rowIcon = (name, cls = 'text-ink') => `<span class="w-8 flex items-center ${cls}">${icon(name)}</span>`;
const chevron = () => icon('chevron-right', 'w-5 h-5 text-faint');

const sectionTitle = (text, tail = '') =>
  `<div class="flex flex-row items-end justify-between gap-3"><h2 class="font-display font-semibold ${calmer('text-2xl', 'text-xl')} leading-tight">${text}</h2>${tail}</div>`;

const bubble = (n, cls = 'bg-people text-on-people') =>
  `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full flex items-center justify-center text-[13px] font-bold ${cls}">${n}</span>`;

// --- Marchio: due V, cioè due persone con le braccia alzate che si battono il cinque -----------

/** `me` e `other` sono i colori delle due persone. */
const logo = (cls, { me = 'var(--c-me-ink)', other = 'var(--c-people)' } = {}) => `<svg viewBox="0 0 64 48" class="shrink-0 ${cls}" role="img" aria-label="WeRun">
  <path d="M32 10 C34 26 38 40 45 40 C52 40 56 26 58 10" fill="none" stroke="${other}" stroke-width="8" stroke-linecap="round"/>
  <circle cx="45" cy="15" r="5" fill="${other}"/>
  <path d="M6 10 C8 26 12 40 19 40 C26 40 30 26 32 10" fill="none" stroke="${me}" stroke-width="8" stroke-linecap="round"/>
  <circle cx="19" cy="15" r="5" fill="${me}"/></svg>`;

// --- Persone ----------------------------------------------------------------

const HAIR = {
  short: ['', '<path d="M12.300 17C11 8.500 15 5.500 20 5.500S29 8.500 27.700 17C27 13.500 25.800 12 24 11.500C21 12.400 17 12.300 15.300 11.700C14 12.700 13 14.400 12.300 17Z"/>'],
  long: ['<path d="M11 29C9.500 22 10 6 20 6S30.500 22 29 29Z"/>', '<path d="M12.600 16.500C12 9.500 15.500 7 20 7S28 9.500 27.400 16.500C25.500 14.600 23.500 12.500 22 10.500C19.500 13.500 15.500 15 12.600 16.500Z"/>'],
  bun: ['<circle cx="20" cy="4.800" r="3.600"/>', '<path d="M12.400 16.500C11.600 9.500 15.200 6.600 20 6.600S28.400 9.500 27.600 16.500C26 12.800 23.500 11.200 20 11.200S14 12.800 12.400 16.500Z"/>'],
  curly: ['', '<circle cx="13.500" cy="12.500" r="3.500"/><circle cx="16.800" cy="8.800" r="3.800"/><circle cx="21.500" cy="7.900" r="3.900"/><circle cx="25.500" cy="10.200" r="3.500"/><circle cx="27" cy="13.800" r="2.600"/>'],
  cap: ['', '<path d="M12.300 13.500C12.300 8 15.600 5.500 20 5.500S27.700 8 27.700 13.500Z"/><path d="M12.300 12.500H31.500C31.500 14.200 30 14.800 28 14.800H12.300Z"/>'],
};
/** Segnaposto delle foto profilo: nell'app c'è la foto, o l'iniziale se manca. */
const face = (person, size = 'w-12 h-12', ring = '') => {
  const [backHair, frontHair] = HAIR[person.style];
  return `<span class="rounded-full overflow-hidden shrink-0 flex ${size} ${ring}" style="background:${person.bg}"><svg viewBox="0 0 40 40" class="w-full h-full" role="img" aria-label="${person.name}">
    <g fill="${person.hair}">${backHair}</g>
    <path d="M5 42C5 32 11 28.500 20 28.500S35 32 35 42Z" fill="${person.shirt}"/>
    <path d="M16.800 21H23.200V29C23.200 31.500 16.800 31.500 16.800 29Z" fill="${person.skin}"/>
    <ellipse cx="20" cy="17" rx="7.200" ry="8.200" fill="${person.skin}"/>
    <g fill="${person.hair}">${frontHair}</g></svg></span>`;
};

/** La mia: la foto, o l'iniziale finché non c'è. */
const meFace = (size, ring = '') =>
  state.photo
    ? face(ME, size, ring)
    : `<span class="rounded-full overflow-hidden shrink-0 flex bg-me-soft text-me-ink ${size} ${ring}"><svg viewBox="0 0 40 40" class="w-full h-full" role="img" aria-label="${ME.name}"><text x="20" y="28" text-anchor="middle" fill="currentColor" font-size="22" font-weight="700" class="font-display">${esc([...(ME.typed || ME.full)][0])}</text></svg></span>`;

const isRecognised = (runner) => state.account === 'active' && state.friends.includes(runner.who);

/** Un colore per sport: `fill` per il tondo con l'icona, `ring` per il bordo delle facce, `dot` per i puntini. */
const SPORT_COLOR = {
  RUNNING: { fill: 'bg-run text-on-run', ring: 'border-run', dot: 'bg-run' },
  CYCLING: { fill: 'bg-ride text-on-ride', ring: 'border-ride', dot: 'bg-ride' },
  TRAIL: { fill: 'bg-trail text-on-trail', ring: 'border-trail', dot: 'bg-trail' },
};
/** Il tondo dello sport, uguale ovunque. */
const sportMark = (sport, box = 'w-7 h-7', glyph = 'w-[18px] h-[18px]') =>
  `<span class="${box} rounded-full shrink-0 flex items-center justify-center ${SPORT_COLOR[sport].fill}">${icon(SPORT_ICON[sport], glyph, 2.2)}</span>`;

/**
 * Sulla mappa l'amico è solo la sua faccia, con il bordo del colore dello sport: il nome si legge
 * toccandolo. Lo sconosciuto è un'icona, o un puntino quando c'è folla: lo decide `drawMap`.
 */
const runnerMarker = (runner) => {
  const friend = isRecognised(runner) && PEOPLE[runner.who];
  const label = friend ? friend.name : t(`someone${runner.sport}`);
  const inner = friend
    ? face(friend, 'w-12 h-12', `border-[3px] ${SPORT_COLOR[runner.sport].ring}`)
    : `<span data-far class="w-9 h-9 flex items-center justify-center"><span class="w-4 h-4 rounded-full border-2 border-bg ${SPORT_COLOR[runner.sport].dot}"></span></span>
       <span data-near class="flex">${sportMark(runner.sport, 'w-9 h-9 border-[3px] border-bg')}</span>`;
  return `<button type="button" ${act('runner', runner.id)} aria-label="${label}, ${t(runner.sport)}, ${t('away', { d: near(runner.km) })}" class="absolute active:opacity-70" style="left:${runner.x}px;top:${runner.y}px;transform:translate(-50%,-50%) scale(calc(1 / var(--zoom, 1)))">${inner}</button>`;
};

// --- Mappa disegnata (nell'app è Google Maps con questi colori) ----------------------------------

const ROUTE_PATH = 'M536 860 C588 720 508 590 548 440 C556 410 500 424 470 446 S424 492 400 505';
const lines = (from, to, step, make) =>
  Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => make(from + i * step)).join('');
const mapWorld = () => `<svg viewBox="0 0 780 1200" width="780" height="1200" class="absolute left-0 top-0" aria-hidden="true">
  <rect width="780" height="1200" fill="var(--c-map-land)"/>
  <g stroke="var(--c-map-road)" stroke-width="7" transform="rotate(-9 390 600)">
    ${lines(-120, 1360, 74, (y) => `<path d="M-200 ${y}H1000"/>`)}
    ${lines(-120, 900, 104, (x) => `<path d="M${x} -200V1400"/>`)}
  </g>
  <g fill="none" stroke="var(--c-map-road)" stroke-width="16">
    <path d="M560 0C520 150 588 290 548 440S588 720 536 860S560 1080 530 1200"/>
    <path d="M-20 560C120 520 220 540 340 505S470 446 548 440"/>
    <path d="M380 -20C400 120 360 200 372 320S420 480 400 640S340 900 370 1220"/>
  </g>
  <g fill="var(--c-map-park)">
    <path d="M120 270C170 215 300 225 345 290C385 350 350 450 270 470C180 492 96 440 92 372C90 330 98 294 120 270Z"/>
    <path d="M430 760C470 730 512 752 510 810C508 890 480 930 440 915C400 900 385 790 430 760Z"/>
    <path d="M90 740C150 700 250 730 260 800C268 870 180 900 120 880C60 860 50 770 90 740Z"/>
  </g>
  <path d="M200 330C230 305 290 315 300 350C308 385 270 412 232 405C190 398 172 356 200 330Z" fill="var(--c-map-water)"/>
  <path d="M130 300C180 260 300 262 326 330C346 400 290 440 230 440C160 440 118 400 130 300M326 330C350 350 362 380 372 392" fill="none" stroke="var(--c-map-path)" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M640 0C600 150 668 290 628 440S668 720 616 860S640 1080 610 1200H780V0Z" fill="var(--c-map-sand)"/>
  <path d="M668 0C628 150 696 290 656 440S696 720 644 860S668 1080 638 1200H780V0Z" fill="var(--c-map-water)"/>
</svg>`;
const routeLine = (width = 9) =>
  `<svg viewBox="0 0 780 1200" width="780" height="1200" class="absolute left-0 top-0" aria-hidden="true"><path d="${ROUTE_PATH}" fill="none" stroke="var(--c-bg)" stroke-width="${width + 6}" stroke-linecap="round"/><path d="${ROUTE_PATH}" fill="none" stroke="var(--c-me-ink)" stroke-width="${width}" stroke-linecap="round"/></svg>`;
const meMarker = () =>
  `<span class="absolute w-[30px] h-[30px] rounded-full bg-me border-4 border-white me-marker" style="left:${ME_AT.x}px;top:${ME_AT.y}px;transform:translate(-50%,-50%) scale(calc(1 / var(--zoom, 1)))" role="img" aria-label="${t('seeYou')}"></span>`;

/** Dal basso: percorso, sconosciuti, io, amici. */
const mapPeople = (out, route = '') => {
  const friends = out.filter(isRecognised);
  const others = out.filter((r) => !isRecognised(r));
  return `${route}${others.map(runnerMarker).join('')}${meMarker()}${friends.map(runnerMarker).join('')}`;
};

const totals = (list) => {
  const d = dist(list.reduce((sum, a) => sum + a.km, 0));
  return list.length === 1 ? t('totals1', { d }) : t('totals', { n: list.length, d });
};

/** Percorso in miniatura di un'attività: blu il mio, rosa quello di un amico. */
const routeThumb = (activity, cls, color = 'var(--c-me-ink)') =>
  `<svg viewBox="0 0 100 100" class="shrink-0 ${cls}" aria-hidden="true"><path d="${activity.path}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// --- Badge: cartelli stradali a rombo ----------------------------------------

const BADGE_COLOR = {
  Together: 'bg-people text-on-people',
  Cheers: 'bg-cheer text-on-cheer',
  Out: 'bg-me text-on-me',
};
const badgeSign = (badge, size = 'md') => {
  const earned = isEarned(badge.id);
  const [outer, sign, glyph] = { sm: ['w-16 h-16', 'w-11 h-11 rounded-[10px]', 'w-6 h-6'], md: ['w-24 h-24', 'w-[66px] h-[66px] rounded-[14px]', 'w-8 h-8'], lg: ['w-44 h-44', 'w-[122px] h-[122px] rounded-[24px]', 'w-14 h-14'] }[size];
  return `<span class="${outer} flex items-center justify-center shrink-0"><span class="${sign} p-[5%] flex ${earned ? BADGE_COLOR[badge.group] : 'bg-surface-2 text-faint'}" style="transform:rotate(45deg)"><span class="flex-1 flex items-center justify-center border-2 border-current rounded-[16%]"><span class="flex" style="transform:rotate(-45deg)">${icon(badge.icon, glyph)}</span></span></span></span>`;
};
const progressBar = (n, of) =>
  `<span class="h-2 rounded-full bg-surface-2 flex flex-row overflow-hidden"><span class="h-2 rounded-full bg-ink" style="width:${Math.round((n / of) * 100)}%"></span></span>`;

// --- Struttura delle schermate -------------------------------------------------

/** Titolo delle voci principali, con l'avatar che porta al profilo. */
const topBar = (title) => `<header class="pt-safe px-5 flex flex-row items-center justify-between">
  <h1 class="font-display font-bold ${calmer('text-[40px]', 'text-[32px]')} leading-[56px]">${title}</h1>${profileButton()}</header>`;
const profileButton = () =>
  `<button type="button" ${act('open', 'profile')} aria-label="${t('myProfile')}" class="active:opacity-70 rounded-full">${meFace('w-11 h-11', 'border-[3px] border-bg')}</button>`;
const stackHeader = (title, tail = '') => `<header class="pt-safe px-3 flex flex-row items-center gap-1">
  ${iconButton('chevron-left', t('back'), act('back'), 'text-ink')}${title ? `<h1 class="flex-1 font-display font-bold ${calmer('text-[28px]', 'text-2xl')} leading-[56px]">${title}</h1>` : '<span class="flex-1 h-14"></span>'}${tail}</header>`;

const tabBar = () => {
  const pending = peopleCount();
  const items = [['activities', 'route-2', 'tabActivities'], ['map', 'map-2', 'tabMap'], ['people', 'message-circle', 'tabPeople']];
  return `<nav class="flex flex-row ${calmer('bg-bg', 'bg-surface')} border-t border-border pb-safe px-3">${items
    .map(([id, iconName, key]) => {
      const active = state.tab === id;
      return `<button type="button" ${act('tab', id)} ${active ? 'aria-current="page"' : ''} class="flex-1 h-16 flex flex-col items-center justify-center gap-0.5 active:opacity-60 ${active ? 'text-me-ink' : 'text-muted'}"><span class="flex flex-row">${icon(iconName, 'w-7 h-7', active ? 2.4 : 2)}${id === 'people' && pending ? `<span class="-ml-2 -mt-1.5">${bubble(pending)}</span>` : ''}</span><span class="text-[13px] font-semibold">${t(key)}</span></button>`;
    })
    .join('')}</nav>`;
};

const emptyState = (iconName, title, text, action = '') =>
  `<div class="flex-1 px-8 py-10 flex flex-col items-center justify-center gap-3"><span class="w-20 h-20 rounded-full bg-me-soft text-me-ink flex items-center justify-center">${icon(iconName, 'w-10 h-10')}</span><h2 class="font-display font-bold ${calmer('text-[32px] leading-9', 'text-[28px] leading-8')} text-center">${title}</h2><p class="text-base text-muted text-center">${text}</p>${action ? `<div class="pt-3">${action}</div>` : ''}</div>`;

/** Numero grande con etichetta e unità. */
const stat = (value, label, unit = '', cls = 'text-5xl') =>
  `<div class="flex-1 min-w-0 flex flex-col"><span class="font-display font-semibold tabular-nums leading-none ${cls}">${value}${unit ? `<span class="text-xl font-medium"> ${unit}</span>` : ''}</span><span class="text-sm text-muted mt-1">${label}</span></div>`;

/** Avviso dentro la pagina: grigio, perché giallo e rosa hanno già un significato. */
const notice = (iconName, title, text, action = '') =>
  `<div class="rounded-card bg-surface p-4 flex flex-col gap-3"><div class="flex flex-row gap-3">${icon(iconName, 'w-6 h-6')}<div class="flex-1 min-w-0"><p class="text-base font-semibold">${title}</p><p class="text-[15px] text-muted">${text}</p></div></div>${action}</div>`;

/** Barra in fondo con le azioni sulle attività scelte, al posto delle tre voci. */
const actionBar = (items) => `<div class="flex flex-row bg-bg border-t border-border pb-safe px-3">${items
  .map(([iconName, label, on, tone = 'text-ink']) => `<button type="button" ${on} ${state.picked.length ? '' : 'disabled'} class="flex-1 h-16 flex flex-col items-center justify-center gap-0.5 active:opacity-60 ${state.picked.length ? tone : 'text-faint'}">${icon(iconName, 'w-7 h-7')}<span class="text-[13px] font-semibold">${label}</span></button>`)
  .join('')}</div>`;

const checkMark = (on) =>
  `<span class="w-7 h-7 rounded-full shrink-0 flex items-center justify-center ${on ? 'bg-me text-on-me' : 'border-2 border-faint'}">${on ? icon('check', 'w-5 h-5', 2.6) : ''}</span>`;

// --- Campi da compilare ------------------------------------------------------------

const FIELDS = {
  email: { label: 'email', type: 'email', autocomplete: 'email' },
  newEmail: { label: 'newEmail', type: 'email', autocomplete: 'email' },
  password: { label: 'password', type: 'password', autocomplete: 'current-password' },
  newPassword: { label: 'password', type: 'password', autocomplete: 'new-password', hint: 'passwordHint' },
  name: { label: 'yourName', type: 'text', autocomplete: 'name' },
};
const errorOf = (name) => (state.error?.field === name ? t(state.error.key) : '');
/** Una password sola con l'occhio per rileggerla, invece di farla scrivere due volte. */
const field = (name) => {
  const { label, type, autocomplete, hint } = FIELDS[name];
  const error = errorOf(name);
  const note = error || (hint ? t(hint) : '');
  const secret = type === 'password';
  return `<div class="flex flex-col gap-1.5"><label for="f-${name}" class="text-[15px] font-semibold">${t(label)}</label>
    <span class="flex flex-row items-center"><input id="f-${name}" data-field="${name}" type="${secret && state.reveal ? 'text' : type}" autocomplete="${autocomplete}" value="${esc(state.form[name] || '')}" ${error ? 'aria-invalid="true"' : ''} class="flex-1 min-w-0 h-14 pl-4 ${secret ? 'pr-14' : 'pr-4'} rounded-2xl border-2 bg-surface-2 text-base text-ink ${error ? 'border-negative-ink' : 'border-surface-2'}">${secret ? iconButton(state.reveal ? 'eye-off' : 'eye', t(state.reveal ? 'hidePassword' : 'showPassword'), act('reveal'), '-ml-12 text-muted') : ''}</span>
    ${note ? `<p class="text-sm ${error ? 'text-negative-ink font-medium' : 'text-muted'}" ${error ? 'role="alert"' : ''}>${note}</p>` : ''}</div>`;
};
/** Sei caselle sopra un campo solo invisibile: così il telefono propone da sé il codice arrivato. */
const codeField = () => {
  const error = errorOf('code');
  const digits = state.form.code || '';
  return `<div class="flex flex-col gap-2"><div class="relative flex flex-row gap-2">${Array.from({ length: 6 }, (_, i) => `<span data-digit class="flex-1 h-16 rounded-2xl border-2 bg-surface-2 flex items-center justify-center font-display font-bold text-4xl tabular-nums ${error ? 'border-negative-ink' : i === digits.length ? 'border-me-ink' : 'border-surface-2'}">${digits[i] || ''}</span>`).join('')}
      <input id="f-code" data-field="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" value="${digits}" aria-label="${t('codeLabel')}" class="absolute inset-0 w-full h-full opacity-0"></div>
    ${error ? `<p class="text-sm text-negative-ink font-medium" role="alert">${error}</p>` : ''}</div>`;
};
