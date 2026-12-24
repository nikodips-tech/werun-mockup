// Entrare, il benvenuto e le impostazioni dell'account. Stesse regole di screens.js.

// --- Percorsi a passi ----------------------------------------------------------------

/**
 * Ogni passo è una schermata con poche cose da scrivere. Il codice viene per ultimo perché il server
 * lo vuole insieme ai dati; fa eccezione la password dimenticata, dove si controlla prima.
 */
const FLOWS = {
  signIn: [{ title: 'signInTitle', fields: ['email', 'password'], go: 'logIn', links: [['reset', 'forgot'], ['signUp', 'createAccount']] }],
  signUp: [{ title: 'signUpTitle', text: 'signUpText', fields: ['email', 'newPassword'], go: 'next', links: [['signIn', 'haveAccount']] }, { code: true }],
  reset: [{ title: 'forgot', text: 'resetText', fields: ['email'], go: 'sendCode' }, { code: true }, { title: 'newPasswordTitle', fields: ['newPassword'], go: 'save' }],
  changeEmail: [{ title: 'newEmailTitle', text: 'newEmailText', fields: ['newEmail', 'password'], go: 'sendCode' }, { code: true }],
  changePassword: [{ title: 'newPasswordTitle', text: 'newPasswordText', fields: ['newPassword'], go: 'sendCode' }, { code: true }],
  // Qui il codice non basta: serve un tocco in più, perché non si torna indietro
  deleteAccount: [{ title: 'deleteAccountTitle', text: 'deleteAccountText', go: 'sendCode' }, { code: true, go: 'deleteForever' }],
};
const flowEmail = (flow) => {
  if (flow === 'changeEmail') return state.form.newEmail;
  return ['changePassword', 'deleteAccount'].includes(flow) ? ME.email : state.form.email;
};

const goneList = () => {
  const [activities, friends] = [myActivities().length, state.account === 'active' ? state.friends.length : 0];
  const items = [activities && ['route-2', t('goneActivities', { n: activities })], friends && ['users', t('goneFriends', { n: friends })], ['camera', t('goneProfile')]];
  return `<div class="rounded-card bg-surface px-4 py-2">${items.filter(Boolean).map(([name, title]) => row({ lead: rowIcon(name), title })).join('')}</div>`;
};

function flowScreen({ flow, step, expired }) {
  const { title, text, fields = [], go, code, links = [] } = FLOWS[flow][step];
  const leaving = flow === 'deleteAccount';
  const wide = (label, options) => button(label, { cls: 'w-full', ...options });
  const main = go ? wide(t(go), { variant: leaving && code ? 'danger' : leaving ? 'ink' : 'me', on: act('flowNext') }) : '';
  const body = code
    ? `${codeField()}${main}<div class="flex flex-col items-start gap-3 pt-2"><p class="text-[15px] text-muted">${t('notArrived')}</p>${button(t('resend'), { variant: 'soft', size: 'sm', on: act('toast', 'resent') })}</div>`
    : `${leaving ? goneList() : ''}${fields.map(field).join('')}<div class="pt-1">${main}</div>${leaving ? wide(t('keepAccount'), { variant: 'plain', on: act('back') }) : ''}
       ${links.length ? `<div class="flex flex-col items-center">${links.map(([to, label]) => `<button type="button" ${act('flow', to)} class="h-12 px-4 text-base font-semibold text-me-ink active:opacity-60">${t(label)}</button>`).join('')}</div>` : ''}`;
  return {
    status: 'ink',
    html: `${stackHeader('')}${scroller(`flow-${flow}-${step}`, `<div data-submit="flowNext" class="flex flex-col gap-5">
        <div><h1 class="font-display font-bold ${calmer('text-[44px] leading-[46px]', 'text-[34px] leading-9')}">${t(code ? 'codeTitle' : title)}</h1>
          ${code || text ? `<p class="text-base text-muted mt-2">${code ? t('codeText', { email: `<span class="font-semibold text-ink">${esc(flowEmail(flow) || '')}</span>` }) : t(text)}</p>` : ''}</div>
        ${expired ? notice('lock', t('sessionExpired'), t('sessionExpiredText')) : ''}${body}</div>`, 'px-5 pb-8')}`,
  };
}

// --- Benvenuto: nome, chi ti vede, posizione, notifiche ----------------------------------

const photoButton = () => `<button type="button" ${act('pickPhoto')} class="self-center flex flex-col items-center gap-3 active:opacity-70">
    ${state.photo ? face(ME, 'w-36 h-36') : `<span class="w-36 h-36 rounded-full bg-me-soft text-me-ink flex items-center justify-center">${icon('camera', 'w-14 h-14')}</span>`}
    <span class="text-base font-semibold text-me-ink">${t(state.photo ? 'changePhoto' : 'addPhoto')}</span></button>`;

/** Le tre notifiche che esistono, mostrate come arriveranno. */
const notificationSamples = () => {
  const samples = [
    [`<span class="w-11 h-11 rounded-full shrink-0 flex items-center justify-center bg-cheer text-on-cheer">${icon('biceps')}</span>`, t('gotCheer')],
    [face(PEOPLE.priya, 'w-11 h-11'), t('wantsFriend', { name: PEOPLE.priya.name })],
    [face(PEOPLE.mia, 'w-11 h-11'), `${PEOPLE.mia.name}: ${messageText(CHATS.mia.msgs.at(-1))}`],
  ];
  return `<div class="flex flex-col gap-3">${samples.map(([lead, text]) => `<div class="rounded-card bg-surface p-4 flex flex-row items-center gap-3">${lead}<p class="flex-1 min-w-0 text-base font-medium">${text}</p></div>`).join('')}</div>`;
};

