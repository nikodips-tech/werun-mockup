// Le schermate. Ognuna restituisce { html, status, tabs }: `status` è il tono della barra di
// stato (`ink` segue il tema, `light` testo bianco, `dark` testo scuro), `tabs` mostra la barra in fondo.

const scroller = (key, content, cls = '') =>
  `<div data-scroll="${key}" class="flex-1 min-h-0 overflow-y-auto no-scrollbar ${cls}">${content}</div>`;

const activityById = (id) => ACTIVITIES.find((a) => a.id === id);
const sportWord = (sport) => (sport === 'CYCLING' ? 'youRodeWith' : 'youRanWith');

// --- Accesso ------------------------------------------------------------------

function loginScreen() {
  return {
    status: 'light',
    html: `<div class="flex-1 flex flex-col bg-me text-on-me pt-safe pb-safe px-6">
      <div class="flex-1 flex flex-col justify-center">
        ${logo('w-56 h-[168px] -ml-2', { me: '#ffffff' })}
        <h1 class="font-display font-bold text-[88px] leading-none mt-4">WeRun</h1>
        <p class="font-display font-medium text-3xl leading-9">${t('tagline')}</p>
      </div>
      <div class="flex flex-col gap-3 pb-4">
        ${button(t('withApple'), { variant: 'onColor', on: act('enter') })}
        ${button(t('withGoogle'), { variant: 'onColor', on: act('enter') })}
        <button type="button" ${act('flow', 'signIn')} class="h-12 font-semibold text-base active:opacity-70">${t('withEmail')}</button>
        <p class="text-[13px] text-on-me-dim text-center">${t('privacyNotice')}</p>
      </div></div>`,
  };
}

// --- Mappa ----------------------------------------------------------------------

/** Senza posizione la mappa resta, ma al posto dei comandi c'è come rimediare. */
const locationCard = () => {
  const [title, text] = state.location === 'off' ? ['locationOff', 'locationOffText'] : ['locationDenied', 'locationDeniedText'];
  return `<div class="absolute left-4 right-4 bottom-5 p-5 rounded-sheet bg-bg text-ink shadow-float flex flex-col gap-2">
      <span class="w-14 h-14 rounded-full bg-me-soft text-me-ink flex items-center justify-center">${icon('map-pin', 'w-8 h-8')}</span>
      <h2 class="font-display font-bold text-[32px] leading-9">${t(title)}</h2><p class="text-base text-muted pb-2">${t(text)}</p>
      ${button(t('openSettings'), { on: act('allowLocation'), cls: 'w-full' })}</div>`;
};

/** La mappa occupa tutto; i comandi galleggiano: sport, play al centro, posizione. */
function mapScreen() {
  const located = state.location === 'ok';
  const out = located ? runnersOut() : [];
  const friends = out.filter(isRecognised).slice(0, 2).map((r) => PEOPLE[r.who]);
  const summary = out.length ? t('outNear', { n: out.length }) : t('nobodyOut');
  const vis = state.once || state.usual;
  return {
    tabs: true,
    status: 'ink',
    html: `<div class="flex-1 min-h-0 relative overflow-hidden bg-map-land">
        <div data-map class="absolute inset-0 overflow-hidden touch-none">
          <div data-world="home" class="absolute w-[780px] h-[1200px]" style="left:50%;top:50%;transform-origin:0 0">
            ${mapWorld()}${located ? mapPeople(out) : ''}
          </div>
        </div>
        <div class="absolute left-0 right-0 top-0 pt-safe px-4 flex flex-col gap-2">
          <div class="flex flex-row items-center justify-between gap-3 h-14">
            ${located ? `<button type="button" ${act('sheet', 'out')} class="h-12 pl-4 pr-3 rounded-full bg-bg text-ink flex flex-row items-center gap-2 active:opacity-80 shadow-float">
              ${friends.length ? `<span class="flex flex-row -ml-2">${friends.map((p, i) => face(p, 'w-9 h-9', `border-2 border-bg ${i ? '-ml-3' : ''}`)).join('')}</span>` : ''}
              <span class="text-base font-semibold">${summary}</span>${out.length ? icon('chevron-down', 'w-5 h-5 text-muted') : ''}
            </button>` : '<span></span>'}${profileButton()}
          </div>
          <div class="flex flex-row items-start justify-between gap-3">
            ${state.offline ? `<div class="flex-1 px-4 py-2.5 rounded-2xl bg-ink text-bg text-sm font-semibold">${t('offline')}</div>` : '<span></span>'}
            ${located ? `<button type="button" ${act('sheet', 'visibility')} aria-label="${t('visTitle')}: ${t(vis.mode)}" class="h-11 px-3.5 rounded-full bg-bg text-ink flex flex-row items-center gap-1.5 text-[15px] font-semibold shrink-0 active:opacity-80 shadow-float">${icon(MODE_ICON[vis.mode], 'w-5 h-5')}<span>${t(vis.mode)}</span></button>` : ''}
          </div>
        </div>
        ${located ? mapControls() : locationCard()}
      </div>`,
  };
}

const SPORTS = ['RUNNING', 'CYCLING', 'TRAIL'];
/** Un tocco sullo sport passa al successivo; tenendolo premuto si apre l'elenco. */
function mapControls() {
  const menu = state.sportMenu
    ? `<button type="button" ${act('closeSports')} aria-label="${t('close')}" class="absolute inset-0"></button>
       <div class="absolute left-10 bottom-[124px] w-44 p-2 rounded-card bg-bg shadow-float flex flex-col enter-up">${SPORTS
         .map((sport) => `<button type="button" ${act('sport', sport)} aria-pressed="${sport === state.sport}" class="h-12 px-3 rounded-xl flex flex-row items-center gap-3 text-base font-semibold text-ink ${sport === state.sport ? 'bg-surface-2' : 'active:bg-surface'}">${sportMark(sport, 'w-9 h-9', 'w-6 h-6')}<span>${t(sport)}</span></button>`)
         .join('')}</div>`
    : '';
  const side = 'w-16 h-16 rounded-full flex flex-col items-center justify-center active:opacity-80 shadow-float';
  return `${menu}<div class="absolute left-0 right-0 bottom-9 flex flex-row items-center justify-center gap-11 pointer-events-none">
      <button type="button" data-sport ${act('nextSport')} aria-label="${t('changeSport', { sport: t(state.sport) })}" class="${side} ${SPORT_COLOR[state.sport].fill} pointer-events-auto">${icon(SPORT_ICON[state.sport], 'w-7 h-7')}<span class="text-xs font-semibold leading-3">${t(state.sport)}</span></button>
      <span class="relative flex pointer-events-auto"><span class="absolute -inset-2.5 rounded-full bg-me opacity-25"></span>
        <button type="button" ${act('start')} aria-label="${t(`start${state.sport}`)}" class="relative w-[88px] h-[88px] rounded-full bg-me text-on-me flex items-center justify-center active:opacity-80 shadow-float">${icon('play', 'w-11 h-11 ml-1')}</button></span>
      <button type="button" ${act('recenter')} aria-label="${t('recenter')}" class="${side} bg-bg text-ink pointer-events-auto">${icon('current-location', 'w-7 h-7')}</button>
    </div>`;
}


