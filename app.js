// Stato, navigazione, gesti e pannello di controllo del mockup.

const saved = (() => {
  try { return JSON.parse(localStorage.getItem('werun-mockup')) || {}; } catch { return {}; }
})();

const state = {
  lang: 'en', theme: 'system', units: 'km', tone: 'bold', ...saved,
  account: 'active', recap: 'together', offline: false, noGps: false, crowd: 'few',
  tab: 'map', stack: [], sheet: null, toast: null, sportMenu: false,
  sport: 'RUNNING', filter: 'ALL', pan: { x: 0, y: 0 }, zoom: 1,
  // `usual` è la scelta di sempre, `once` vale solo per la prossima attività, `draft` è nel pannello aperto
  usual: { mode: 'PUBLIC', recognise: true }, once: null, draft: null,
  cheered: {}, friends: [...FRIENDS], blocked: [], requests: ['priya'], requested: [], fives: {},
  // Attività: nascoste dal profilo, in archivio, eliminate; `picked` è l'elenco scelto, null fuori dalla selezione
  hidden: [], archived: [], deleted: [], picked: null,
  // Permessi del telefono: `ok`, `denied`, e per la posizione anche `off` (spenta per tutte le app)
  location: 'ok', notifications: 'ok', system: null, notify: { cheers: true, requests: true, messages: true },
  form: {}, error: null, reveal: false, photo: true,
  chats: structuredClone(CHATS), count: 3, live: null,
};
const phone = document.getElementById('phone');
const app = document.getElementById('app');

// --- Dati derivati ------------------------------------------------------------

const runnersOut = () => {
  const out = state.crowd !== 'few' ? [...RUNNERS, ...CROWD] : state.account === 'new' ? [] : RUNNERS;
  return out.filter((r) => !state.blocked.includes(r.who));
};
const myActivities = () => (state.account === 'active' ? ACTIVITIES.filter((a) => !state.deleted.includes(a.id)) : []);
const isEarned = (id) => state.account === 'active' && BADGE_PROGRESS[id].earned !== undefined;
const progressOf = (id) => (state.account === 'active' ? BADGE_PROGRESS[id].n || 0 : 0);
const peopleCount = () =>
  state.account === 'new' ? 0 : state.requests.length + Object.values(state.chats).reduce((sum, c) => sum + c.unread, 0);

const freshLive = () => ({ km: 4.21, sec: 1458, cheers: 1, paused: false, mapOpen: false, fresh: false });

// --- Disegno --------------------------------------------------------------------

const currentRoute = () => state.stack.at(-1) || { name: state.tab };
let motion = '';

const isDark = () => {
  if (state.theme !== 'system') return state.theme === 'dark';
  const viewer = document.documentElement.dataset.theme;
  return viewer ? viewer === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};