const WELCOME = [
  { title: 'nameTitle', text: 'nameText', body: () => `${photoButton()}${field('name')}` },
  { title: 'visTitle', text: 'visDefault', body: () => visibilityChoice(state.draft) },
  { title: 'locationTitle', text: 'locationText', ask: 'location', body: () => `<div inert aria-hidden="true" class="relative h-72 rounded-card overflow-hidden bg-map-land pointer-events-none"><div data-world="welcome" class="absolute w-[780px] h-[1200px]" style="left:50%;top:60%;transform-origin:0 0">${mapWorld()}${mapPeople(RUNNERS)}</div></div>` },
  { title: 'notifyTitle', text: 'notifyText', ask: 'notifications', body: notificationSamples },
];
function welcomeScreen({ step }) {
  const { title, text, body } = WELCOME[step];
  const progress = `<div role="img" aria-label="${t('stepOf', { n: step + 1, t: WELCOME.length })}" class="flex-1 flex flex-row gap-1.5 px-2">${WELCOME.map((_, i) => `<span class="flex-1 h-1.5 rounded-full ${i <= step ? 'bg-me' : 'bg-surface-2'}"></span>`).join('')}</div>`;
  return {
    status: 'ink',
    html: `<header class="pt-safe px-3 h-[106px] flex flex-row items-center">${step ? iconButton('chevron-left', t('back'), act('back'), 'text-ink') : ''}${progress}</header>
      ${scroller(`welcome-${step}`, `<div data-submit="welcomeNext" class="flex flex-col gap-6"><div><h1 class="font-display font-bold ${calmer('text-[44px] leading-[46px]', 'text-[34px] leading-9')}">${t(title)}</h1><p class="text-base text-muted mt-2">${t(text)}</p></div>${body()}</div>`, 'px-5 pb-4')}
      <div class="px-5 pt-3 pb-safe"><div class="pb-3">${button(t('next'), { on: act('welcomeNext'), cls: 'w-full' })}</div></div>`,
  };
}

/** La finestra con cui il telefono chiede un permesso: la disegna il sistema, non l'app. */
const SYSTEM = {
  location: { title: 'sysLocation', text: 'sysLocationText', options: [['once', 'sysOnce'], ['while', 'sysWhile'], ['deny', 'sysDeny']] },
  notifications: { title: 'sysNotifications', text: 'sysNotificationsText', options: [['allow', 'sysAllow'], ['deny', 'sysDeny']] },
};
const systemAlert = (name) => {
  const { title, text, options } = SYSTEM[name];
  return `<div class="absolute inset-0 z-50 flex items-center justify-center px-12 bg-scrim"><div role="alertdialog" aria-modal="true" aria-label="${t(title)}" class="w-full rounded-sheet bg-bg text-ink p-5 flex flex-col gap-2 shadow-float enter-up">
      <p class="text-[17px] font-semibold leading-6">${t(title)}</p><p class="text-[15px] text-muted pb-2">${t(text)}</p>
      ${options.map(([answer, label]) => button(t(label), { variant: 'soft', size: 'sm', on: act('system', answer), cls: 'w-full' })).join('')}</div></div>`;
};

// --- Impostazioni dell'account --------------------------------------------------------------

function editProfileScreen() {
  return {
    status: 'ink',
    html: `${stackHeader(t('editProfile'))}${scroller('editProfile', `<div data-submit="saveProfile" class="flex flex-col gap-6 pt-4">${photoButton()}${field('name')}${button(t('save'), { on: act('saveProfile'), cls: 'w-full' })}</div>`, 'px-5 pb-8')}`,
  };
}

const NOTIFICATIONS = [
  ['cheers', 'biceps', 'notifyCheers', 'notifyCheersHint'],
  ['requests', 'user-plus', 'notifyRequests', 'notifyRequestsHint'],
  ['messages', 'message-circle', 'notifyMessages', 'notifyMessagesHint'],
];
function notificationsScreen() {
  const allowed = state.notifications === 'ok';
  const rows = NOTIFICATIONS.map(([id, iconName, title, sub]) => {
    const on = allowed && state.notify[id];
    return row({ lead: rowIcon(iconName, allowed ? 'text-ink' : 'text-faint'), title: t(title), sub: t(sub), tone: allowed ? 'text-ink' : 'text-muted', tail: toggle(on), on: allowed ? act('notify', id) : undefined, label: `aria-pressed="${on}"` });
  });
  const denied = allowed ? '' : `<div class="pb-4">${notice('bell', t('notifyDenied'), t('notifyDeniedText'), button(t('openSettings'), { variant: 'ink', size: 'sm', on: act('allowNotifications'), cls: 'w-full' }))}</div>`;
  return { status: 'ink', html: `${stackHeader(t('notifications'))}${scroller('notifications', `${denied}${group(rows.join(''))}`, 'px-5 pt-2 pb-8')}` };
}

function securityScreen() {
  return {
    status: 'ink',
    html: `${stackHeader(t('security'))}${scroller('security', `<p class="text-base text-muted pb-3">${t('securityText')}</p>
      ${group(`${row({ lead: rowIcon('mail'), title: t('email'), sub: esc(ME.email), tail: chevron(), on: act('flow', 'changeEmail') })}
      ${row({ lead: rowIcon('lock'), title: t('password'), tail: chevron(), on: act('flow', 'changePassword') })}`)}`, 'px-5 pt-2 pb-8')}`,
  };
}

Object.assign(SCREENS, {
  flow: flowScreen, welcome: welcomeScreen, editProfile: editProfileScreen, notifications: notificationsScreen, security: securityScreen,
});