const visibilityNote = (vis) =>
  vis.mode === 'STEALTH' || vis.mode === 'PRIVATE' ? t(`short${vis.mode}`) : t(vis.recognise ? 'shortRecognised' : 'shortNot');
const visibilityRow = () => {
  const vis = state.usual;
  return row({ lead: rowIcon(MODE_ICON[vis.mode]), title: t(vis.mode), sub: visibilityNote(vis), tail: chevron(), on: act('sheet', 'usual') });
};

// --- Pannelli dal basso -----------------------------------------------------------

function outSheet() {
  // Prima gli amici, poi gli altri dal più vicino
  const out = [...runnersOut()].sort((a, b) => Boolean(isRecognised(b)) - Boolean(isRecognised(a)) || a.km - b.km);
  return `<h2 class="font-display font-bold text-[32px] leading-9">${t('outNow')}</h2>
    <p class="text-[15px] text-muted mt-1 mb-3">${out.length ? t('outNowHint') : t('nobodyOut')}</p>
    ${out.map((runner) => {
      const friend = isRecognised(runner) && PEOPLE[runner.who];
      const lead = friend ? face(friend, 'w-12 h-12') : sportMark(runner.sport, 'w-12 h-12', 'w-7 h-7');
      return row({ lead, title: friend ? friend.name : t(`someone${runner.sport}`), sub: `${friend ? `${t(runner.sport)}, ` : ''}${t('away', { d: near(runner.km) })}`, tail: chevron(), on: act('runner', runner.id) });
    }).join('')}`;
}

function runnerSheet(id) {
  const runner = runnerById(id);
  const friend = isRecognised(runner) && PEOPLE[runner.who];
  const sent = state.cheered[id];
  const cheer = sent
    ? button(t('cheerSent'), { iconName: 'check', disabled: true, cls: 'w-full' })
    : button(t('sendCheer'), { variant: 'cheer', iconName: 'biceps', on: act('cheer', id), cls: 'w-full' });
  return `<div class="flex flex-row items-center gap-4">
      ${friend ? face(friend, 'w-20 h-20') : sportMark(runner.sport, 'w-20 h-20', 'w-11 h-11')}
      <div class="flex-1 min-w-0"><h2 class="font-display font-bold text-[34px] leading-9">${friend ? friend.name : t(`someone${runner.sport}`)}</h2>
      <p class="text-base text-muted">${friend ? `${t(runner.sport)}, ` : ''}${t('away', { d: near(runner.km) })}</p></div>
    </div>
    <div class="flex flex-col gap-3 mt-5">${cheer}${friend ? button(t('message'), { variant: 'soft', iconName: 'message-circle', on: act('chat', friend.id), cls: 'w-full' }) : ''}</div>
    <p class="text-[15px] text-muted mt-4">${sent ? t('cheerAgain') : friend ? t('approx') : t('anonHint')}</p>`;
}

/** Cosa vedono gli altri con questa scelta: l'esempio vale più della spiegazione. */
const seenAs = (vis) => {
  const dot = sportMark(state.sport, 'w-9 h-9', 'w-5 h-5');
  const none = `<span class="w-9 h-9 rounded-full border-2 border-dashed border-faint"></span>`;
  const you = meFace('w-9 h-9');
  const onMap = vis.mode === 'PUBLIC' || vis.mode === 'FRIENDS_ONLY';
  return [
    ['seeNearby', vis.mode === 'PUBLIC' ? [dot, 'seeDot'] : [none, 'seeNothing']],
    ['seeFriends', !onMap ? [none, 'seeNothing'] : vis.recognise ? [you, 'seeYou'] : [dot, 'seeDot']],
    ['seeRecap', vis.mode === 'PRIVATE' ? [none, 'seeNothing'] : [you, 'seeYou']],
  ];
};

/** La scelta, uguale nel pannello e nel benvenuto. */
function visibilityChoice(vis) {
  const onMap = vis.mode === 'PUBLIC' || vis.mode === 'FRIENDS_ONLY';
  return `<div><div class="flex flex-row rounded-card bg-surface p-3 mb-4">${seenAs(vis)
      .map(([who, [figure, what]]) => `<div class="flex-1 min-w-0 flex flex-col items-center gap-1.5">${figure}<span class="text-[15px] font-semibold">${t(what)}</span><span class="text-[13px] text-muted text-center">${t(who)}</span></div>`)
      .join('')}</div>
    ${['PUBLIC', 'FRIENDS_ONLY', 'STEALTH', 'PRIVATE']
      .map((mode) => row({ lead: rowIcon(MODE_ICON[mode], mode === vis.mode ? 'text-me-ink' : 'text-muted'), title: t(mode), sub: t(`vis${mode}`), on: act('mode', mode), label: `aria-pressed="${mode === vis.mode}"`,
        tail: checkMark(mode === vis.mode) }))
      .join('')}
    <div class="border-t border-border mt-2 pt-2">${row({ lead: rowIcon('user-check', onMap ? 'text-ink' : 'text-faint'), title: t('recognise'), sub: t(!onMap ? 'recogniseNa' : vis.recognise ? 'recogniseOn' : 'recogniseOff'), tone: onMap ? 'text-ink' : 'text-muted', tail: toggle(onMap && vis.recognise), on: onMap ? act('recognise') : undefined, label: `aria-pressed="${onMap && vis.recognise}"` })}</div></div>`;
}
const visibilitySheet = (kind) => `<h2 class="font-display font-bold text-[32px] leading-9">${t('visTitle')}</h2>
    <p class="text-[15px] text-muted mt-1 mb-4">${t(kind === 'visibility' ? 'visOnce' : 'visDefault')}</p>
    ${visibilityChoice(state.draft)}${button(t('use'), { on: act('saveVisibility', kind), cls: 'w-full mt-3' })}`;

// Domande prima di qualcosa che non si annulla: dicono cosa succede, non "sei sicuro?"
const CONFIRMS = {
  removeFriend: (id) => [t('removeTitle', { name: PEOPLE[id].name }), t('removeText'), t('removeFriend')],
  block: (id) => [t('blockTitle', { name: PEOPLE[id].name }), t('blockText', { name: PEOPLE[id].name }), t('block')],
  deleteActivities: (id) => [id || state.picked.length === 1 ? t('deleteOne') : t('deleteMany', { n: state.picked.length }), t('deleteText'), t('delete')],
};
function confirmSheet(value) {
  const [kind, id] = value.split(':');
  const [title, text, go] = CONFIRMS[kind](id);
  return `<h2 class="font-display font-bold text-[32px] leading-9">${title}</h2><p class="text-base text-muted mt-2">${text}</p>
    <div class="flex flex-col gap-2 mt-5">${button(go, { variant: 'danger', on: act(kind, id || undefined), cls: 'w-full' })}${button(t('cancel'), { variant: 'plain', on: act('closeSheet'), cls: 'w-full' })}</div>`;
}
const friendMenuSheet = (id) => `${row({ lead: rowIcon('user-minus'), title: t('removeFriend'), on: act('confirm', `removeFriend:${id}`) })}
    ${row({ lead: rowIcon('ban', 'text-negative-ink'), title: t('block'), tone: 'text-negative-ink', on: act('confirm', `block:${id}`) })}`;