function render() {
  // Il ridisegno rifà tutto: posizione, testo in scrittura e fuoco della tastiera si rimettono a mano
  const typed = document.getElementById('chat-text')?.value;
  const writing = document.activeElement?.dataset?.field;
  const focused = document.activeElement?.dataset?.act && { ...document.activeElement.dataset };
  const scroll = {};
  app.querySelectorAll('[data-scroll]').forEach((el) => { scroll[el.dataset.scroll] = el.scrollTop; });
  const route = currentRoute();
  const screen = SCREENS[route.name](route);
  const sheet = state.sheet
    ? `<div class="absolute inset-0 z-30 flex flex-col justify-end"><button type="button" ${act('closeSheet')} aria-label="${t('close')}" class="absolute inset-0 bg-scrim"></button>
        <section role="dialog" aria-modal="true" data-scroll="sheet-${state.sheet.name}" class="relative bg-bg text-ink rounded-t-sheet px-5 pt-3 pb-safe max-h-[88%] overflow-y-auto no-scrollbar ${motion === 'sheet' ? 'enter-up' : ''}"><span class="block w-10 h-1.5 rounded-full bg-faint mx-auto mb-4"></span>${SHEETS[state.sheet.name](state.sheet.value)}<div class="h-4"></div></section></div>`
    : '';
  const toast = state.toast
    ? `<div role="status" class="absolute left-4 right-4 bottom-28 z-40 rounded-card px-4 py-3.5 flex flex-row items-center justify-between gap-3 text-base font-medium ${state.toast.cls} enter-up"><span>${state.toast.text}</span>${state.toast.undo ? `<button type="button" ${act('undo')} class="h-11 -my-2 px-3 font-bold underline active:opacity-60">${t('undo')}</button>` : ''}</div>`
    : '';
  app.classList.toggle('dark', isDark());
  app.lang = state.lang;
  app.dataset.status = screen.status;
  app.innerHTML = `<div class="flex-1 min-h-0 flex flex-col ${isCalm() ? 'calm bg-bg' : ''} ${motion === 'push' ? 'enter-right' : ''}">${screen.html}${screen.tabs ? tabBar() : ''}</div>${sheet}${toast}${state.system ? systemAlert(state.system) : ''}`;
  app.querySelectorAll('[data-scroll]').forEach((el) => {
    const key = el.dataset.scroll;
    if (key.startsWith('chat-') && !(key in scroll)) el.scrollTop = el.scrollHeight;
    else el.scrollTop = scroll[key] || 0;
  });
  drawMap();
  motion = '';
  drawPanel();
  const input = document.getElementById('chat-text');
  if (input && typed) input.value = typed;
  if (writing) focusField(writing);
  if (focused) {
    const same = [...document.querySelectorAll(`[data-act="${focused.act}"]`)].find((el) => el.dataset.v === focused.v);
    same?.focus({ preventScroll: true });
  }
}