const activityMenuSheet = (id) => `${state.archived.includes(id)
    ? row({ lead: rowIcon('arrow-back-up'), title: t('restore'), on: act('restore', id) })
    : row({ lead: rowIcon('archive'), title: t('archive'), on: act('archive', id) })}
    ${row({ lead: rowIcon('trash', 'text-negative-ink'), title: t('delete'), tone: 'text-negative-ink', on: act('confirm', `deleteActivities:${id}`) })}`;

function badgeSheet(id) {
  const badge = BADGES.find((b) => b.id === id);
  const progress = BADGE_PROGRESS[id];
  return `<div class="flex flex-col items-center pb-2">${badgeSign(badge, 'lg')}
    <h2 class="font-display font-bold text-[36px] leading-10 text-center">${pick(badge.name)}</h2>
    <p class="text-base text-muted text-center mt-1">${pick(badge.how)}</p></div>
    ${isEarned(id)
      ? `<p class="text-base font-semibold text-center mt-3">${t('earnedOn', { day: dayInline(progress.earned || 0) })}</p>`
      : `<div class="flex flex-col gap-2 mt-3">${progressBar(progressOf(id), progress.of || 1)}<p class="text-base font-semibold text-center">${t('progress', { n: progressOf(id), t: progress.of || 1 })}</p></div>`}`;
}

// --- Partenza e attività in corso -------------------------------------------------------

function countdownScreen() {
  const go = state.count === 0;
  return {
    status: go ? 'dark' : 'light',
    html: `<button type="button" ${act('cancelStart')} class="flex-1 flex flex-col items-center justify-center pt-safe pb-safe ${go ? 'bg-people text-on-people' : 'bg-me text-on-me'}">
      ${go
        ? `${logo('w-52 h-[156px] pop', { me: '#2340E8', other: '#2A0710' })}<span class="font-display font-bold text-[96px] leading-none pop">${t('weRun')}</span>`
        : `<span class="font-display font-bold text-[320px] leading-none tabular-nums pop">${state.count}</span><span class="text-base font-medium text-on-me-dim">${t('tapToCancel')}</span>`}
    </button>`,
  };
}

/** Il blocco colorato dice lo stato anche con la coda dell'occhio: blu registra, grigio è in pausa. */
function liveScreen() {
  const { live } = state;
  const vis = state.once || state.usual;
  const around = runnersOut();
  const field = live.paused ? 'bg-pause text-on-me' : 'bg-me text-on-me';
  const dim = 'text-on-me-dim';
  const isRide = state.sport === 'CYCLING';
  return {
    status: 'light',
    html: `<section class="${field} pt-safe px-5 pb-5 rounded-b-sheet flex flex-col relative z-10">
        <div class="h-12 flex flex-row items-center justify-between">
          <span class="flex flex-row items-center gap-2 text-base font-semibold">${live.paused ? icon('player-pause') : sportMark(state.sport, 'w-9 h-9', 'w-6 h-6')}<span>${t(live.paused ? 'paused' : state.sport)}</span></span>
          <button type="button" ${act('toast', 'visLocked')} class="h-11 flex flex-row items-center gap-1.5 text-[15px] font-medium ${dim} active:opacity-70">${icon(MODE_ICON[vis.mode], 'w-5 h-5')}<span>${t(vis.mode)}</span></button>
        </div>
        <div class="flex flex-row items-end gap-2"><span id="live-distance" class="font-display font-bold tabular-nums leading-[0.85] ${live.mapOpen ? 'text-[72px]' : 'text-[132px]'}">${liveDistance(live.km)}</span><span class="font-display font-semibold text-3xl">${t(isMi() ? 'mi' : 'km')}</span></div>
        <div class="flex flex-row gap-4 mt-4">
          <div class="flex-[5] flex flex-col"><span id="live-time" class="font-display font-semibold tabular-nums leading-none ${live.mapOpen ? 'text-4xl' : 'text-6xl'}">${clock(live.sec)}</span><span class="text-base ${dim}">${t('time')}</span></div>
          <div class="flex-[4] flex flex-col"><span id="live-pace" class="font-display font-semibold tabular-nums leading-none ${live.mapOpen ? 'text-4xl' : 'text-6xl'}">${isRide ? speedOf(live.km, live.sec) : paceOf(live.km, live.sec)}</span><span class="text-base ${dim}">${isRide ? `${t('speed')}, ${unitSpeed()}` : `${t('pace')}, ${unitPace()}`}</span></div>
        </div>
      </section>
      <div class="flex-1 min-h-0 relative overflow-hidden bg-map-land -mt-6">
        <div data-world="live" class="absolute w-[780px] h-[1200px]" style="left:50%;top:60%;transform-origin:0 0">
          ${mapWorld()}${mapPeople(around, routeLine())}
        </div>
        <div class="absolute left-4 right-4 top-10 flex flex-row justify-between items-start">
          ${around.length ? `<button type="button" ${act('sheet', 'out')} class="h-11 px-4 rounded-full bg-people text-on-people text-base font-semibold active:opacity-80">${t('nearYou', { n: around.length })}</button>` : '<span></span>'}
          <span class="flex flex-row gap-2">${live.cheers ? `<span class="h-11 px-4 rounded-full bg-cheer text-on-cheer flex flex-row items-center gap-1.5 text-base font-bold ${live.fresh ? 'pop' : ''}">${icon('biceps', 'w-5 h-5', 2.4)}<span>${live.cheers}</span></span>` : ''}
          ${iconButton(live.mapOpen ? 'chevron-down' : 'map-2', t(live.mapOpen ? 'smallerMap' : 'biggerMap'), act('liveMap'), 'bg-bg text-ink shadow-float')}</span>
        </div>
        ${state.noGps ? `<button type="button" ${act('gpsBack')} class="absolute left-4 right-4 bottom-10 p-4 rounded-card bg-negative text-on-negative text-left active:opacity-80"><span class="block text-base font-semibold">${t('notRecording')}</span><span class="block text-[15px]">${t('notRecordingHint')}</span></button>` : ''}
      </div>
      <section class="bg-bg rounded-t-sheet -mt-6 relative px-4 pt-4 pb-safe">
        ${live.paused
          ? `<p class="text-[15px] text-muted text-center pb-3">${t('pausedHint')}</p><div class="flex flex-row gap-3 pb-4">
              <button type="button" data-hold class="flex-1 h-[72px] rounded-full bg-surface-2 text-ink relative overflow-hidden flex items-center justify-center"><span data-hold-fill class="absolute left-0 top-0 bottom-0 bg-people" style="width:0%"></span><span class="relative text-base leading-5 font-semibold text-center px-3">${t('holdFinish')}</span></button>
              ${button(t('resume'), { size: 'xl', iconName: 'play', on: act('resume'), cls: 'flex-1' })}</div>`
          : `<div class="pb-4">${button(t('pause'), { variant: 'ink', size: 'xl', iconName: 'player-pause', on: act('pause'), cls: 'w-full' })}</div>`}
      </section>`,
  };
}

// --- Riepilogo: lo stesso subito dopo l'attività e più tardi, dall'elenco -------------------------

/** Con chi ho corso: [persona, minuti], prima chi è rimasto di più. È l'ordine che manda già il server. */
const companions = (a) => (a.who ? [[a.who, a.min], ...(a.also || [])] : []).filter(([id]) => !state.blocked.includes(id)).map(([id, min]) => [PEOPLE[id], min]);
const outingsWith = (id) => ACTIVITIES.map((a) => [a, companions(a).find(([person]) => person.id === id)?.[1]]).filter(([, min]) => min);
/** "Aiko", "Aiko e Ben", "Aiko, Ben e Zoe", "Aiko, Ben e altre 6 persone". */
const joinNames = (people, max = 3) => {
  const names = people.map(([person]) => person.name);
  if (names.length === 1) return names[0];
  if (names.length <= max) return t('namesAnd', { a: names.slice(0, -1).join(', '), b: names.at(-1) });
  const shown = names.slice(0, max - 1);
  return t(names.length - shown.length === 1 ? 'namesMore1' : 'namesMore', { a: shown.join(', '), n: names.length - shown.length });
};

/** I percorsi che si avvicinano e proseguono insieme: al massimo tre, chi è rimasto di più si unisce prima. */
const togetherLines = (people) => {
  const shown = people.slice(0, 3);
  const size = shown.length === 1 ? 'w-[84px] h-[84px]' : 'w-[72px] h-[72px]';
  const line = (_, i) => { const [y, x] = [53 - i * 14, 140 + i * 45]; return `<path d="M-10 ${y - 41}C${x - 70} ${y - 41} ${x - 70} ${y} ${x} ${y}H330" fill="none" stroke="#2A0710" stroke-width="10"/>`; };
  return `<div class="relative h-[120px] -mx-5">
    <svg viewBox="0 0 390 120" class="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden="true">
      ${shown.map(line).join('')}<path d="M-10 110C70 110 70 67 140 67H330" fill="none" stroke="#2340E8" stroke-width="10"/>
    </svg>
    <div class="absolute right-5 top-0 bottom-0 flex flex-row items-center">${shown.map(([person], i) => face(person, size, `border-4 border-people ${i ? '-ml-6' : ''}`)).join('')}${meFace(size, 'border-4 border-people -ml-6')}</div>
  </div>`;
};

/** Una riga per persona, ognuna con la sua azione. `pink`: sul fondo rosa del riepilogo. */
const companionRow = ([person, min], pink) => {
  const { id, name } = person;
  const main = pink ? 'onPeople' : 'people';
  const label = (text) => `aria-label="${text}"`;
  let action = button(t('add'), { variant: main, size: 'sm', iconName: 'user-plus', on: `${act('askFriend', id)} ${label(t('addFriend', { name }))}` });
  if (state.friends.includes(id)) action = iconButton('message-circle', `${t('message')}, ${name}`, act('chat', id), pink ? 'bg-on-people text-white' : 'bg-surface-2 text-ink');
  else if (state.requests.includes(id)) action = button(t('accept'), { variant: main, size: 'sm', on: `${act('accept', id)} ${label(t('acceptFriend', { name }))}` });
  else if (state.requested.includes(id)) action = `<span class="h-11 px-2 flex flex-row items-center gap-1.5 text-[15px] font-semibold">${icon('check', 'w-5 h-5')}${t('sent')}</span>`;
  return `<div class="flex flex-row items-center gap-3 min-h-16">${face(person, 'w-12 h-12')}<div class="flex-1 min-w-0"><p class="text-[17px] font-semibold">${name}</p><p class="text-[15px] ${pink ? '' : 'text-muted'}">${t('minTogether', { n: min })}</p></div>${action}</div>`;
};
/** Nel riepilogo se ne vedono tre; se è un gruppo il resto si apre in un pannello. */
const companionList = (people) => `<div class="flex flex-col">${people.slice(0, 3).map((p) => companionRow(p, true)).join('')}
    ${people.length > 3 ? button(t('seeAll', { n: people.length }), { variant: 'plain', on: act('sheet', 'companions'), cls: 'w-full mt-1' }) : ''}</div>`;
const recapPeople = ({ id, history }) => {
  const activity = activityById(id);
  if (history || ['together', 'interrupted'].includes(state.recap)) return companions(activity);
  if (state.recap === 'group') return GROUP.map(([who, min]) => [PEOPLE[who], min]);
  return state.recap === 'one' ? companions(activity).slice(0, 1) : [];
};
const companionsSheet = () => {
  const route = currentRoute();
  return `<h2 class="font-display font-bold text-[32px] leading-9 pb-2">${t(sportWord(activityById(route.id).sport))}</h2>${recapPeople(route).map((p) => companionRow(p)).join('')}`;
};

function friendAction(person) {
  if (state.friends.includes(person.id)) return button(t('message'), { variant: 'onPeople', iconName: 'message-circle', on: act('chat', person.id), cls: 'w-full' });
  if (state.requests.includes(person.id)) return button(t('acceptFriend', { name: person.name }), { variant: 'onPeople', iconName: 'user-check', on: act('accept', person.id), cls: 'w-full' });
  if (state.requested.includes(person.id)) {
    return `<div class="min-h-14 flex flex-row items-center gap-3">${icon('check')}<p class="flex-1 text-base"><span class="font-semibold">${t('requestSent')}.</span> ${t('requestSentHint', { name: person.name })}</p></div>`;
  }
  return button(t('addFriend', { name: person.name }), { variant: 'onPeople', iconName: 'user-plus', on: act('askFriend', person.id), cls: 'w-full' });
}