/** Quanti sconosciuti sullo schermo prima che le icone diventino puntini. */
const CROWD_LIMIT = 15;
const mapSize = (world) => [world.parentElement.clientWidth || 390, world.parentElement.clientHeight || 757];
/** Mette la mappa al suo posto e sceglie tra icone e puntini. Non ridisegna: così il dito non perde la presa. */
function drawMap() {
  const world = app.querySelector('[data-world]');
  if (!world) return;
  const home = world.dataset.world === 'home';
  const [width, height] = mapSize(world);
  const { zoom, pan } = home ? state : { zoom: 1, pan: { x: 0, y: 0 } };
  if (home) {
    // Il centro dello schermo non fa mai vedere oltre il bordo del disegno
    const limit = (value, center, half, size) => Math.min(center - half, Math.max(center + half - size, value));
    pan.x = limit(pan.x / zoom, ME_AT.x, Math.min(390, width / 2 / zoom), 780) * zoom;
    pan.y = limit(pan.y / zoom, ME_AT.y, Math.min(600, height / 2 / zoom), 1200) * zoom;
  }
  world.style.setProperty('--zoom', zoom);
  world.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom}) translate(${-ME_AT.x}px,${-ME_AT.y}px)`;
  const middle = home ? 0.5 : 0.6;
  const visible = runnersOut().filter((r) => {
    const x = (r.x - ME_AT.x) * zoom + pan.x + width / 2;
    const y = (r.y - ME_AT.y) * zoom + pan.y + height * middle;
    return !isRecognised(r) && x > 0 && x < width && y > 0 && y < height;
  });
  const crowded = visible.length > CROWD_LIMIT;
  world.dataset.crowded = crowded;
  world.querySelectorAll('[data-near]').forEach((el) => { el.style.display = crowded ? 'none' : ''; });
  world.querySelectorAll('[data-far]').forEach((el) => { el.style.display = crowded ? '' : 'none'; });
}
/** Ingrandisce tenendo fermo il punto sotto il dito o il mouse. */
function zoomAt(factor, clientX, clientY) {
  const world = app.querySelector('[data-world=home]');
  const box = world.parentElement.getBoundingClientRect();
  const next = Math.min(3, Math.max(0.75, state.zoom * factor));
  const [x, y] = [clientX - box.left - box.width / 2, clientY - box.top - box.height / 2];
  const ratio = next / state.zoom;
  state.pan = { x: x - (x - state.pan.x) * ratio, y: y - (y - state.pan.y) * ratio };
  state.zoom = next;
  drawMap();
}

function save() {
  try {
    const { lang: l, theme, units, tone } = state;
    localStorage.setItem('werun-mockup', JSON.stringify({ lang: l, theme, units, tone }));
  } catch { /* senza memoria il mockup riparte dai valori iniziali */ }
}

let toastTimer;
/** Con `undo` il messaggio resta un po' di più e porta il bottone per tornare indietro. */
function showToast(text, cls = 'bg-ink text-bg', undo) {
  clearTimeout(toastTimer);
  state.toast = { text, cls, undo };
  render();
  toastTimer = setTimeout(() => { state.toast = null; render(); }, undo ? 5000 : 2800);
}

// --- Navigazione ------------------------------------------------------------------

function openScreen(name, params = {}) {
  state.sheet = null;
  state.stack.push({ name, ...params });
  motion = 'push';
  render();
}
function reset(tab) {
  stopTimers();
  Object.assign(state, { tab, stack: [], sheet: null, sportMenu: false, picked: null, system: null, error: null });
}
function openSheet(name, value) {
  state.sheet = { name, value };
  motion = 'sheet';
  render();
}
function openChat(id) {
  state.chats[id].unread = 0;
  openScreen('chat', { id });
}

// --- Campi e percorsi a passi ----------------------------------------------------------

const focusField = (name) => document.getElementById(`f-${name}`)?.focus({ preventScroll: true });
const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value);
const CHECKS = {
  email: [isEmail, 'errEmail'],
  newEmail: [isEmail, 'errEmail'],
  password: [(value) => value.length >= 8, 'errPassword'],
  newPassword: [(value) => value.length >= 8, 'errNewPassword'],
  name: [(value) => value.trim() !== '', 'errName'],
  // Nel mockup va bene qualsiasi codice, tranne 000000 che serve a vedere l'errore
  code: [(value) => /^\d{6}$/.test(value) && value !== '000000', 'errCode'],
};
/** Segna il primo campo sbagliato e ci porta il cursore. */
function hasError(fields) {
  const wrong = fields.find((name) => !CHECKS[name][0](state.form[name] || ''));
  state.error = wrong ? { field: wrong, key: CHECKS[wrong][1] } : null;
  return Boolean(wrong);
}
function showError() {
  render();
  focusField(state.error.field);
}

function openFlow(flow, params = {}) {
  Object.assign(state, { form: { email: state.form.email }, error: null, reveal: false });
  // Tra accesso e registrazione si va avanti e indietro senza accumulare schermate
  const known = state.stack.findIndex((route) => route.flow === flow);
  if (known >= 0) state.stack.length = known;
  openScreen('flow', { flow, step: 0, ...params });
  focusField(FLOWS[flow][0].fields?.[0]);
}
const leaveFlow = () => { state.stack = state.stack.filter((route) => route.name !== 'flow'); };
const FLOW_DONE = {
  signIn: () => { state.account = 'active'; ACTIONS.enter(); },
  signUp: () => startWelcome(),
  reset: () => { reset('map'); showToast(t('passwordSaved')); },
  changeEmail: () => { ME.email = state.form.newEmail; leaveFlow(); showToast(t('emailSaved')); },
  changePassword: () => { leaveFlow(); showToast(t('passwordSaved')); },
  deleteAccount: () => { ACTIONS.logout(); showToast(t('accountDeleted')); },
};

const setName = (typed) => {
  const text = typed.trim();
  Object.assign(ME, { typed: text, full: esc(text), name: esc(text.split(/\s+/)[0]) });
};
function startWelcome() {
  reset('map');
  Object.assign(state, { account: 'new', photo: false, form: {}, draft: { ...state.usual } });
  openScreen('welcome', { step: 0 });
}
function welcomeForward() {
  const { step } = currentRoute();
  if (step + 1 < WELCOME.length) return openScreen('welcome', { step: step + 1 });
  return ACTIONS.enter();
}

// --- Attività scelte ------------------------------------------------------------------------

/** Applica una scelta a una o più attività e lascia qualche secondo per annullarla. */
function changeActivities(id, change, message) {
  const before = { hidden: state.hidden, archived: state.archived };
  change(id ? [id] : state.picked);
  Object.assign(state, { picked: null, sheet: null });
  if (id) state.stack.pop();
  showToast(t(message), undefined, () => Object.assign(state, before));
}
const without = (list, ids) => list.filter((id) => !ids.includes(id));

// --- Partenza e corsa simulata --------------------------------------------------------

let ticker;
let cheerTimer;
function stopTimers() {
  clearInterval(ticker);
  clearTimeout(cheerTimer);
}
function startCountdown() {
  stopTimers();
  state.count = 3;
  state.stack = [{ name: 'countdown' }];
  state.sheet = null;
  render();
  ticker = setInterval(() => {
    state.count -= 1;
    if (state.count < 0) startLive();
    else render();
  }, 1000);
}
/** La corsa parte già a metà: numeri a zero non direbbero niente della schermata. */
function startLive() {
  stopTimers();
  state.live = freshLive();
  state.stack = [{ name: 'live' }];
  state.sheet = null;
  render();
  ticker = setInterval(() => {
    const { live } = state;
    if (live.paused || state.noGps) return;
    live.sec += 1;
    live.km += (state.sport === 'CYCLING' ? 23.5 : 11.1) / 3600;
    const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    put('live-distance', liveDistance(live.km));
    put('live-time', clock(live.sec));
    put('live-pace', state.sport === 'CYCLING' ? speedOf(live.km, live.sec) : paceOf(live.km, live.sec));
  }, 1000);
  if (runnersOut().length) {
    cheerTimer = setTimeout(() => {
      if (currentRoute().name !== 'live') return;
      state.live.cheers += 1;
      state.live.fresh = true;
      showToast(t('gotCheer'), 'bg-cheer text-on-cheer');
      state.live.fresh = false;
    }, 5000);
  }
}
function openRecap() {
  stopTimers();
  state.stack = [{ name: 'recap', id: 'a1' }];
  state.sheet = null;
  motion = 'push';
  render();
}

// --- Azioni ------------------------------------------------------------------------------

const visOf = (kind) => ({ ...(kind === 'visibility' ? state.once || state.usual : state.usual) });

const ACTIONS = {
  tab: (id) => { reset(id); render(); },
  open: (name) => {
    if (name === 'editProfile') Object.assign(state, { form: { name: ME.typed || ME.full }, error: null });
    state.picked = null;
    openScreen(name);
  },
  back: () => { Object.assign(state, { picked: null, error: null }); state.stack.pop(); render(); },
  enter: () => { reset('map'); motion = 'push'; render(); },
  logout: () => { reset('map'); state.stack = [{ name: 'login' }]; render(); },
  sheet: (name) => {
    if (name === 'visibility' || name === 'usual') state.draft = visOf(name);
    openSheet(name);
  },
  closeSheet: () => { state.sheet = null; render(); },
  confirm: (value) => openSheet('confirm', value),
  undo: () => {
    clearTimeout(toastTimer);
    state.toast.undo();
    state.toast = null;
    render();
  },

  // Percorsi a passi e benvenuto
  flow: (name) => openFlow(name),
  flowNext: () => {
    const { flow, step } = currentRoute();
    const { code, fields = [] } = FLOWS[flow][step];
    if (hasError(code ? ['code'] : fields)) {
      if (flow === 'signIn' && state.error.field === 'password') state.error.key = 'errLogin';
      if (code) state.form.code = '';
      return showError();
    }
    if (step + 1 === FLOWS[flow].length) return FLOW_DONE[flow]();
    state.form.code = '';
    openScreen('flow', { flow, step: step + 1 });
    return focusField(FLOWS[flow][step + 1].fields?.[0] || 'code');
  },
  reveal: () => { state.reveal = !state.reveal; render(); },
  welcomeNext: () => {
    const { step } = currentRoute();
    if (step === 0) {
      if (hasError(['name'])) return showError();
      setName(state.form.name);
    }
    if (step === 1) state.usual = { ...state.draft };
    if (WELCOME[step].ask) { state.system = WELCOME[step].ask; return render(); }
    return welcomeForward();
  },
  system: (answer) => {
    state[state.system] = answer === 'deny' ? 'denied' : 'ok';
    state.system = null;
    welcomeForward();
  },
  allowLocation: () => { state.location = 'ok'; showToast(t('locationBack')); },
  allowNotifications: () => { state.notifications = 'ok'; render(); },
  notify: (id) => { state.notify[id] = !state.notify[id]; render(); },
  pickPhoto: () => {
    if (state.photo) return showToast(t('opensPhotos'));
    state.photo = true;
    return render();
  },
  saveProfile: () => {
    if (hasError(['name'])) return showError();
    setName(state.form.name);
    state.stack.pop();
    return showToast(t('saved'));
  },

  // Amici
  friend: (id) => openScreen('friend', { id }),
  friendMenu: (id) => openSheet('friendMenu', id),
  highFive: (id) => {
    const activity = Object.values(FRIEND_ACTIVITIES).flat().find((a) => a.id === id);
    state.fives[id] = !highFived(activity);
    render();
  },
  removeFriend: (id) => {
    state.friends = state.friends.filter((f) => f !== id);
    reset('people');
    showToast(t('removed', { name: PEOPLE[id].name }));
  },
  block: (id) => {
    state.friends = state.friends.filter((f) => f !== id);
    state.blocked.push(id);
    reset('people');
    showToast(t('blocked', { name: PEOPLE[id].name }));
  },

  // Selezione e archivio: senza `id` vale per le attività scelte
  activityMenu: (id) => openSheet('activityMenu', id),
  select: (id) => { state.picked = id ? [id] : []; render(); },
  stopPicking: () => { state.picked = null; render(); },
  pick: (id) => { state.picked = state.picked.includes(id) ? without(state.picked, [id]) : [...state.picked, id]; render(); },
  pickAll: () => {
    const all = listedActivities().map((a) => a.id);
    state.picked = state.picked.length === all.length ? [] : all;
    render();
  },
  archive: (id) => changeActivities(id, (ids) => { state.archived = [...state.archived, ...ids]; }, 'nowArchived'),
  restore: (id) => changeActivities(id, (ids) => { state.archived = without(state.archived, ids); }, 'nowRestored'),
  showPicked: (visible) => changeActivities(undefined, (ids) => {
    state.hidden = visible === 'yes' ? without(state.hidden, ids) : [...new Set([...state.hidden, ...ids])];
  }, visible === 'yes' ? 'nowShown' : 'nowHidden'),
  deleteActivities: (id) => {
    state.deleted.push(...(id ? [id] : state.picked));
    Object.assign(state, { picked: null, sheet: null });
    if (id) state.stack.pop();
    showToast(t('nowDeleted'));
  },
  runner: (id) => openSheet('runner', id),
  badge: (id) => openSheet('badge', id),
  chat: (id) => openChat(id),
  activity: (id) => openScreen('recap', { id, history: true }),
  findOnMap: (id) => {
    const runner = runnerById(id);
    // Durante un'attività si torna alla mappa della corsa, senza interromperla
    if (state.stack[0]?.name === 'live') {
      state.stack.length = 1;
      return openSheet('runner', id);
    }
    reset('map');
    state.pan = { x: (ME_AT.x - runner.x) * state.zoom, y: (ME_AT.y - runner.y) * state.zoom };
    return openSheet('runner', id);
  },
  recenter: () => { Object.assign(state, { pan: { x: 0, y: 0 }, zoom: 1 }); render(); },
  sport: (sport) => { Object.assign(state, { sport, sportMenu: false }); render(); },
  nextSport: () => { ACTIONS.sport(SPORTS[(SPORTS.indexOf(state.sport) + 1) % SPORTS.length]); },
  closeSports: () => { state.sportMenu = false; render(); },
  filter: (filter) => {
    state.filter = filter;
    // Restano scelte solo quelle che si vedono ancora
    if (state.picked) state.picked = state.picked.filter((id) => listedActivities().some((a) => a.id === id));
    render();
  },
  mode: (mode) => { state.draft.mode = mode; render(); },
  recognise: () => { state.draft.recognise = !state.draft.recognise; render(); },
  saveVisibility: (kind) => {
    if (kind === 'visibility') state.once = state.draft;
    else Object.assign(state, { usual: state.draft, once: null });
    state.sheet = null;
    render();
  },
  cheer: (id) => {
    state.cheered[id] = true;
    render();
    setTimeout(() => { delete state.cheered[id]; if (state.sheet?.name === 'runner') render(); }, 60000);
  },
  start: startCountdown,
  cancelStart: () => { if (state.count > 0) { reset('map'); render(); } },
  pause: () => { state.live.paused = true; render(); },
  resume: () => { state.live.paused = false; render(); },
  liveMap: () => { state.live.mapOpen = !state.live.mapOpen; render(); },
  gpsBack: () => { state.noGps = false; render(); },
  finishRecap: () => { reset('map'); state.once = null; render(); },
  askFriend: (id) => { state.requested.push(id); render(); },
  accept: (id) => {
    state.requests = state.requests.filter((r) => r !== id);
    state.friends.push(id);
    showToast(t('nowFriends', { name: PEOPLE[id].name }));
  },
  ignore: (id) => { state.requests = state.requests.filter((r) => r !== id); render(); },
  onProfile: (id) => {
    state.hidden = state.hidden.includes(id) ? state.hidden.filter((h) => h !== id) : [...state.hidden, id];
    render();
  },
  toast: (key) => showToast(t(key)),
  theme: (value) => { state.theme = value; save(); render(); },
  lang: (value) => { state.lang = value; save(); render(); },
  units: (value) => { state.units = value; save(); render(); },
  tone: (value) => { state.tone = value; save(); render(); },

  // Solo del pannello di controllo
  account: (value) => {
    closePanel();
    setName('Sam Carter');
    Object.assign(state, { account: value, photo: true });
    reset('map');
    render();
  },
  phoneLocation: (value) => { closePanel(); state.location = state.location === value ? 'ok' : value; reset('map'); render(); },
  phoneNotifications: () => {
    closePanel();
    state.notifications = state.notifications === 'ok' ? 'denied' : 'ok';
    reset('map');
    ACTIONS.open('notifications');
  },
  expire: () => { closePanel(); ACTIONS.logout(); openFlow('signIn', { expired: true }); },
  crowd: (value) => { closePanel(); state.crowd = value; reset('map'); render(); },
  offline: () => { closePanel(); state.offline = !state.offline; reset('map'); render(); },
  noGps: () => { closePanel(); const next = !state.noGps; startLive(); state.noGps = next; render(); },
  recapScene: (value) => { closePanel(); state.recap = value; openRecap(); },
  jump: (name) => {
    closePanel();
    if (name === 'live') return startLive();
    if (name === 'countdown') return startCountdown();
    if (name === 'recap') return openRecap();
    if (['map', 'activities', 'people'].includes(name)) return ACTIONS.tab(name);
    reset('map');
    if (name === 'visibility') return ACTIONS.sheet(name);
    if (name === 'chat') { state.tab = 'people'; return openChat('mia'); }
    if (name === 'login') return ACTIONS.logout();
    if (['signIn', 'signUp', 'reset'].includes(name)) { ACTIONS.logout(); return openFlow(name); }
    if (name === 'deleteAccount') { ACTIONS.open('profile'); return openFlow(name); }
    if (name === 'welcome') return startWelcome();
    if (name === 'friend') { state.tab = 'people'; return ACTIONS.friend('mia'); }
    if (name === 'select' || name === 'archive') {
      state.account = 'active';
      state.tab = 'activities';
      if (name === 'select') return ACTIONS.select('a2');
      if (!state.archived.length) state.archived = ['a9', 'a10'];
    }
    return ACTIONS.open(name);
  },
  panel: () => { document.body.classList.toggle('panel-open'); },
};
const closePanel = () => document.body.classList.remove('panel-open');

// --- Gesti ---------------------------------------------------------------------------------

let dragged = false;
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (dragged) { dragged = false; return; }
  ACTIONS[el.dataset.act](el.dataset.v);
});
app.addEventListener('input', (event) => {
  const { field: name } = event.target.dataset;
  if (!name) return;
  if (name !== 'code') { state.form[name] = event.target.value; return; }
  const digits = event.target.value.replace(/\D/g, '');
  event.target.value = digits;
  state.form.code = digits;
  app.querySelectorAll('[data-digit]').forEach((box, i) => {
    box.textContent = digits[i] || '';
    box.classList.remove('border-negative-ink');
    box.classList.toggle('border-me-ink', i === digits.length);
    box.classList.toggle('border-surface-2', i !== digits.length);
  });
  // Alla sesta cifra si va avanti da soli, tranne dove serve una conferma
  const { flow, step } = currentRoute();
  if (digits.length === 6 && !FLOWS[flow][step].go) ACTIONS.flowNext();
});
app.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.dataset.field) ACTIONS[event.target.closest('[data-submit]').dataset.submit]();
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  const { chat } = event.target.dataset;
  const text = document.getElementById('chat-text').value.trim();
  if (!text) return;
  document.getElementById('chat-text').value = '';
  const now = new Date();
  state.chats[chat].msgs.push({ me: 1, text, ago: 0, at: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
  render();
  const list = app.querySelector(`[data-scroll="chat-${chat}"]`);
  list.scrollTop = list.scrollHeight;
  document.getElementById('chat-text').focus();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (document.body.classList.contains('panel-open')) closePanel();
  else if (state.sheet) ACTIONS.closeSheet();
});

// La mappa si trascina; oltre 6 px non è più un tocco
let drag = null;
let holdTimer;
const fingers = new Map();
app.addEventListener('pointerdown', (event) => {
  dragged = false;
  if (event.target.closest('[data-map]')) {
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    drag = fingers.size === 1 ? { x: event.clientX, y: event.clientY, pan: { ...state.pan } } : null;
  }
  if (event.target.closest('[data-hold]')) startHold();
  if (event.target.closest('[data-sport]')) {
    // Pressione lunga: si apre l'elenco, e il tocco che segue non deve anche cambiare sport
    holdTimer = setTimeout(() => { dragged = true; state.sportMenu = true; render(); }, 400);
  }
  const selectable = event.target.closest('[data-select]');
  if (selectable) holdTimer = setTimeout(() => { dragged = true; ACTIONS.select(selectable.dataset.select); }, 400);
});
document.addEventListener('pointermove', (event) => {
  if (fingers.size === 2 && fingers.has(event.pointerId)) {
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
    const before = gap();
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    const [a, b] = [...fingers.values()];
    dragged = true;
    zoomAt(gap() / before, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    return;
  }
  if (!drag) return;
  const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
  if (Math.hypot(dx, dy) > 6) dragged = true;
  if (!dragged) return;
  state.pan = { x: drag.pan.x + dx, y: drag.pan.y + dy };
  drawMap();
});
const release = (event) => {
  fingers.delete(event.pointerId);
  drag = null;
  clearTimeout(holdTimer);
  endHold();
  // il click che segue un trascinamento arriva subito dopo: poi si torna a sentire i tocchi
  setTimeout(() => { dragged = false; }, 0);
};
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);

app.addEventListener('wheel', (event) => {
  if (!event.target.closest('[data-map]')) return;
  event.preventDefault();
  zoomAt(event.deltaY < 0 ? 1.15 : 1 / 1.15, event.clientX, event.clientY);
}, { passive: false });

// "Tieni premuto per finire": un secondo, con il riempimento che avanza. Da tastiera basta Invio.
let hold = null;
function startHold() {
  const begin = performance.now();
  hold = setInterval(() => {
    const share = Math.min(1, (performance.now() - begin) / 1000);
    const fill = app.querySelector('[data-hold-fill]');
    if (fill) fill.style.width = `${share * 100}%`;
    if (share === 1) { endHold(); openRecap(); }
  }, 30);
}
function endHold() {
  if (hold === null) return;
  clearInterval(hold);
  hold = null;
  const fill = app.querySelector('[data-hold-fill]');
  if (fill) fill.style.width = '0%';
}
app.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.closest('[data-hold]')) openRecap();
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());
const themeWatcher = new MutationObserver(() => render());
themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// --- Pannello di controllo e marchio (in italiano, non fanno parte dell'app) ------------------------------

const JUMPS = [
  ['Entrare', [['login', 'Accesso'], ['signIn', "Con l'email"], ['signUp', 'Registrazione'], ['reset', 'Password dimenticata'], ['welcome', 'Benvenuto']]],
  ['Muoversi', [['map', 'Mappa'], ['visibility', 'Chi ti vede'], ['countdown', 'Partenza'], ['live', 'In corso'], ['recap', 'Riepilogo']]],
  ['Ritrovarsi', [['activities', 'Attività'], ['select', 'Selezione'], ['archive', 'Archivio'], ['people', 'Persone'], ['friend', 'Profilo di un amico'], ['chat', 'Chat']]],
  ['Il mio account', [['profile', 'Profilo'], ['badges', 'Badge'], ['editProfile', 'Modifica profilo'], ['notifications', 'Notifiche'], ['security', 'Email e password'], ['deleteAccount', 'Elimina account']]],
];
const pills = (options, current, name) =>
  `<div class="p-pills">${options.map(([id, label]) => `<button type="button" ${act(name, id)} aria-pressed="${id === current}">${label}</button>`).join('')}</div>`;

function drawPanel() {
  const route = currentRoute();
  const current = state.sheet?.name === 'visibility' ? 'visibility' : state.picked ? 'select' : route.flow || route.name;
  document.getElementById('panel-body').innerHTML = `
    <h3>Tono, da scegliere</h3>${pills([['bold', "Com'è ora"], ['calm', 'Più calmo']], state.tone, 'tone')}
    <p class="hint">Cambia le schermate da leggere con calma: attività, persone, chat, profilo, accesso. Mappa, corsa e riepilogo restano uguali.</p>
    ${JUMPS.map(([title, screens]) => `<h3>${title}</h3>${pills(screens, current, 'jump')}`).join('')}
    <p class="hint">Dove serve un codice va bene qualsiasi numero di 6 cifre; con 000000 si vede l'errore.</p>
    <h3>Tema</h3>${pills([['system', 'Come il telefono'], ['light', 'Chiaro'], ['dark', 'Scuro']], state.theme, 'theme')}
    <h3>Lingua</h3>${pills([['en', 'Inglese'], ['it', 'Italiano']], state.lang, 'lang')}
    <h3>Chi usa l'app</h3>${pills([['active', 'Ha già amici'], ['new', 'Appena iscritto']], state.account, 'account')}
    <h3>Persone sulla mappa</h3>${pills([['few', 'Poche persone'], ['many', 'Tante persone']], state.crowd, 'crowd')}
    <p class="hint">Con la rotella o due dita si ingrandisce: dove si dirada, i puntini tornano icone.</p>
    <h3>Riepilogo</h3>${pills([['one', 'Con una persona'], ['together', 'Con tre persone'], ['group', 'Con un gruppo'], ['alone', 'Da solo'], ['waiting', 'Senza rete'], ['interrupted', 'App chiusa dal telefono']], state.recap, 'recapScene')}
    <h3>Problemi</h3><div class="p-pills"><button type="button" ${act('offline')} aria-pressed="${state.offline}">Mappa senza rete</button><button type="button" ${act('noGps')} aria-pressed="${state.noGps}">GPS perso in corsa</button>
      <button type="button" ${act('phoneLocation', 'denied')} aria-pressed="${state.location === 'denied'}">Posizione negata</button><button type="button" ${act('phoneLocation', 'off')} aria-pressed="${state.location === 'off'}">Posizione spenta</button>
      <button type="button" ${act('phoneNotifications')} aria-pressed="${state.notifications === 'denied'}">Notifiche negate</button><button type="button" ${act('expire')} aria-pressed="${Boolean(route.expired)}">Sessione scaduta</button></div>`;
}

const mark = logo('', { me: '#ffffff', other: '#ff5c7a' });
document.getElementById('mark').innerHTML = `<div class="mark-big">${logo('', { me: 'var(--p-me)', other: '#ff5c7a' })}<strong>WeRun</strong></div>
  <div class="mark-row"><span class="mark-app">${mark}</span><span class="mark-app mark-app-s">${mark}</span></div>`;

render();