function recapScreen({ id, history }) {
  const activity = activityById(id);
  const scene = history ? 'together' : state.recap;
  const people = recapPeople({ id, history });
  const person = people[0]?.[0];
  const isRide = activity.sport === 'CYCLING';
  const nav = history
    ? iconButton('chevron-left', t('back'), act('back'), '-ml-3')
    : '';
  const head = `<div class="h-12 flex flex-row items-center gap-1">${nav}${sportMark(activity.sport, 'w-9 h-9', 'w-6 h-6')}<span class="flex-1 text-base font-medium pl-1">${dayLabel(activity.ago)}, ${activity.at}</span>${history ? iconButton('dots', t('more'), act('activityMenu', id), '-mr-3') : ''}</div>`;
  const stopped = scene === 'interrupted' ? notice('alert-triangle', t('interrupted', { t: endTime(activity) }), t('interruptedText')) : '';

  const hero = person
    ? `<section class="bg-people text-on-people pt-safe px-5 pb-5 rounded-b-sheet flex flex-col">${head}
        <p class="font-display font-semibold text-3xl leading-none mt-2">${t(sportWord(activity.sport))}</p>
        <h1 class="font-display font-bold ${people.length === 1 ? 'text-[96px] leading-[0.9]' : 'text-[56px] leading-[56px]'}">${joinNames(people)}</h1>
        ${togetherLines(people)}
        ${people.length === 1 ? `<p class="text-lg font-semibold mt-1 mb-4">${t('minSide', { n: people[0][1] })}</p>${friendAction(person)}` : companionList(people)}</section>`
    : `<section class="bg-me text-on-me pt-safe px-5 pb-6 rounded-b-sheet flex flex-col">${head}
        <h1 class="font-display font-bold text-[56px] leading-[0.95] mt-3">${scene === 'waiting' ? t('waitingTitle') : t('soloTitle', { name: ME.name })}</h1>
        <p class="text-lg mt-3">${t(scene === 'waiting' ? 'waitingText' : 'soloText')}</p>
        ${scene === 'waiting' ? button(t('tryNow'), { variant: 'onColor', iconName: 'cloud-upload', on: act('toast', 'retrying'), cls: 'w-full mt-5' }) : ''}</section>`;

  const unlocked = !history && person ? BADGES.find((b) => b.id === 'side-by-side') : null;
  const badge = unlocked
    ? `<button type="button" ${act('badge', unlocked.id)} class="w-full flex flex-row items-center gap-3 rounded-card bg-surface p-3 pr-4 text-left active:bg-surface-2">${badgeSign(unlocked, 'sm')}<span class="flex-1 min-w-0 flex flex-col"><span class="text-[15px] text-muted">${t('newBadge')}</span><span class="font-display font-bold text-2xl leading-7">${pick(unlocked.name)}</span></span>${chevron()}</button>`
    : '';
  const showSocial = scene !== 'waiting';
  const met = { alone: 0, one: 1, group: GROUP.length + 2 }[scene] ?? activity.met;
  const cheers = activity.cheers;
  const social = showSocial
    ? `<div class="flex flex-row gap-3">
        <div class="flex-1 rounded-card bg-people-soft p-4 flex flex-col"><span class="font-display font-bold text-5xl leading-none text-people-ink">${met}</span><span class="text-[15px] mt-1">${t(met === 1 ? 'met1' : 'met')}</span></div>
        <div class="flex-1 rounded-card bg-cheer-soft p-4 flex flex-col"><span class="font-display font-bold text-5xl leading-none text-cheer-ink">${cheers}</span><span class="text-[15px] mt-1">${t(cheers === 1 ? 'cheersGot1' : 'cheersGot')}</span></div></div>`
    : '';
  const numbers = `<div class="flex flex-col gap-4">${sectionTitle(t('yourNumbers'))}
      <div class="flex flex-row gap-4">${stat(distValue(activity.km), t('distance'), t(isMi() ? 'mi' : 'km'))}${stat(clock(activity.sec), t('time'))}</div>
      <div class="flex flex-row gap-4">${isRide
        ? `${stat(speedOf(activity.km, activity.sec), t('avgSpeed'), unitSpeed())}<div class="flex-1"></div>`
        : `${stat(paceOf(activity.km, activity.sec), t('avgPace'), unitPace())}${stat(speedOf(activity.km, activity.sec), t('avgSpeed'), unitSpeed())}`}</div></div>`;
  const route = `<div class="flex flex-col gap-3">${sectionTitle(t('yourRoute'))}
      <div class="relative h-60 rounded-card overflow-hidden bg-map-land">${activity.id === 'a1'
        ? `<div class="absolute w-[780px] h-[1200px]" style="left:50%;top:50%;transform:translate(-490px,-640px) scale(.48);transform-origin:490px 640px">${mapWorld()}${routeLine(14)}</div>`
        : `<div class="absolute inset-0 flex items-center justify-center">${routeThumb(activity, 'w-52 h-52')}</div>`}</div></div>`;
  const shown = !state.hidden.includes(activity.id);
  const share = scene === 'waiting' ? '' : row({ lead: rowIcon(shown ? 'eye' : 'eye-off'), title: t('onProfile'), sub: t('onProfileHint'), tail: toggle(shown), on: act('onProfile', activity.id), label: `aria-pressed="${shown}"` });

  return {
    status: person ? 'dark' : 'light',
    html: `${scroller(`recap-${id}`, `${hero}<div class="px-5 pt-5 pb-6 flex flex-col gap-6">${stopped}${badge}${social}${numbers}${route}${share}</div>`)}
      ${history ? '' : `<div class="px-4 pt-3 pb-safe bg-bg border-t border-border"><div class="pb-3">${button(t('done'), { on: act('finishRecap'), cls: 'w-full' })}</div></div>`}`,
  };
}

// --- Attività ---------------------------------------------------------------------------------

/** Un tocco apre l'attività; tenendo premuto, o con "Seleziona", si scelgono più attività. */
const activityRow = (a) => {
  const people = companions(a);
  const person = people[0]?.[0];
  const others = people.length - 1;
  const picking = state.picked !== null;
  const picked = picking && state.picked.includes(a.id);
  const on = picking ? `${act('pick', a.id)} aria-pressed="${picked}"` : `${act('activity', a.id)} data-select="${a.id}"`;
  return `<button type="button" ${on} class="w-full flex flex-row items-center gap-4 py-3 text-left active:opacity-60">
      <span class="w-[72px] h-[72px] rounded-card ${picked ? 'bg-me-soft' : 'bg-surface'} flex items-center justify-center shrink-0">${routeThumb(a, 'w-14 h-14')}</span>
      <span class="flex-1 min-w-0 flex flex-col"><span class="flex flex-row items-center gap-1.5 text-[15px] text-muted">${sportMark(a.sport)}<span>${dayLabel(a.ago)}</span>${state.hidden.includes(a.id) ? `<span role="img" aria-label="${t('hiddenLabel')}" class="flex">${icon('eye-off', 'w-5 h-5')}</span>` : ''}</span>
        <span class="font-display font-semibold ${calmer('text-[30px] leading-8', 'text-2xl leading-7')} tabular-nums">${dist(a.km)}</span>
        <span class="text-[15px] ${person ? 'text-people-ink font-medium' : 'text-muted'}">${person ? t('withName', { name: joinNames(people, 2) }) : t('onYourOwn')}</span></span>
      ${picking ? checkMark(picked) : person ? `<span class="flex flex-row shrink-0">${face(person, 'w-12 h-12')}${others ? `<span class="w-7 h-7 -ml-4 self-end rounded-full border-2 border-bg bg-people text-on-people flex items-center justify-center text-[13px] font-bold">+${others}</span>` : ''}</span>` : ''}</button>`;
};
/** In selezione il titolo diventa il conto di quante, e la barra in fondo le azioni. */
const pickHeader = (list) => {
  const n = state.picked.length;
  return `<header class="pt-safe px-3 flex flex-row items-center gap-1">${iconButton('x', t('cancel'), act('stopPicking'), 'text-ink')}
      <h1 class="flex-1 font-display font-bold ${calmer('text-[28px]', 'text-2xl')} leading-[56px]">${n === 1 ? t('selected1') : t('selected', { n })}</h1>
      ${button(t(n && n === list.length ? 'selectNone' : 'selectAll'), { variant: 'plain', size: 'sm', on: act('pickAll') })}</header>`;
};
const pickBar = (archive) => {
  const shown = state.picked.filter((id) => !state.hidden.includes(id)).length;
  const hide = shown * 2 >= state.picked.length;
  return actionBar([
    [hide ? 'eye-off' : 'eye', t(hide ? 'hide' : 'show'), act('showPicked', hide ? 'no' : 'yes')],
    archive ? ['arrow-back-up', t('restore'), act('restore')] : ['archive', t('archive'), act('archive')],
    ['trash', t('delete'), act('confirm', 'deleteActivities:'), 'text-negative-ink'],
  ]);
};
/** Quelle sullo schermo: l'elenco con il suo filtro, oppure l'archivio. */
const listedActivities = () =>
  currentRoute().name === 'archive'
    ? myActivities().filter((a) => state.archived.includes(a.id))
    : myActivities().filter((a) => !state.archived.includes(a.id) && (state.filter === 'ALL' || a.sport === state.filter));

const selectButton = () =>
  `<button type="button" ${act('select')} class="h-11 pl-4 text-[15px] font-semibold text-me-ink active:opacity-60">${t('select')}</button>`;

function activitiesScreen() {
  const list = listedActivities();
  const picking = state.picked !== null;
  const inArchive = myActivities().filter((a) => state.archived.includes(a.id)).length;
  const archiveRow = inArchive && !picking ? `<div class="border-t border-border mt-2 pt-1">${row({ lead: rowIcon('archive', 'text-muted'), title: t('archiveTitle'), tail: `<span class="text-base text-muted">${inArchive}</span>${chevron()}`, on: act('open', 'archive') })}</div>` : '';
  const summary = picking ? '' : `<div class="flex flex-row items-center justify-between h-11"><p class="text-[15px] text-muted">${totals(list)}</p>${selectButton()}</div>`;
  const content = myActivities().length
    ? `<div class="flex flex-row gap-2 px-5 pb-1 shrink-0 overflow-x-auto no-scrollbar">${['ALL', 'RUNNING', 'CYCLING', 'TRAIL'].map((f) => chip(t(f === 'ALL' ? 'all' : f), state.filter === f, act('filter', f), f === 'ALL' ? null : f)).join('')}</div>
       ${scroller('activities', `${list.length ? `${summary}${list.map(activityRow).join('')}` : `<p class="text-base text-muted py-6">${t('noneOfSport')}</p>`}${archiveRow}`, 'px-5 pb-4')}`
    : emptyState('route-2', t('noActivities'), t('noActivitiesText'), button(t('goToMap'), { on: act('tab', 'map') }));
  return { tabs: !picking, status: 'ink', html: `${picking ? pickHeader(list) : topBar(t('tabActivities'))}${content}${picking ? pickBar() : ''}` };
}

function archiveScreen() {
  const list = listedActivities();
  const picking = state.picked !== null;
  const summary = picking ? '' : `<div class="flex flex-row items-center justify-between gap-3 pb-1"><p class="flex-1 text-[15px] text-muted">${t(list.length ? 'archiveText' : 'archiveEmpty')}</p>${list.length ? selectButton() : ''}</div>`;
  return {
    status: 'ink',
    html: `${picking ? pickHeader(list) : stackHeader(t('archiveTitle'))}${scroller('archive', `${summary}${list.map(activityRow).join('')}`, 'px-5 pb-4')}${picking ? pickBar(true) : ''}`,
  };
}

// --- Persone e chat ------------------------------------------------------------------------------

const lastMessage = (id) => state.chats[id].msgs.at(-1);
const messageText = (m) => (Array.isArray(m.text) ? pick(m.text) : m.text);
const runnerOf = (id) => runnersOut().find((r) => r.who === id && isRecognised(r));

function peopleScreen() {
  if (state.account === 'new') {
    return { tabs: true, status: 'ink', html: `${topBar(t('tabPeople'))}${emptyState('users', t('noFriends'), t('noFriendsText'), button(t('goToMap'), { on: act('tab', 'map') }))}` };
  }
  const request = state.requests
    .map((id) => {
      const person = PEOPLE[id];
      const [[run, min]] = outingsWith(id);
      return `<div class="rounded-card bg-people-soft p-4 flex flex-col gap-4 mb-5"><div class="flex flex-row items-center gap-3">${face(person, 'w-14 h-14')}<div class="flex-1 min-w-0"><p class="text-[17px] font-semibold">${t('wantsFriend', { name: person.name })}</p><p class="text-[15px]">${t('ranTogetherOn', { n: min, day: dayInline(run.ago) })}</p></div></div>
        <div class="flex flex-row gap-3">${button(t('accept'), { variant: 'people', size: 'sm', on: act('accept', id), cls: 'flex-1' })}${button(t('ignore'), { variant: 'plain', size: 'sm', on: act('ignore', id), cls: 'flex-1' })}</div></div>`;
    })
    .join('');
  const friends = [...state.friends].sort((a, b) => {
    const age = (id) => { const m = lastMessage(id); return m ? m.ago * 1440 - Number(m.at.slice(0, 2)) * 60 - Number(m.at.slice(3)) : Infinity; };
    return age(a) - age(b) || 0;
  });
  const item = (id) => {
    const person = PEOPLE[id];
    const message = lastMessage(id);
    const { unread } = state.chats[id];
    const running = runnerOf(id);
    const preview = message ? esc(message.me ? t('you', { text: messageText(message) }) : messageText(message)) : t('sayHi');
    return `<div class="w-full flex flex-row items-center gap-3 py-2.5">
      <button type="button" ${act('friend', id)} aria-label="${t('profileOf', { name: person.name })}" class="flex shrink-0 active:opacity-60">${face(person, 'w-14 h-14', running ? `border-[3px] ${SPORT_COLOR[running.sport].ring}` : '')}${running ? `<span class="-ml-5 self-end">${sportMark(running.sport, 'w-7 h-7 border-2 border-bg', 'w-4 h-4')}</span>` : ''}</button>
      <button type="button" ${act('chat', id)} class="flex-1 min-w-0 min-h-14 flex flex-col justify-center text-left active:opacity-60"><span class="flex flex-row items-baseline justify-between gap-2"><span class="text-[17px] font-semibold">${person.name}</span>${message ? `<span class="text-[13px] ${unread ? 'text-people-ink font-semibold' : 'text-muted'}">${message.ago === 0 ? message.at : dayLabel(message.ago)}</span>` : ''}</span>
        <span class="flex flex-row items-center gap-2"><span class="flex-1 min-w-0 truncate text-[15px] ${unread ? 'text-ink font-medium' : 'text-muted'}">${preview}</span>${unread ? bubble(unread) : ''}</span></button></div>`;
  };
  return { tabs: true, status: 'ink', html: `${topBar(t('tabPeople'))}${scroller('people', `${request}${sectionTitle(t('friendsChats'))}<div class="pt-1">${friends.map(item).join('')}</div>`, 'px-5 pt-2 pb-4')}` };
}

function chatScreen({ id }) {
  const person = PEOPLE[id];
  const { msgs } = state.chats[id];
  const running = runnerOf(id);
  const presence = running ? t(running.sport === 'CYCLING' ? 'ridingNow' : 'runningNow') : id === 'mia' ? t('online') : t('lastSeen', { t: '08:15' });
  const list = msgs
    .map((m, i) => {
      const previous = msgs[i - 1];
      const day = !previous || previous.ago !== m.ago ? `<div class="self-center my-3 px-3 h-7 rounded-full bg-surface text-muted text-[13px] font-medium flex items-center">${dayLabel(m.ago)}</div>` : '';
      const first = day || !previous || !previous.me !== !m.me;
      const shape = m.me ? `self-end bg-me text-on-me ${first ? 'rounded-tr-md' : ''}` : `self-start bg-surface-2 text-ink ${first ? 'rounded-tl-md' : ''}`;
      return `${day}<div class="max-w-[80%] rounded-[20px] px-3.5 py-2 flex flex-row flex-wrap items-end justify-end gap-x-2 ${first ? 'mt-2' : 'mt-0.5'} ${shape}"><span class="text-base grow">${esc(messageText(m))}</span><span class="flex flex-row items-center gap-0.5 text-xs ${m.me ? 'text-on-me-dim' : 'text-muted'}">${m.at}${m.me ? icon('check', 'w-4 h-4') : ''}</span></div>`;
    })
    .join('');
  return {
    status: 'ink',
    html: `<header class="pt-safe px-3 pb-2 border-b border-border flex flex-row items-center gap-1">${iconButton('chevron-left', t('back'), act('back'), 'text-ink')}
        <button type="button" ${act('friend', id)} class="flex-1 h-14 flex flex-row items-center gap-3 text-left active:opacity-60">${face(person, 'w-11 h-11')}<span class="flex flex-col"><span class="text-[17px] font-semibold leading-5">${person.name}</span><span class="text-sm ${running ? 'text-people-ink font-medium' : 'text-muted'}">${presence}</span></span></button>
        ${running ? iconButton('map-2', t('tabMap'), act('findOnMap', running.id), 'bg-people text-on-people mr-2') : ''}</header>
      ${scroller(`chat-${id}`, `<div class="flex flex-col min-h-full justify-end px-3 py-3">${list || `<p class="text-base text-muted text-center py-8">${t('sayHi')}</p>`}</div>`)}
      <form data-chat="${id}" class="px-3 pt-2 pb-safe bg-bg"><div class="flex flex-row items-end gap-2 pb-2"><input id="chat-text" autocomplete="off" placeholder="${t('write')}" aria-label="${t('write')}" class="flex-1 min-w-0 h-12 px-4 rounded-full bg-surface-2 text-base text-ink placeholder:text-muted outline-none"><button type="submit" aria-label="${t('send')}" class="w-12 h-12 rounded-full bg-me text-on-me flex items-center justify-center active:opacity-80">${icon('send')}</button></div></form>`,
  };
}

// --- Profilo di un amico: solo quello che ha scelto di mostrare --------------------------------------

/** "Friends since Saturday", "Amici da sabato". L'amicizia nasce alla prima uscita insieme. */
const friendsSince = (id) => {
  const ago = FRIENDS.includes(id) ? Math.max(...outingsWith(id).map(([a]) => a.ago)) : 0;
  const day = dayLabel(ago);
  if (state.lang === 'it') return t('friendsSince', { day: ago < 7 ? `da ${day.toLowerCase()}` : `dal ${day}` });
  return t('friendsSince', { day: ago < 2 ? day.toLowerCase() : day });
};
const highFived = (a) => state.fives[a.id] ?? Boolean(a.mine);
const highFiveCount = (a) => a.fives + highFived(a) - Boolean(a.mine);

function friendScreen({ id }) {
  const person = PEOPLE[id];
  const running = runnerOf(id);
  const together = outingsWith(id);
  const big = calmer('text-5xl', 'text-4xl');
  const shared = FRIEND_ACTIVITIES[id];
  const item = (a) => `<div class="flex flex-row items-center gap-4 py-3">
      <span class="w-[72px] h-[72px] rounded-card bg-surface flex items-center justify-center shrink-0">${routeThumb(a, 'w-14 h-14', 'var(--c-people)')}</span>
      <span class="flex-1 min-w-0 flex flex-col"><span class="flex flex-row items-center gap-1.5 text-[15px] text-muted">${sportMark(a.sport)}<span>${dayLabel(a.ago)}</span></span>
        <span class="font-display font-semibold ${calmer('text-[30px] leading-8', 'text-2xl leading-7')} tabular-nums">${dist(a.km)}</span><span class="text-[15px] text-muted tabular-nums">${clock(a.sec)}</span></span>
      <button type="button" ${act('highFive', a.id)} aria-pressed="${highFived(a)}" aria-label="${t('highFive')}, ${highFiveCount(a)}" class="h-12 px-4 rounded-full flex flex-row items-center gap-1.5 text-base font-bold active:opacity-70 ${highFived(a) ? 'bg-cheer text-on-cheer' : 'bg-surface-2 text-ink'}">${icon('hand-stop')}<span class="tabular-nums">${highFiveCount(a)}</span></button></div>`;
  return {
    status: 'ink',
    html: scroller(`friend-${id}`, `<section class="bg-people-soft pt-safe px-5 pb-5 rounded-b-sheet flex flex-col gap-5">
        <div class="h-12 flex flex-row items-center justify-between -mx-2">${iconButton('chevron-left', t('back'), act('back'), 'text-ink')}${iconButton('dots', t('more'), act('friendMenu', id), 'text-ink')}</div>
        <div class="flex flex-row items-center gap-4">${face(person, 'w-24 h-24', running ? `border-4 ${SPORT_COLOR[running.sport].ring}` : '')}<div class="flex-1 min-w-0"><h1 class="font-display font-bold ${calmer('text-[40px] leading-10', 'text-[32px] leading-9')}">${person.full}</h1><p class="text-base">${running ? t(running.sport === 'CYCLING' ? 'ridingNow' : 'runningNow') : friendsSince(id)}</p></div></div>
        <div class="flex flex-col gap-3">${button(t('message'), { variant: 'people', iconName: 'message-circle', on: act('chat', id), cls: 'w-full' })}${running ? button(t('seeOnMap'), { variant: 'plain', iconName: 'map-2', on: act('findOnMap', running.id), cls: 'w-full' }) : ''}</div>
      </section>
      <div class="px-5 pt-6 pb-8 flex flex-col gap-6">
        <div class="flex flex-row gap-4">${stat(together.length, t(together.length === 1 ? 'outings1' : 'outings'), '', big)}${stat(together.reduce((sum, [, min]) => sum + min, 0), t('sideBySide'), '', big)}</div>
        <div>${sectionTitle(t('shares', { name: person.name }))}${shared.length
          ? `<p class="text-[15px] text-muted">${totals(shared)}</p>${shared.map(item).join('')}`
          : `<p class="text-base text-muted pt-2">${t('sharesNothing', { name: person.name })}</p>`}</div>
      </div>`),
  };
}

// --- Profilo e badge ---------------------------------------------------------------------------------

function profileScreen() {
  const active = state.account === 'active';
  const km = myActivities().reduce((sum, a) => sum + a.km, 0);
  const earned = BADGES.filter((b) => isEarned(b.id));
  const big = calmer('text-5xl', 'text-4xl');
  const shown = [...earned, ...BADGES.filter((b) => !isEarned(b.id))].slice(0, 4);
  return {
    status: 'ink',
    html: `${stackHeader('')}${scroller('profile', `
      <div class="flex flex-row items-center gap-4">${meFace('w-24 h-24')}<div class="flex-1 min-w-0"><h1 class="font-display font-bold ${calmer('text-[40px] leading-10', 'text-[32px] leading-9')}">${ME.full}</h1><button type="button" ${act('open', 'editProfile')} class="h-11 text-base font-semibold text-me-ink active:opacity-60">${t('editProfile')}</button></div></div>
      <div class="flex flex-row gap-4 py-5">${stat(myActivities().length, t('statActivities'), '', big)}${stat(distValue(km, 0), t(isMi() ? 'mi' : 'km'), '', big)}${stat(active ? state.friends.length : 0, t('statFriends'), '', big)}</div>
      <button type="button" ${act('open', 'badges')} class="w-full rounded-card bg-surface p-4 text-left active:bg-surface-2 flex flex-col gap-2"><span class="flex flex-row items-center justify-between"><span class="font-display font-semibold text-2xl">${t('badges')}</span><span class="flex flex-row items-center gap-1 text-[15px] text-muted">${t('badgesCount', { n: earned.length, t: BADGES.length })}${chevron()}</span></span>
        <span class="flex flex-row justify-between">${shown.map((b) => badgeSign(b, 'sm')).join('')}</span></button>
      <div class="pt-6 flex flex-col ${calmer('', 'gap-2')}">${sectionTitle(t('visTitle'))}${group(visibilityRow())}</div>
      <div class="pt-4 flex flex-col gap-3">${sectionTitle(t('appearance'))}${segmented([['system', t('themeSystem')], ['light', t('themeLight')], ['dark', t('themeDark')]], state.theme, 'theme')}
        <p class="text-base font-medium pt-1">${t('language')}</p>${segmented([['en', 'English'], ['it', 'Italiano']], state.lang, 'lang')}
        <p class="text-base font-medium pt-1">${t('units')}</p>${segmented([['km', 'km'], ['mi', 'mi']], state.units, 'units')}</div>
      <div class="pt-5">
        ${group(`${row({ lead: rowIcon('bell'), title: t('notifications'), sub: t('notificationsHint'), tail: chevron(), on: act('open', 'notifications') })}
        ${row({ lead: rowIcon('shield-check'), title: t('security'), tail: chevron(), on: act('open', 'security') })}
        ${row({ lead: rowIcon('file-text'), title: t('privacyPolicy'), tail: chevron(), on: act('toast', 'opensBrowser') })}
        ${row({ lead: rowIcon('logout'), title: t('logOut'), on: act('logout') })}
        ${row({ lead: rowIcon('trash', 'text-negative-ink'), title: t('deleteAccount'), tone: 'text-negative-ink', on: act('flow', 'deleteAccount') })}`)}
        <div class="phone-only pt-5">${segmented([['bold', t('toneBold')], ['calm', t('toneCalm')]], state.tone, 'tone')}${row({ lead: rowIcon('settings', 'text-muted'), title: t('mockupOptions'), tone: 'text-muted', tail: chevron(), on: act('panel') })}</div></div>`, 'px-5 pb-8')}`,
  };
}

function badgesScreen() {
  const earned = BADGES.filter((b) => isEarned(b.id)).length;
  const groups = ['Together', 'Cheers', 'Out'].map((group) => `<section class="pt-4">${sectionTitle(t(`group${group}`))}
    <div class="flex flex-row flex-wrap pt-1">${BADGES.filter((b) => b.group === group)
      .map((b) => {
        const progress = BADGE_PROGRESS[b.id];
        return `<button type="button" ${act('badge', b.id)} class="basis-1/2 flex flex-col items-center py-3 active:opacity-60">${badgeSign(b)}<span class="text-base font-semibold text-center mt-1">${pick(b.name)}</span><span class="text-sm text-muted">${isEarned(b.id) ? dayLabel(progress.earned || 0) : t('progress', { n: progressOf(b.id), t: progress.of || 1 })}</span></button>`;
      })
      .join('')}</div></section>`);
  return { status: 'ink', html: `${stackHeader(t('badges'), `<span class="pr-3 text-base text-muted">${t('badgesCount', { n: earned, t: BADGES.length })}</span>`)}${scroller('badges', groups.join(''), 'px-5 pb-8')}` };
}

const SCREENS = {
  login: loginScreen, map: mapScreen, activities: activitiesScreen, people: peopleScreen, countdown: countdownScreen,
  live: liveScreen, recap: recapScreen, archive: archiveScreen, chat: chatScreen, friend: friendScreen,
  profile: profileScreen, badges: badgesScreen,
};
const SHEETS = { out: outSheet, runner: runnerSheet, visibility: () => visibilitySheet('visibility'), usual: () => visibilitySheet('usual'), badge: badgeSheet, companions: companionsSheet, confirm: confirmSheet, friendMenu: friendMenuSheet, activityMenu: activityMenuSheet };
