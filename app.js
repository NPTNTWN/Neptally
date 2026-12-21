import { t, formatMinor, formatMoney, formatDate, localToday, help } from './language.js';
import { parseMinor, deriveLedger, suggestTransfers } from './calculations.js';
import { STORAGE_KEY, createId, loadDocument, saveDocument, validateDocument, exportDocument, prepareRestore, applyRestore, prepareMerge, applyMerge } from './storage.js';
import { renderSetup, renderExpense, renderRoster, openSetup, openExpense, convertQuick,
  findDuplicateExpense, confirmDuplicate, dismissSuggestions } from './expenses.js';

export const VERSION = '0.4.16';
const bundledLogo = '__NEPTALLY_LOGO_DATA_URL__';
const logoUrl = bundledLogo.startsWith('__') ? './assets/logo.svg' : bundledLogo;
const header = document.getElementById('header');
const main = document.getElementById('main');
const nav = document.getElementById('nav');
let toastTimer;
let toastMessage;
const toastArea = document.createElement('div');
toastArea.className = 'toast-area';
document.body.append(toastArea);
const footer = document.getElementById('footer');
const modal = document.getElementById('modal');
const announcer = document.getElementById('announcer');
const key = (name, values) => t(model.preferences.language, name, values);
const driver = {
  getItem: name => window.localStorage.getItem(name),
  setItem: (name, value) => window.localStorage.setItem(name, value),
};
const boot = loadDocument(driver, {
  language: navigator.language?.toLowerCase().startsWith('th') ? 'th' : 'en',
  theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
});
let model = boot.document;
let raw = boot.raw;
let storageStatus = boot.status;
let expenseUndo = null;
let historyFilter = 'all';
let renderRoute = '';
let repeatedEntry = null;
let openMenu = null;
let entryDepth = Number(history.state?.neptallyDepth || 0);
const mainTabs = ['home', 'people', 'history', 'settings'];
let readViewState = null;
let settlementOptionsOpen = false;

function node(tag, attrs = {}, ...children) {
  const result = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (name === 'class') result.className = value;
    else if (name === 'dataset') Object.assign(result.dataset, value);
    else if (name.startsWith('on') && typeof value === 'function') result.addEventListener(name.slice(2), value);
    else if (['value', 'checked', 'disabled', 'readOnly'].includes(name)) result[name] = value;
    else result.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) if (child != null && child !== false) result.append(child);
  return result;
}

const heading = (content, level = 1) => node(`h${level}`, {}, content);
const panel = (...children) => node('section', { class: 'panel stack' }, children);
const money = (minor, currency) => node('span', { class: 'amount' }, formatMoney(minor, currency));
const actions = (...children) => node('div', { class: 'actions' }, children);
const icon = name => node('span', { class: 'icon', 'aria-hidden': 'true',
  style: `--icon: var(--neptally-icon-${name}, url("./assets/icons/${name}.svg"))` });
const labelled = (name, label) => [icon(name), label];
let touchActivation = false;
document.addEventListener('pointerdown', event => { touchActivation = event.pointerType === 'touch'; }, true);
document.addEventListener('keydown', () => {
  touchActivation = false;
  document.querySelectorAll('button[data-touch-focus]').forEach(control => delete control.dataset.touchFocus);
}, true);
const button = (label, onClick, options = {}) => node('button', { type: 'button', ...options, onclick: event => {
  // WebKit needs the activated control focused for menu and dialog focus restoration.
  if (touchActivation) event.currentTarget.dataset.touchFocus = 'true';
  event.currentTarget.focus({ preventScroll: true });
  onClick(event);
} }, label);
const link = (label, route, className = '') => node('a', {
  href: `#${route}`, class: className,
  onclick: event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(route);
  },
}, label);
let fieldCount = 0;
function field(label, control) {
  const caption = node('span', { id: `field-label-${++fieldCount}` }, label);
  control.setAttribute('aria-labelledby', caption.id);
  return node('label', { class: 'field' }, caption, control);
}
const textInput = (value = '', attrs = {}) => node('input', { type: 'text', value, ...attrs });
const select = (value, choices, attrs = {}) => {
  const control = node('select', attrs, choices.map(([id, label]) => node('option', { value: id }, label)));
  control.value = value;
  return control;
};
const list = (items, testid, empty) => node('ul', { class: 'list', dataset: testid ? { testid } : null },
  items.length ? items.map(item => node('li', {}, item)) : empty ? node('li', { class: 'muted' }, empty) : null);
const sessionOf = id => model.sessions.find(session => session.id === id);
const sessionName = session => session.name || key(session.kind === 'quick' ? 'quick' : 'newSession');
const expenseName = expense => expense.description || key('expense');
const dateText = date => formatDate(date, model.preferences.language);
const encoded = id => encodeURIComponent(id);
function displayPersonName(id, language) {
  const person = model.people.find(entry => entry.id === id);
  if (!person) return t(language, 'people');
  const self = t(language, 'self');
  const name = person.name || self;
  const same = model.people.filter(entry => (entry.name || self) === name);
  return same.length > 1 ? `${name} · ${same.indexOf(person) + 1}` : name;
}
const personName = id => displayPersonName(id, model.preferences.language);
function avatar(id) {
  const name = model.people.find(person => person.id === id)?.name?.trim() || key('self');
  const initials = name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  return node('span', { class: 'avatar', 'aria-hidden': 'true' },
    initials || '•');
}

function personChip(id) {
  const name = personName(id);
  return node('span', { class: 'person-chip' }, avatar(id), node('span', { class: 'person-name', title: name }, name));
}

function overflow(id, items, testid) {
  const trigger = button(icon('ellipsis'), toggle, {
    id, class: 'button-quiet icon-button', 'aria-label': key('moreActions'),
    'aria-expanded': 'false', 'aria-controls': `${id}-items`,
  });
  const content = node('div', { id: `${id}-items`, class: 'overflow-items', hidden: true }, items.map(item =>
    button(labelled(item.icon, item.label), () => {
      close(true);
      item.run();
    }, { class: item.danger ? 'danger' : '', disabled: item.disabled })));
  // Preserve focus until activation, including WebKit mouse events synthesized from touch.
  const keepFocus = event => {
    if (event.button === 0 && event.target.closest('button')) event.preventDefault();
  };
  content.addEventListener('pointerdown', keepFocus);
  content.addEventListener('mousedown', keepFocus);
  const element = node('div', { class: 'overflow', dataset: testid ? { testid } : null }, trigger, content);
  function close(restore = false) {
    content.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (openMenu?.element === element) openMenu = null;
    if (restore) trigger.focus({ preventScroll: true });
  }
  function toggle() {
    if (!content.hidden) return close(true);
    openMenu?.close();
    openMenu = { element, close };
    content.classList.remove('above');
    content.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    if (content.getBoundingClientRect().bottom > window.innerHeight - nav.offsetHeight) {
      content.classList.add('above');
    }
    const firstItem = content.querySelector('button:not(:disabled)');
    if (firstItem && touchActivation) firstItem.dataset.touchFocus = 'true';
    firstItem?.focus({ preventScroll: true });
  }
  element.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !content.hidden) {
      event.preventDefault();
      close(true);
    }
  });
  element.addEventListener('focusout', event => {
    if (!element.contains(event.relatedTarget)) close();
  });
  return element;
}
document.addEventListener('click', event => {
  if (openMenu && !openMenu.element.contains(event.target)) openMenu.close();
});

function announce(text) {
  announcer.textContent = text;
}

function navigate(route, replace = false, expenseDefaults = null) {
  repeatedEntry = expenseDefaults ? { route, expenseDefaults } : null;
  const hash = `#${route}`;
  if (location.hash !== hash) {
    if (!replace) entryDepth += 1;
    const from = mainTabs.includes(renderRoute) ? renderRoute : history.state?.neptallyOrigin;
    const state = { neptallyDepth: entryDepth, neptallyOrigin: mainTabs.includes(from) ? from : 'home',
      neptallyBackToDetails: route.startsWith('settle/') && renderRoute === `session/${route.slice(7)}` };
    if (replace) history.replaceState(state, '', hash);
    else history.pushState(state, '', hash);
  }
  render(true);
  window.scrollTo(0, 0);
}

function dialog({ title, content, confirmLabel = key('confirm'), submit, extra, hideCancel = false, fallbackFocus, stacked = false, danger = false }) {
  if (modal.open) modal.close();
  const trigger = document.activeElement;
  const problem = node('p', { id: 'dialog-problem', class: 'notice', role: 'alert' });
  const form = node('form', { class: 'stack' });
  const cancel = button(key(hideCancel ? 'close' : 'cancel'), () => modal.close(), { class: stacked ? 'button-quiet' : '' });
  const initialFocus = stacked ? extra : cancel;
  initialFocus.autofocus = true;
  const confirm = submit ? node('button', { class: danger ? 'danger' : stacked ? '' : 'primary', type: 'submit' }, confirmLabel) : null;
  const buttons = actions(...(stacked ? [extra, confirm, cancel] : [extra, cancel, confirm]));
  if (stacked) buttons.classList.add('dialog-stacked');
  else if (confirm && !extra) buttons.classList.add('dialog-pair');
  form.append(node('h2', { id: 'dialog-title' }, title), ...[content].flat().filter(Boolean), problem,
    buttons);
  modal.replaceChildren(form);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!submit) return;
    try {
      if (submit(problem) !== false && modal.open && modal.contains(form)) modal.close();
    } catch {
      problem.textContent = key('invalid');
    }
  });
  form.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const stops = [...form.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter(control => !control.disabled && control.tabIndex >= 0 && control.getClientRects().length);
    if (!stops.length) return;
    const first = stops[0];
    const last = stops.at(-1);
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  modal.onclose = () => {
    if (modal.open || !modal.contains(form)) return;
    const replacement = trigger?.id ? document.getElementById(trigger.id) : null;
    (trigger?.isConnected ? trigger : replacement || fallbackFocus?.() || main).focus();
  };
  modal.showModal();
  initialFocus.focus({ preventScroll: true });
  return modal;
}

function download(json, filename = 'neptally-backup.json') {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const anchor = node('a', { href: url, download: filename });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function exportCurrent() { download(exportDocument(model)); }
function banner() {
  const problem = ['corrupt', 'unsupported', 'stale', 'blocked'].includes(storageStatus);
  const storage = node('div', { id: 'storage-banner', dataset: { testid: 'storage-status' }, hidden: !problem });
  paintBanner(storage);
  return storage;
}

function paintBanner(target = document.getElementById('storage-banner')) {
  if (!target) return;
  const recovery = ['corrupt', 'unsupported'].includes(storageStatus);
  const message = storageStatus === 'blocked' ? 'temporary' : storageStatus;
  target.hidden = !['temporary', 'stale', 'corrupt', 'unsupported'].includes(message);
  target.replaceChildren(node('div', { class: 'notice', role: 'status' }, node('p', {}, key(message)),
    actions(recovery && raw != null ? button(key('exportRaw'), () => download(raw, 'neptally-backup-original.json'))
      : button(key('export'), exportCurrent), button(key('reload'), () => location.reload()))));
}

function acceptSave(result, notify) {
  model = result.document;
  raw = result.raw;
  storageStatus = result.status === 'saved' ? 'ready' : result.status;
  if (notify && result.status === 'saved') announce(key('saved'));
}

function change(mutator, { redraw = true, notify = false, requirePersistent = false } = {}) {
  if (storageStatus === 'corrupt' || storageStatus === 'unsupported') return false;
  if (requirePersistent && storageStatus !== 'ready') return false;
  const proposal = structuredClone(model);
  try {
    if (mutator(proposal) === false) return false;
    validateDocument(proposal);
    if (storageStatus === 'blocked' || storageStatus === 'stale') model = proposal;
    else {
      const result = saveDocument(driver, proposal, raw);
      if (requirePersistent && result.status !== 'saved') {
        storageStatus = result.status;
        paintBanner();
        return false;
      }
      acceptSave(result, notify);
    }
  } catch (error) {
    announce(key('invalid'));
    return false;
  }
  if (redraw) render();
  else paintBanner();
  return true;
}

function toast(message, kind = 'success') {
  if (kind === true) kind = 'error';
  if (kind === false) kind = 'success';
  const important = kind === 'error';
  if ([...toastArea.querySelectorAll('[data-toast-message]')].some(item => item.dataset.toastMessage === message)) return;
  const mark = kind === 'success' ? '✓' : kind === 'error' ? '!' : kind === 'warning' ? '!' : 'i';
  const entry = node('div', { class: `app-toast toast-${kind}`, dataset: { toastMessage: message } },
    node('span', { class: 'toast-icon', 'aria-hidden': 'true' }, mark),
    node('span', { role: important ? 'alert' : 'status' }, message),
    important ? button(key('close'), () => entry.remove(), { class: 'button-quiet' }) : null);
  if (!important) {
    clearTimeout(toastTimer);
    toastMessage?.remove();
    toastMessage = entry;
    toastTimer = setTimeout(() => entry.remove(), kind === 'success' ? 2500 : 3000);
  }
  toastArea.append(entry);
}

function saveSetting(update, success, options) {
  const applied = change(update, options);
  if (!applied || storageStatus !== 'ready') {
    toast(key('settingNotSaved'), true);
    return applied;
  }
  if (success) toast(key(success));
  return true;
}
function savedToast(message) {
  if (storageStatus === 'ready') toast(key(message));
}

const ui = {
  get data() { return model; },
  t: key, node, heading, panel, button, link, field, input: textInput, select, list, actions, money, icon, labelled,
  personName, avatar, sessionOf, sessionName, expenseName, dateText, localToday, navigate, change, dialog, announce, savedToast,
  preserveView(read) { readViewState = read; },
  reviewExpense(sessionId, expenseId) {
    navigate(`session/${encoded(sessionId)}`);
    const row = document.getElementById(`expense-${encoded(expenseId)}`);
    row?.scrollIntoView({ block: 'center' });
    row?.focus({ preventScroll: true });
  },
  id: (document = model, reserved = []) => createId(document, reserved),
};

function viewControls() {
  return [...main.querySelectorAll('input:not([type="file"]), textarea, select, details')];
}

function switchLanguage() {
  const view = readViewState?.();
  const previous = viewControls().map(control => ({
    tag: control.tagName, type: control.type, value: control.value, checked: control.checked,
    open: control.open, selectedContact: control.dataset.selectedContact,
  }));
  const { scrollX: x, scrollY: y } = window;
  if (!saveSetting(doc => { doc.preferences.language = doc.preferences.language === 'en' ? 'th' : 'en'; }, null, { redraw: false })) return;
  render(false, view);
  viewControls().forEach((control, index) => {
    const state = previous[index];
    if (control.id === 'setting-language' || control.tagName !== state?.tag || control.type !== state.type) return;
    if (state.open !== undefined) control.open = state.open;
    if (state.checked !== undefined) control.checked = state.checked;
    if (state.value !== undefined) control.value = state.value;
    if (state.selectedContact) control.dataset.selectedContact = state.selectedContact;
  });
  const languageToggle = document.getElementById('language-toggle');
  if (languageToggle && touchActivation) languageToggle.dataset.touchFocus = 'true';
  languageToggle?.focus({ preventScroll: true });
  window.scrollTo(x, y);
}

function headerShortcuts() {
  const themeIcon = () => icon(model.preferences.theme === 'dark' ? 'sun' : 'moon');
  const theme = button(themeIcon(), () => {
    if (!saveSetting(doc => { doc.preferences.theme = doc.preferences.theme === 'dark' ? 'light' : 'dark'; }, null, { redraw: false })) return;
    document.documentElement.dataset.theme = model.preferences.theme;
    theme.replaceChildren(themeIcon());
    document.querySelectorAll('[data-preference="theme"] button').forEach(control => {
      control.setAttribute('aria-pressed', String(control.dataset.value === model.preferences.theme));
    });
  }, { id: 'theme-toggle', class: 'button-quiet icon-button', 'aria-label': key('theme'), title: key('theme') });
  const lang = button(model.preferences.language.toUpperCase(), switchLanguage,
    { id: 'language-toggle', class: 'button-quiet icon-button', 'aria-label': key('language'), title: key('language') });
  return node('div', { class: 'tools' }, theme, lang);
}

function drawChrome(route, contextual) {
  const prefs = model.preferences;
  document.documentElement.lang = prefs.language;
  document.documentElement.dataset.theme = prefs.theme;
  document.getElementById('skip').textContent = key('skip');
  const brand = link([node('img', { src: './assets/logo.svg', alt: '' }), 'Neptally'], 'home', 'logo');
  header.hidden = contextual;
  header.replaceChildren(contextual ? '' : node('div', { class: 'top-inner' }, brand,
    headerShortcuts()));
  nav.setAttribute('aria-label', key('mainNav'));
  nav.replaceChildren(node('div', { class: 'nav-inner' }, [['home', 'house'], ['people', 'users'],
    ['history', 'rotate-ccw'], ['settings', 'settings']].map(([name, symbol]) => {
    const navLink = link(labelled(symbol, key(name)), name);
    if (route === name) navLink.setAttribute('aria-current', 'page');
    return navLink;
  })));
  footer.textContent = `Made by NPTNTWN · ${VERSION}`;
}

function home() {
  const card = (title, description, symbol, kind) => button([
    icon(symbol), node('span', { class: 'action-card-copy' }, node('strong', {}, key(title)), node('span', {}, key(description))),
    icon('arrow-up-right'),
  ], () => openSetup(ui, kind), { class: `action-card ${kind === 'quick' ? 'action-card-main' : ''}`, 'aria-label': key(title) });
  const hero = node('header', { class: 'page-heading' }, heading(key('overview')), node('p', { class: 'muted' }, key('intro')));
  const drafts = [];
  const draftCard = (kind, detail, route, symbol) => link([icon(symbol),
    node('span', { class: 'draft-copy' }, node('strong', {}, kind), detail ? node('small', {}, detail) : null),
    icon('chevron-right')], route, 'draft-card');
  if (model.drafts.setup) {
    const { kind, name } = model.drafts.setup;
    drafts.push(draftCard(`${key('resume')} · ${key(kind === 'quick' ? 'quick' : 'newSession')}`, name,
      `setup/${kind}`, kind === 'quick' ? 'zap' : 'folder-plus'));
  }
  if (model.drafts.quick && model.drafts.setup?.kind !== 'quick') {
    drafts.push(draftCard(`${key('resume')} · ${key('quick')}`, model.drafts.quick.expense.description, 'setup/quick', 'zap'));
  }
  for (const id of Object.keys(model.drafts.bySessionId)) {
    const session = sessionOf(id);
    if (session) drafts.push(draftCard(`${key('resume')} · ${key('expense')}`,
      `${sessionName(session)}${model.drafts.bySessionId[id].description ? ` · ${model.drafts.bySessionId[id].description}` : ''}`,
      `expense/${encoded(id)}`, 'receipt'));
  }
  const sessions = model.sessions.filter(session => session.status === 'open');
  const people = model.people.filter(person => person.id !== model.preferences.selfPersonId && !person.archived);
  return node('div', { class: 'stack home-view' }, hero,
    !model.sessions.length && !model.drafts.setup && !model.drafts.quick && !Object.keys(model.drafts.bySessionId).length ? link(help[model.preferences.language].intro, 'help') : null,
    node('div', { class: 'start-cards' }, card('quick', 'quickHint', 'zap', 'quick'),
      card('newSession', 'sessionHint', 'folder-plus', 'session')),
    drafts.length ? node('section', { class: 'stack' }, heading(key('drafts'), 2), list(drafts, 'draft-cards')) : null,
    node('section', { class: 'stack', 'aria-label': key('activeSessions') },
      node('div', { class: 'section-heading' }, heading(key('activeSessions'), 2), sessions.length ? node('span', { class: 'muted' }, sessions.length.toString()) : null),
      list(sessionLinks(sessions), 'active-sessions', key(model.sessions.length ? 'homeNoActive' : 'homeNoSessions'))),
    node('section', { class: 'stack' }, node('div', { class: 'section-heading' }, heading(key('savedPeople'), 2),
      link([key('viewAll'), icon('chevron-right')], 'people', 'button-quiet people-link')),
    people.length ? node('div', { class: 'avatar-grid' }, people.slice(0, 8).map(person =>
      link(personChip(person.id), 'people', 'avatar-link'))) : node('p', { class: 'muted home-empty' }, key('homeNoPeople'))));
}

function sessionMeta(session) {
  const people = session.memberIds.length - session.inactiveIds.length;
  const expenses = session.expenses.length;
  return `${key(people === 1 ? 'onePerson' : 'peopleCount', { count: people })} · ${key(expenses === 1 ? 'oneExpense' : 'expenseCount', { count: expenses })}`;
}

function sessionLinks(sessions) {
  return [...sessions].sort((a, b) => b.eventDate.localeCompare(a.eventDate) || b.createdAt.localeCompare(a.createdAt))
    .map(session => {
      const ledger = deriveLedger(session);
      const owed = ledger.people.some(person => person.netMinor !== 0);
      const status = session.status === 'completed' ? 'completed' : owed ? 'unsettled' : session.expenses.length ? 'settled' : 'active';
      const meta = renderRoute === 'history' ? `${dateText(session.eventDate)} · ${sessionMeta(session)}` : sessionMeta(session);
      const row = link([icon(session.kind === 'quick' ? 'receipt' : 'folder'),
        node('span', { class: 'session-row-name' }, node('strong', {}, sessionName(session)), node('small', {}, meta)),
        node('span', { class: 'session-row-balance' }, money(ledger.totalMinor, session.currency), node('small', {}, key(status))),
        icon('chevron-right')], `${session.kind === 'quick' ? 'settle' : 'session'}/${encoded(session.id)}`, 'session-row');
      if (renderRoute !== 'history') return row;
      const quick = session.kind === 'quick';
      const locked = session.status !== 'open';
      const menu = overflow('history-actions-' + encoded(session.id), [
        { label: key(quick ? 'editBill' : 'editGroup'), icon: 'pencil', disabled: quick && (locked || !session.expenses.length),
          run: () => quick ? openExpense(ui, session.id, 'edit', session.expenses[0].id) : editSession(session) },
        { label: key(quick ? 'deleteBill' : 'deleteGroup'), icon: 'trash', danger: true, disabled: locked, run: () => deleteSession(session) },
      ]);
      return node('div', { class: 'history-card' }, row, menu);
    });
}

function historyPage() {
  const current = historyFilter === 'all' ? model.sessions :
    model.sessions.filter(session => session.status === (historyFilter === 'active' ? 'open' : 'completed'));
  return node('div', { class: 'stack history-view' }, node('div', { class: 'page-heading' }, heading(labelled('rotate-ccw', key('history')))),
    node('div', { class: 'history-filters', role: 'group', 'aria-label': key('history') }, ['all', 'active', 'completed'].map(name => button(key(name), () => {
      historyFilter = name;
      render();
      document.getElementById(`history-${name}`)?.focus();
    }, { id: `history-${name}`, 'aria-pressed': String(historyFilter === name) }))),
    list(sessionLinks(current), 'history-sessions', key(historyFilter === 'all' ? 'emptyHistory' : historyFilter === 'active' ? 'emptyHistoryActive' : 'emptyHistoryCompleted')));
}

function peoplePage(view) {
  const others = model.people.filter(person => person.id !== model.preferences.selfPersonId);
  const newName = textInput('', { maxlength: 160, required: true });
  const create = node('form', { id: 'create-contact', class: 'stack create-contact', hidden: !view?.contactOpen, onsubmit: event => {
    event.preventDefault();
    const name = newName.value.trim();
    if (name && change(doc => {
      const now = new Date().toISOString();
      doc.people.push({ id: createId(doc), name, archived: false, createdAt: now, updatedAt: now });
    })) {
      toast(key(storageStatus === 'ready' ? 'personAdded' : 'settingNotSaved'), storageStatus === 'ready' ? 'success' : 'error');
      document.getElementById('toggle-contact')?.focus({ preventScroll: true });
    }
  } }, field(key('newPerson'), newName), actions(node('button', { class: 'primary', type: 'submit' }, key('addPerson'))));
  const toggleContact = button(labelled('plus', key('add')), () => {
    create.hidden = !create.hidden;
    toggleContact.setAttribute('aria-expanded', String(!create.hidden));
    if (!create.hidden) newName.focus({ preventScroll: true });
  }, { id: 'toggle-contact', class: 'primary', 'aria-controls': create.id, 'aria-expanded': String(!create.hidden) });
  ui.preserveView(() => ({ contactOpen: !create.hidden }));
  const people = others.map(person => node('div', { class: 'people-row' }, node('span', { class: 'row' }, personChip(person.id),
    person.archived ? ` · ${key('archived')}` : ''),
  actions(button(icon(person.archived ? 'undo-2' : 'archive'), () => change(doc => {
      const current = doc.people.find(entry => entry.id === person.id);
      current.archived = !current.archived;
      current.updatedAt = new Date().toISOString();
    }), { class: 'button-quiet icon-button', 'aria-label': key(person.archived ? 'restorePerson' : 'archive'),
      title: key(person.archived ? 'restorePerson' : 'archive') }), button(icon('pencil'), () => rename(person, 'person'), {
    id: `rename-person-${encoded(person.id)}`, class: 'button-quiet icon-button', 'aria-label': key('edit'), title: key('edit'),
  }))));
  const groupName = textInput('', { maxlength: 160, required: true });
  const choices = model.people.filter(person => !person.archived).map(person => {
    const check = node('input', { type: 'checkbox', value: person.id });
    return [check, node('label', { class: 'check' }, check, personChip(person.id))];
  });
  const groups = model.groups.map(group => node('div', { class: 'group-row' },
    node('div', {}, node('strong', {}, group.name), node('div', { class: 'muted' }, group.memberIds.map(personName).join(', '))),
    overflow(`group-actions-${encoded(group.id)}`, [
      { icon: 'pencil', label: key('rename'), run: () => rename(group, 'group') },
      { icon: 'trash', label: key('delete'), danger: true, run: () => dialog({
      title: key('delete'), content: node('p', {}, group.name),
      submit: () => change(doc => { doc.groups = doc.groups.filter(entry => entry.id !== group.id); }),
    }) }])));
  const createGroup = node('form', { class: 'stack', onsubmit: event => {
    event.preventDefault();
    const memberIds = choices.filter(([input]) => input.checked).map(([input]) => input.value);
    if (!groupName.value.trim() || !memberIds.length) return announce(key('invalid'));
    change(doc => { doc.groups.push({ id: createId(doc), name: groupName.value.trim(), memberIds }); });
  } }, field(key('groupName'), groupName), node('fieldset', {}, node('legend', {}, key('rosterParticipants')),
    node('div', { class: 'choose-grid' }, choices.map(([, label]) => label))),
    actions(node('button', { type: 'submit' }, key('saveGroup'))));
  return node('div', { class: 'stack' }, node('header', { class: 'page-heading' }, heading(labelled('user-round', key('people'))),
    node('p', { class: 'muted' }, key('peopleHint'))),
    panel(node('div', { class: 'section-heading' }, heading(key('savedPeople'), 2), toggleContact), create,
      node('div', { class: 'people-row self-row' }, node('span', { class: 'row' }, personChip(model.preferences.selfPersonId), model.people.find(person => person.id === model.preferences.selfPersonId)?.name.trim() ? node('small', {}, key('self')) : null),
        button(icon('pencil'), editProfile, { class: 'button-quiet icon-button', 'aria-label': key('edit'), title: key('edit') })),
      list(people, 'contacts', key('emptyPeople'))),
    node('details', { class: 'disclosure' }, node('summary', {}, labelled('users', key('groups')), icon('chevron-down')),
      createGroup, list(groups, 'groups', key('noGroups'))));
}

function rename(entry, type) {
  const name = textInput(entry.name, { maxlength: 160, required: true });
  dialog({ title: key('rename'), content: field(key(type === 'group' ? 'groupName' : 'newPerson'), name), submit: problem => {
    if (!name.value.trim()) {
      problem.textContent = key('requiredName');
      return false;
    }
    const applied = change(doc => {
      const current = (type === 'group' ? doc.groups : doc.people).find(item => item.id === entry.id);
      current.name = name.value.trim();
      if (type === 'person') current.updatedAt = new Date().toISOString();
    });
    if (applied && type === 'person') toast(key(storageStatus === 'ready' ? 'personSaved' : 'settingNotSaved'), storageStatus === 'ready' ? 'success' : 'error');
    return applied;
  } });
}

function editProfile() {
    const self = model.people.find(person => person.id === model.preferences.selfPersonId);
    const name = textInput(self.name, { maxlength: 160 });
    dialog({ title: key('profileSection'), content: field(key('profile'), name),
      confirmLabel: key('save'), submit: () => saveSetting(doc => {
        const person = doc.people.find(item => item.id === doc.preferences.selfPersonId);
        person.name = name.value.trim();
        person.updatedAt = new Date().toISOString();
      }, 'profileSaved') });
}

function settingsPage() {
  const prefs = model.preferences;
  const self = model.people.find(person => person.id === prefs.selfPersonId);
  const group = (title, ...rows) => node('section', { class: 'settings-group' },
    heading(title, 2), node('div', { class: 'settings-card' }, rows));
  const preference = (label, symbol, property, options, success) => {
    const caption = node('span', { class: 'preference-label' }, labelled(symbol, key(label)));
    const group = node('div', { class: 'segments', role: 'group', 'aria-label': key(label), dataset: { preference: property } });
    const controls = options.map(([value, text]) => button(text, () => {
      if (value === model.preferences[property]) return;
      if (!saveSetting(doc => { doc.preferences[property] = value; }, success)) return;
      const selected = document.querySelector('[data-preference="' + property + '"] button[data-value="' + value + '"]');
      if (selected && touchActivation) selected.dataset.touchFocus = 'true';
      selected?.focus();
    }, { 'aria-pressed': String(prefs[property] === value), dataset: { value } }));
    group.append(...controls);
    group.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const position = controls.indexOf(document.activeElement);
      if (position < 0) return;
      controls[(position + (event.key === 'ArrowRight' ? 1 : controls.length - 1)) % controls.length].click();
    });
    return node('div', { class: 'settings-row preference-row' }, caption, group);
  };
  const disclosure = (label, symbol, content) => node('details', {},
    node('summary', { class: 'settings-row' }, labelled(symbol, key(label)), icon('chevron-down')),
    node('div', { class: 'settings-detail' }, content));
  const restore = node('input', { type: 'file', accept: '.json,application/json', onchange: async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      importBackup(prepareRestore(await file.text(), model, raw));
    } catch { toast(key('invalidBackup'), true); }
  } });
  const restoreAction = field(labelled('upload', key('importBackup')), restore);
  restoreAction.className = 'button file-action settings-row';
  return node('div', { class: 'stack settings-page' }, node('div', { class: 'page-heading' }, heading(labelled('settings', key('settings')))),
    group(key('profileSection'), node('div', { class: 'settings-row' },
      personChip(self.id),
      button(key('edit'), editProfile, { id: 'edit-profile', class: 'button-quiet' }))),
    group(key('preferences'),
      preference('appearance', 'moon', 'theme', [['light', key('light')], ['dark', key('dark')]]),
      preference('language', 'sliders-horizontal', 'language', [['en', 'EN'], ['th', 'ไทย']]),
      preference('defaultCurrency', 'receipt', 'defaultCurrency', [['CNY', '¥ CNY'], ['THB', '฿ THB']], 'currencySaved')),
    group(key('dataBackup'), button(labelled('download', key('exportBackup')), () => {
      try { exportCurrent(); toast(key('backupStarted'), 'info'); }
      catch { toast(key('exportFailed'), true); }
    }, { class: 'button-quiet settings-row' }), restoreAction,
    disclosure('privacyStorage', 'info', node('p', {}, key('privacy')))),
    group(key('support'), link([node('span', {}, labelled('info', help[prefs.language].title)), icon('chevron-right')], 'help', 'settings-row settings-nav'),
    node('div', { class: 'settings-row' }, node('span', {}, labelled('info', key('version'))), node('span', { class: 'muted' }, VERSION))));
}

function importBackup(prepared) {
  const openingModel = model;
  const mode = select('merge', [['merge', key('mergeRecommended')], ['replace', key('replaceAll')]]);
  const preview = node('div', { class: 'stack' });
  const confirmation = text => node('input', { type: 'checkbox', 'aria-label': text });
  const replace = confirmation(key('restoreTitle'));
  const profile = confirmation(key('mergeProfile'));
  const choices = { exclude: new Set(), useImported: new Set() };
  const version = session => {
    const ledger = deriveLedger(session);
    const paid = session.payments.map(payment => formatMoney(payment.amountMinor, session.currency));
    return key('mergeVersion', { total: formatMoney(ledger.totalMinor, session.currency),
      expenses: session.expenses.length, payments: paid.length }) + (paid.length ? ' · ' + paid.join(', ') : '');
  };
  const checkRow = (input, text) => node('label', { class: 'check' }, input, text);

  function updatePreview() {
    if (mode.value === 'replace') {
      preview.replaceChildren(node('p', { class: 'notice' }, key('replaceWarning')), checkRow(replace, key('restoreTitle')));
      return;
    }
    const plan = prepareMerge(prepared, openingModel, { mapProfile: profile.checked });
    const entries = plan.sessions.map(row => {
      const { imported, state } = row;
      const options = select(choices.useImported.has(imported.id) && row.canReplace ? 'imported' : 'current',
        [['current', key('keepCurrent')], ['imported', key('useImported')]]);
      options.options[1].disabled = !row.canReplace;
      const name = sessionName(imported);
      const include = confirmation(key('includeSession', { name }));
      include.checked = !choices.exclude.has(imported.id);
      options.disabled = !include.checked;
      include.addEventListener('change', () => {
        if (include.checked) choices.exclude.delete(imported.id);
        else choices.exclude.add(imported.id);
        options.disabled = !include.checked;
      });
      options.addEventListener('change', () => {
        if (options.value === 'imported') choices.useImported.add(imported.id);
        else choices.useImported.delete(imported.id);
      });
      return node('div', { class: 'stack' }, checkRow(include, key('includeSession', { name })),
        node('small', {}, key({ new: 'mergeNew', duplicate: 'mergeDuplicate', conflict: 'mergeConflict' }[state])),
        node('p', {}, key('useImported') + ' · ' + version(imported)),
        state === 'conflict' ? [
          node('p', {}, key('keepCurrent') + ' · ' + version(row.current)),
          field(key('mergeDecision'), options),
          row.canReplace ? null : node('small', {}, key('mergeProtected')),
        ] : null);
    });
    preview.replaceChildren(node('p', {}, key('mergePreserves')),
      plan.ambiguous ? node('p', { class: 'notice' }, key('mergeAmbiguous')) :
        plan.needsMapping ? [node('p', {}, key('mergeProfileNames', { current: personName(openingModel.preferences.selfPersonId), imported: prepared.document.people.find(person => person.id === prepared.document.preferences.selfPersonId).name || key('self') })), checkRow(profile, key('mergeProfile'))] : null,
      node('p', {}, key('mergeCounts', plan.counts)), list(entries, 'merge-sessions'));
  }

  profile.addEventListener('change', () => { choices.useImported.clear(); updatePreview(); profile.focus(); });
  mode.addEventListener('change', () => { replace.checked = false; updatePreview(); });
  updatePreview();
  dialog({
    title: key('importBackup'), content: [node('p', {}, key('restoreBody', prepared.counts)),
      node('p', {}, key('mergeOldBackup')), field(key('importMode'), mode), preview],
    extra: button(key('export'), () => download(prepared.backup)),
    confirmLabel: key('restore'),
    submit: problem => {
      if (storageStatus === 'stale' || model !== openingModel || raw !== prepared.expectedRaw) {
        problem.textContent = key('stale');
        return false;
      }
      const merging = mode.value === 'merge';
      if (!merging && !replace.checked) {
        problem.textContent = key('replaceWarning');
        return false;
      }
      const plan = merging ? prepareMerge(prepared, model, { mapProfile: profile.checked }) : null;
      if (plan?.ambiguous || (plan?.needsMapping && !profile.checked)) {
        problem.textContent = key(plan.ambiguous ? 'mergeAmbiguous' : 'mergeProfile');
        return false;
      }
      let result;
      try {
        result = merging ? applyMerge(driver, prepared, model, {
          mapProfile: profile.checked, exclude: choices.exclude,
          useImported: [...choices.useImported].filter(id => !choices.exclude.has(id)),
        }) : applyRestore(driver, prepared);
      } catch {
        problem.textContent = key('mergeInvalid');
        return false;
      }
      if (result.status === 'unchanged') {
        toast(key('mergeUnchanged'));
        return true;
      }
      if (result.status !== 'saved') {
        problem.textContent = key(result.status === 'stale' ? 'stale' : 'importWriteFailed');
        return false;
      }
      acceptSave(result, false);
      toast(key(merging ? 'mergeSaved' : 'backupRestored'));
      expenseUndo = null;
      navigate('home', true);
      return true;
    },
  });
}

function helpPage(index) {
  const content = help[model.preferences.language];
  const topic = Number.isInteger(index) ? content.topics[index] : null;
  if (!topic) return node('div', { class: 'stack' },
    heading(content.title),
    node('div', { class: 'help-topics' }, content.topics.map((item, i) => {
      const card = link([node('span', { class: 'help-topic-icons' }, icon(item.icon), icon('chevron-right')),
        node('strong', {}, item.title), node('span', { class: 'help-topic-description', id: 'help-description-' + i }, content.descriptions[i])], 'help/' + i, 'help-topic');
      card.setAttribute('aria-label', item.title);
      card.setAttribute('aria-describedby', 'help-description-' + i);
      return card;
    })),
    node('section', { class: 'stack help-faq' }, heading(content.faq, 2),
      node('div', { class: 'help-faq-panel' }, content.faqs.map(([question, answer]) =>
        node('details', {}, node('summary', {}, node('span', {}, question), icon('chevron-down')), node('p', {}, answer))))));
  const examples = topic.examples || content.visuals[index];
  return node('div', { class: 'stack' }, heading(topic.title),
    node('ol', { class: 'help-steps' }, topic.steps.map((step, i) => node('li', {},
      node('span', { class: 'help-step-number', 'aria-hidden': 'true' }, String(i + 1)), node('span', {}, step)))),
    examples ? node('div', { class: 'help-example' }, examples.map((example, i) =>
      node('p', { class: i === 0 ? 'help-example-title' : '' }, i === 0 ? icon(['receipt', 'folder', 'users', 'arrow-right', 'copy', 'download'][index]) : null, example))) : null,
    node('details', { class: 'help-detail' }, node('summary', {}, node('span', {}, content.details), icon('chevron-down')), node('p', {}, topic.detail)),
    topic.action ? button(topic.action, () => {
      if (index === 5) navigate('settings');
      else openSetup(ui, index === 0 ? 'quick' : 'session');
    }, { class: 'primary' }) : null);
}

function startExpense(session) {
  if (session.kind === 'quick' && session.expenses.length) return convertQuick(ui, session.id);
  return openExpense(ui, session.id, 'new');
}

function editSession(session) {
  const name = textInput(session.name, { maxlength: 160, required: session.kind === 'session' });
  const date = node('input', { type: 'date', value: session.eventDate, required: true });
  const currency = select(session.currency, [['CNY', '¥ CNY'], ['THB', '฿ THB']], {
    disabled: Boolean(session.currencyLockedAt),
  });
  dialog({
    title: key('modifySession'),
    content: [field(key('sessionName'), name), field(key('date'), date), field(key('currency'), currency)],
    confirmLabel: key('save'),
    submit: () => change(doc => {
      const current = doc.sessions.find(item => item.id === session.id);
      if (current.kind === 'session' && !name.value.trim()) return false;
      current.name = name.value.trim();
      current.eventDate = date.value;
      if (!current.currencyLockedAt && current.status === 'open') current.currency = currency.value;
      current.updatedAt = new Date().toISOString();
    }, { notify: true }),
  });
}

function deleteSession(session) {
  const ledger = deriveLedger(session);
  const outstanding = suggestTransfers(ledger).reduce((sum, transfer) => sum + transfer.amountMinor, 0);
  const drafts = Object.hasOwn(model.drafts.bySessionId, session.id) ? 1 : 0;
  dialog({ title: labelled('trash', key(session.kind === 'quick' ? 'deleteBillQuestion' : 'deleteGroupQuestion')),
    content: [node('div', { class: 'delete-summary stack' },
      node('strong', {}, sessionName(session)), node('small', { class: 'muted' }, sessionMeta(session)),
      node('div', { class: 'delete-money' }, node('span', {}, key('totalSpent')), money(ledger.totalMinor, session.currency)),
      outstanding ? node('div', { class: 'delete-money delete-outstanding' }, node('span', {}, key('outstandingTotal')), money(outstanding, session.currency)) : null,
      session.payments.length || drafts ? node('small', { class: 'muted' }, [session.payments.length ? key('affectedPayments', { count: session.payments.length }) : '', drafts ? key('affectedDrafts', { count: drafts }) : ''].filter(Boolean).join(' · ')) : null),
      node('p', { class: 'muted compact-note' }, key('deleteConsequences')),
      node('p', { class: 'muted compact-note' }, key('deleteIrreversible')),
      outstanding ? node('p', { class: 'delete-outstanding compact-note' }, key('deleteOutstanding')) : null],
    confirmLabel: key(session.kind === 'quick' ? 'deleteBill' : 'deleteGroup'), danger: true,
    submit: () => {
      const deleted = change(doc => {
        if (doc.sessions.find(item => item.id === session.id)?.status !== 'open') return false;
        doc.sessions = doc.sessions.filter(item => item.id !== session.id);
        delete doc.drafts.bySessionId[session.id];
      }, { redraw: false });
      if (deleted) navigate('history', true);
      return deleted;
    },
  });
}

function deleteExpense(session, expense) {
  const drafts = model.drafts.bySessionId;
  const editDraft = Object.hasOwn(drafts, session.id) && drafts[session.id]?.expenseId === expense.id;
  dialog({ title: key('removeExpense'),
    content: [node('p', {}, expenseName(expense)), editDraft ? node('p', { class: 'notice' }, key('deleteEditDraft')) : null],
    fallbackFocus: () => document.getElementById('expense-undo'), submit: () => {
    const removed = change(doc => {
      const current = doc.sessions.find(item => item.id === session.id);
      if (current?.status !== 'open') return false;
      current.expenses = current.expenses.filter(item => item.id !== expense.id);
      const draft = Object.hasOwn(doc.drafts.bySessionId, session.id) && doc.drafts.bySessionId[session.id];
      if (draft?.expenseId === expense.id) delete doc.drafts.bySessionId[session.id];
      current.updatedAt = new Date().toISOString();
    });
    if (removed) {
      expenseUndo = { sessionId: session.id, expense, position: session.expenses.indexOf(expense) };
      render();
    }
    return removed;
  } });
}

function undoExpense() {
  const previous = expenseUndo;
  if (!previous) return;
  const restored = change(doc => {
    const session = doc.sessions.find(item => item.id === previous.sessionId);
    if (session?.status !== 'open' || session.expenses.some(item => item.id === previous.expense.id)) return false;
    session.expenses.splice(previous.position, 0, previous.expense);
    session.updatedAt = new Date().toISOString();
  }, { redraw: false });
  if (restored) {
    expenseUndo = null;
    render();
    main.focus();
  }
}

function expensesSection(session) {
  const open = session.status === 'open';
  const rows = session.expenses.map((expense, index) => node('div', { class: 'expense-row', id: `expense-${encoded(expense.id)}`, tabindex: '-1' },
    icon('receipt'), node('div', { class: 'row-copy' }, node('strong', {}, `${index + 1}. ${expenseName(expense)}`), node('div', { class: 'muted' },
      `${dateText(expense.expenseDate)} · ${personName(expense.payerId)} · ${key(expense.method)}`)),
    money(expense.totalMinor, session.currency),
    open ? overflow(`expense-actions-${encoded(expense.id)}`, [
      { label: key('edit'), icon: 'pencil', run: () => openExpense(ui, session.id, 'edit', expense.id) },
      { label: key('duplicate'), icon: 'copy', run: () => openExpense(ui, session.id, 'duplicate', expense.id) },
      { label: key('delete'), icon: 'trash', danger: true, run: () => deleteExpense(session, expense) },
    ]) : null));
  return panel(heading(labelled('receipt', key('expenses')), 2), list(rows, 'expenses', key(open ? 'emptyExpensesOpen' : 'emptyExpenses')),
    expenseUndo?.sessionId === session.id ? node('div', { class: 'notice row', role: 'status' },
      key('deletedExpense'), button(key('undo'), undoExpense, { id: 'expense-undo' }),
      button(key('close'), () => { expenseUndo = null; render(); main.focus(); })) : null);
}

function setComplete(session, complete) {
  const applied = change(doc => {
    const current = doc.sessions.find(item => item.id === session.id);
    if (!current) return false;
    if (complete && (!current.expenses.length || Object.hasOwn(doc.drafts.bySessionId, current.id)
      || suggestTransfers(deriveLedger(current)).length)) return false;
    current.status = complete ? 'completed' : 'open';
    current.completedAt = complete ? new Date().toISOString() : null;
    current.updatedAt = new Date().toISOString();
    expenseUndo = null;
  }, { notify: true });
  if (applied && complete) savedToast('sessionCompleted');
}

function moveCandidate(doc, source, destination) {
  if (source?.kind !== 'quick' || source.status !== 'open' || source.expenses.length !== 1
    || source.payments.length || Object.hasOwn(doc.drafts.bySessionId, source.id)
    || destination?.kind !== 'session' || destination.status !== 'open' || destination.currency !== source.currency
    || Object.hasOwn(doc.drafts.bySessionId, destination.id)) return null;
  const sourceActive = source.memberIds.filter(id => !source.inactiveIds.includes(id));
  const destinationActive = destination.memberIds.filter(id => !destination.inactiveIds.includes(id));
  if (sourceActive.length !== destinationActive.length || !sourceActive.every(id => destinationActive.includes(id))) return null;
  const expense = source.expenses[0];
  const references = [expense.payerId, ...Object.keys(expense.allocation.nominalShares),
    ...(expense.allocation.items ?? []).flatMap(item => item.beneficiaryIds)];
  if (!references.every(id => destination.memberIds.includes(id))) return null;
  try {
    const after = deriveLedger({ ...destination, expenses: [...destination.expenses, expense] });
    return { expense, before: deriveLedger(destination).totalMinor, after: after.totalMinor };
  } catch {
    return null;
  }
}

function moveQuickExpense(session) {
  const targets = model.sessions.filter(destination => moveCandidate(model, session, destination));
  if (storageStatus !== 'ready' || !targets.length) {
    return dialog({ title: key('moveToSession'), hideCancel: true,
      content: node('p', {}, key(storageStatus === 'ready' ? 'noMoveDestination' : 'moveNeedsStorage')) });
  }
  const picker = select('', [['', key('chooseSession')], ...targets.map(entry => [entry.id,
    `${sessionName(entry)} · ${dateText(entry.eventDate)}`])]);
  const preview = node('div', { class: 'stack', role: 'status' });
  function previewMove(destination, candidate) {
    const { expense, before, after } = candidate;
    return node('div', { class: 'stack' }, node('strong', {}, sessionName(destination)),
      node('p', {}, expenseName(expense), ' · ', dateText(expense.expenseDate), ' · ', personName(expense.payerId), ' · ',
        money(expense.totalMinor, destination.currency)),
      node('p', {}, key('totalSpent'), ' ', money(before, destination.currency), ' → ', money(after, destination.currency)));
  }
  picker.addEventListener('change', () => {
    const destination = sessionOf(picker.value);
    const candidate = moveCandidate(model, sessionOf(session.id), destination);
    preview.replaceChildren(candidate ? previewMove(destination, candidate) : key('noMoveDestination'));
  });

  function move(destinationId, expectedExpenseId, reviewedDuplicate, problem) {
    const saved = change(doc => {
      const source = doc.sessions.find(item => item.id === session.id);
      const destination = doc.sessions.find(item => item.id === destinationId);
      const candidate = moveCandidate(doc, source, destination);
      if (!candidate || candidate.expense.id !== expectedExpenseId) return false;
      const match = findDuplicateExpense(doc, candidate.expense, source.currency, candidate.expense.id);
      if (match && match.expense.id !== reviewedDuplicate) return false;
      const stamp = new Date().toISOString();
      destination.expenses.push(candidate.expense);
      destination.currencyLockedAt ??= stamp;
      destination.updatedAt = stamp;
      doc.sessions = doc.sessions.filter(item => item.id !== source.id);
    }, { redraw: false, notify: true, requirePersistent: true });
    if (!saved) {
      problem.textContent = key(storageStatus === 'ready' ? 'noMoveDestination' : 'moveNeedsStorage');
      return false;
    }
    savedToast('expenseMoved');
    navigate(`session/${encoded(destinationId)}`, true);
    return true;
  }

  return dialog({ title: key('moveToSession'), confirmLabel: key('moveExpense'),
    content: [node('p', {}, key('moveBody')), field(key('destinationSession'), picker), preview],
    submit: problem => {
      const source = sessionOf(session.id);
      const destination = sessionOf(picker.value);
      const candidate = moveCandidate(model, source, destination);
      if (!candidate) { problem.textContent = key(picker.value ? 'noMoveDestination' : 'chooseSession'); return false; }
      const { expense } = candidate;
      const match = findDuplicateExpense(model, expense, source.currency, expense.id);
      if (!match) return move(destination.id, expense.id, null, problem);
      confirmDuplicate(ui, match, issue => move(destination.id, expense.id, match.expense.id, issue),
        key('moveSeparate'), previewMove(destination, candidate));
      return false;
    } });
}

function quickActions(session) {
  if (session.kind !== 'quick' || session.status !== 'open' || session.expenses.length !== 1) return null;
  return node('section', { class: 'stack bill-management' }, heading(key('manageBill'), 2),
    button([icon('folder-plus'), node('span', {}, key('convertTitle')), icon('chevron-right')], () => convertQuick(ui, session.id, false), { class: 'navigation-action' }),
    button([icon('arrow-right'), node('span', {}, key('moveToSession')), icon('chevron-right')], () => moveQuickExpense(session), { class: 'navigation-action' }));
}

function sessionPage(session, settlement = false) {
  const ledger = deriveLedger(session);
  const transfers = suggestTransfers(ledger);
  const draft = Object.hasOwn(model.drafts.bySessionId, session.id);
  const open = session.status === 'open';
  const canComplete = open && !draft && Boolean(session.expenses.length) && !transfers.length;
  const addExpense = () => button(labelled('plus', key('addExpense')), () => startExpense(session), { class: 'primary' });
  const reopen = () => button(labelled('rotate-ccw', key('reopen')), () => setComplete(session, false));
  if (settlement) {
    return node('div', { class: 'stack settlement-view' },
      node('div', { class: 'page-heading' }, heading(key('settlement')),
        node('p', { class: 'muted context-subtitle' }, sessionName(session))),
      settlementSection(session, ledger, transfers, node('div', { class: 'stack settlement-completion' },
        session.kind === 'quick' ? link([icon('receipt'), node('span', {}, key('viewExpenseDetails')), icon('chevron-right')], `session/${encoded(session.id)}`, 'button settlement-navigation') : null,
        open && session.kind === 'quick' && !session.expenses.length ? addExpense() : null,
        open ? button(labelled('check', key('complete')), () => setComplete(session, true),
          { class: canComplete ? 'primary' : '', disabled: !canComplete }) : reopen(),
      open && !canComplete ? node('div', { class: 'muted compact-note' },
        !session.expenses.length ? node('p', {}, key('completeNeedsExpense')) : null,
        transfers.length ? node('p', {}, key('completeNeedsSettlement')) : null,
        draft ? node('p', {}, key('completeNeedsDraft')) : null) : null)));
  }
  const roster = session.memberIds.filter(id => !session.inactiveIds.includes(id));
  return node('div', { class: 'stack session-view' }, heading(sessionName(session)), panel(
    node('div', { class: 'section-heading' }, node('p', { class: 'muted compact-note' },
      `${dateText(session.eventDate)} · ${session.currency} · ${key(open ? 'active' : 'completed')}`), overflow(`session-actions-${encoded(session.id)}`, [
      { label: key('modifySession'), icon: 'pencil', run: () => editSession(session) },
      ...(open ? [{ label: key('deleteSession'), icon: 'trash', danger: true, run: () => deleteSession(session) }] : []),
    ], 'session-actions')),
    node('div', { class: 'session-total' }, node('span', { class: 'muted' }, key('totalSpent')), money(ledger.totalMinor, session.currency),
      node('small', {}, sessionMeta(session))),
    node('div', { class: 'actions session-actions' }, open ? (session.kind !== 'quick' || !session.expenses.length ? addExpense() : null) : reopen(),
      link(labelled('arrow-right', key('settle')), `settle/${encoded(session.id)}`, 'button'),
      draft && open ? link(key('resume'), `expense/${encoded(session.id)}`, 'button') : null)),
  expensesSection(session),
  node('section', { class: 'stack roster-overview' },
    heading(key('rosterParticipants'), 2), node('div', { class: 'avatar-grid' }, roster.map(personChip)),
    node('details', { class: 'disclosure' }, node('summary', {}, labelled('users', key('manageParticipants')),
      icon('chevron-down')), renderRoster(ui, session.id))));
}

function transferLine(fromId, toId, amountMinor, currency) {
  return `${personName(fromId)} → ${personName(toId)} · ${formatMoney(amountMinor, currency)}`;
}

function ownCost(person) {
  return person.nominalShareMinor - person.roundingCreditMinor;
}

function spendingTable(ledger, currency) {
  const row = (name, paid, cost, header = false) => node('tr', {},
    node(header ? 'th' : 'td', header ? { scope: 'row' } : {}, name),
    node('td', {}, money(paid, currency)), node('td', {}, money(cost, currency)));
  return node('div', { class: 'spending-table-wrap' }, node('table', { class: 'spending-table' },
    node('thead', {}, node('tr', {}, node('th', { scope: 'col' }, key('participants')),
      node('th', { scope: 'col' }, key('paidUpfront')), node('th', { scope: 'col' }, key('ownCost')))),
    node('tbody', {}, ...ledger.people.map(person => row(personChip(person.id), person.paidMinor, ownCost(person)))),
    node('tfoot', {}, row(key('total'), ledger.totalMinor, ledger.totalMinor, true))));
}

function settlementSection(session, ledger, transfers, completion) {
  const open = session.status === 'open';
  const outstanding = transfers.reduce((sum, entry) => sum + entry.amountMinor, 0);
  const balances = ledger.people.map(person => node('div', { class: 'balance-row' }, personChip(person.id),
    node('span', { class: `balance-value ${person.netMinor > 0 ? 'credit-value' : person.netMinor < 0 ? 'debit-value' : 'muted'}` },
      node('small', {}, key(person.netMinor > 0 ? 'toReceive' : person.netMinor < 0 ? 'toPay' : 'settled')),
      ' ', money(Math.abs(person.netMinor), session.currency))));
  const details = ledger.people.map(person => node('div', { class: 'stack' },
    node('div', { class: 'balance-row' }, personChip(person.id),
      node('span', { class: `balance-value ${person.netMinor > 0 ? 'credit-value' : person.netMinor < 0 ? 'debit-value' : 'muted'}` },
        node('small', {}, key(person.netMinor > 0 ? 'toReceive' : person.netMinor < 0 ? 'toPay' : 'settled')),
        money(Math.abs(person.netMinor), session.currency))),
    node('div', { class: 'detail-grid' },
      ...[[key('paidUpfront'), person.paidMinor], [key('ownCost'), ownCost(person)],
        ...(person.roundingCreditMinor ? [[key('roundingIncluded'), person.roundingCreditMinor]] : []),
        ...(person.paymentsSentMinor ? [[key('sent'), person.paymentsSentMinor]] : []),
        ...(person.paymentsReceivedMinor ? [[key('received'), person.paymentsReceivedMinor]] : [])]
        .map(([label, value]) => node('span', {}, node('small', { class: 'muted' }, label), money(value, session.currency))))));
  const transferRows = transfers.map(entry => node('div', { class: 'transfer-card' },
    node('div', { class: 'transfer-summary' }, node('span', { class: 'transfer-people' },
      node('strong', {}, personName(entry.fromId)), ' ', icon('arrow-right'), node('span', { class: 'sr-only' }, key('to')),
      ' ', node('strong', {}, personName(entry.toId))),
      money(entry.amountMinor, session.currency)),
    open ? actions(button(labelled('check', key('recordSuggested')), () => confirmSuggestedPayment(session, entry), {
      id: `transfer-${encoded(entry.fromId)}-${encoded(entry.toId)}`, class: 'button-soft',
    }), button(key('recordPartial'), () => paymentDialog(session, entry), {
      id: `partial-${encoded(entry.fromId)}-${encoded(entry.toId)}`,
    })) : null));
  const paymentRows = session.payments.map(entry => node('div', { class: 'row between payment-row' },
    node('div', {}, transferLine(entry.fromId, entry.toId, entry.amountMinor, session.currency),
      node('div', { class: 'muted' }, dateText(entry.paymentDate))),
    open ? button(icon('undo-2'), () => confirmPaymentUndo(session, entry),
      { class: 'button-quiet icon-button', 'aria-label': key('undoPayment'), title: key('undoPayment') }) : null));
  const lastPayment = session.payments.at(-1);
  const manual = open && session.memberIds.length > 1 ? button(labelled('plus', key('recordPayment')), () => paymentDialog(session),
    { id: 'manual-repayment', dataset: { testid: 'manual-repayment' } }) : null;
  const more = node('details', { class: 'disclosure settlement-more', open: settlementOptionsOpen },
    node('summary', {}, icon('sliders-horizontal'), node('span', {}, key('moreOptions')), icon('chevron-down')),
  node('div', { class: 'stack' },
    node('section', { class: 'stack' }, heading(key('ledger'), 2), list(balances, 'balances'),
      node('details', { class: 'disclosure inner-disclosure' }, node('summary', {}, labelled('sliders-horizontal', key('balanceDetails')),
        icon('chevron-down')), list(details, 'balance-details'))),
    node('section', { class: 'stack' }, node('div', { class: 'section-heading' }, heading(key('repayments'), 2), manual), list(paymentRows, 'payments', key('noRepayments'))),
    quickActions(session)));
  return node('div', { class: 'stack' },
    node('div', { class: 'settlement-totals' },
      node('div', { class: 'settlement-total', dataset: { testid: 'outstanding-total' } },
        node('span', {}, key('outstandingTotal')), money(outstanding, session.currency)),
      node('div', { class: 'settlement-total' }, node('span', {}, key('totalSpent')), money(ledger.totalMinor, session.currency))),
    node('div', { class: 'settlement-shortcuts' },
      session.kind === 'quick' ? button(labelled('pencil', key('editBill')), () => openExpense(ui, session.id, 'edit', session.expenses[0].id),
        { disabled: !open || !session.expenses.length }) : link(labelled('receipt', key('manageExpenses')), `session/${encoded(session.id)}`, 'button'),
      button(labelled('arrow-up-right', key('shareSummary')), () => shareSummary(session, ledger, transfers, outstanding))),
    node('section', { class: 'stack transfer-section' },
      heading(key('transfers'), 2),
      list(transferRows, 'transfers', key(session.expenses.length ? 'allSettled' : 'noTransfers')),
      open && lastPayment ? actions(button(labelled('undo-2', key('undoLastPayment')), () => confirmPaymentUndo(session, lastPayment),
        { class: 'button-quiet' })) : null),
    node('section', { class: 'panel stack settlement-spending' },
      node('div', { class: 'section-heading' }, heading(key('spendingSummary'), 2),
        node('div', { class: 'spending-total' }, node('small', {}, key('totalSpent')), money(ledger.totalMinor, session.currency))),
      spendingTable(ledger, session.currency)), completion, more);
}

function confirmSuggestedPayment(session, suggested) {
  dialog({ title: key('recordSuggestedTitle'),
    content: node('p', {}, transferLine(suggested.fromId, suggested.toId, suggested.amountMinor, session.currency)),
    submit: problem => {
      const saved = change(doc => {
        const current = doc.sessions.find(item => item.id === session.id);
        if (current?.status !== 'open') return false;
        const stillSuggested = suggestTransfers(deriveLedger(current)).some(entry => entry.fromId === suggested.fromId
          && entry.toId === suggested.toId && entry.amountMinor === suggested.amountMinor);
        if (!stillSuggested) return false;
        const now = new Date().toISOString();
        current.payments.push({ id: createId(doc), fromId: suggested.fromId, toId: suggested.toId,
          amountMinor: suggested.amountMinor, paymentDate: localToday(), createdAt: now });
        current.currencyLockedAt ||= now;
        current.updatedAt = now;
      });
      if (!saved) problem.textContent = key('invalid');
      else savedToast('paymentRecorded');
      return saved;
    } });
}

function paymentDialog(session, suggested) {
  const choices = session.memberIds.map(id => [id, personName(id)]);
  const from = select(suggested?.fromId ?? choices[0][0], choices);
  const to = select(suggested?.toId ?? choices[1][0], choices);
  const amount = textInput('', { inputmode: 'decimal' });
  const outstanding = suggested ? node('p', { class: 'muted', role: 'status' }) : null;
  const warning = node('p', { class: 'notice', role: 'alert', dataset: { testid: 'overpayment-warning' } });
  let verified = null;
  const paymentLimit = () => {
    const current = sessionOf(session.id);
    if (from.value === to.value || !current || current.status !== 'open') throw new Error('Invalid payment');
    const ledger = deriveLedger(current);
    const source = ledger.people.find(person => person.id === from.value);
    const target = ledger.people.find(person => person.id === to.value);
    if (!source || !target) throw new Error('Invalid payment participants');
    const limit = Math.min(Math.max(-source.netMinor, 0), Math.max(target.netMinor, 0));
    if (!suggested || from.value !== suggested.fromId || to.value !== suggested.toId) return limit;
    return suggestTransfers(ledger).find(entry => entry.fromId === from.value && entry.toId === to.value)?.amountMinor ?? 0;
  };
  const preview = () => {
    verified = null;
    amount.removeAttribute('aria-invalid');
    amount.removeAttribute('aria-errormessage');
    warning.textContent = '';
    if (outstanding) outstanding.textContent = '';
    try {
      const limit = paymentLimit();
      if (outstanding) outstanding.replaceChildren(key('outstandingTotal'), ' ', money(limit, session.currency));
      const amountMinor = parseMinor(amount.value, { maxMinor: Number.MAX_SAFE_INTEGER });
      if (amountMinor > limit) warning.textContent = key('overpayment');
    } catch { /* Input can be incomplete. */ }
  };
  for (const input of [from, to, amount]) input.addEventListener('input', preview);
  preview();
  dialog({
    title: key(suggested ? 'recordPartial' : 'recordPayment'), content: [outstanding, field(key('from'), from), field(key('to'), to),
      field(key('amount'), amount), warning],
    fallbackFocus: () => (suggested && document.getElementById(`partial-${encoded(suggested.fromId)}-${encoded(suggested.toId)}`))
      || document.getElementById('manual-repayment'),
    submit: problem => {
      let amountMinor;
      try { amountMinor = parseMinor(amount.value, { maxMinor: Number.MAX_SAFE_INTEGER }); }
      catch {
        amount.setAttribute('aria-invalid', 'true');
        amount.setAttribute('aria-errormessage', problem.id);
        problem.textContent = key('invalidAmount');
        return false;
      }
      const limit = paymentLimit();
      const stamp = JSON.stringify([from.value, to.value, amountMinor, limit, raw]);
      if (amountMinor > limit && verified !== stamp) {
        if (!warning.textContent) warning.textContent = key('overpayment');
        verified = stamp;
        problem.textContent = key('overpaymentConfirm');
        return false;
      }
      const saved = change(doc => {
        const current = doc.sessions.find(item => item.id === session.id);
        if (current?.status !== 'open') return false;
        const now = new Date().toISOString();
        current.payments.push({ id: createId(doc), fromId: from.value, toId: to.value, amountMinor,
          paymentDate: localToday(), createdAt: now });
        current.currencyLockedAt ||= now;
        current.updatedAt = now;
      }, { notify: true });
      if (!saved) problem.textContent = key('invalid');
      else savedToast('paymentRecorded');
      return saved;
    },
  });
}

function confirmPaymentUndo(session, payment) {
  dialog({ title: key('undoPayment'), content: node('p', {}, transferLine(payment.fromId, payment.toId, payment.amountMinor, session.currency)),
    submit: () => change(doc => {
      const current = doc.sessions.find(item => item.id === session.id);
      if (current?.status !== 'open') return false;
      current.payments = current.payments.filter(item => item.id !== payment.id);
      current.updatedAt = new Date().toISOString();
    }, { notify: true }),
  });
}

function shareSummary(session, ledger, transfers, outstanding) {
  const { currency } = session;
  const format = { value: 'simple' };
  const theme = { value: model.preferences.theme };
  const language = { value: model.preferences.language };
  function segments(label, state, choices) {
    const controls = choices.map(([value, text]) => button(text, () => {
      state.value = value;
      updateShare();
    }, { 'aria-pressed': String(state.value === value) }));
    const group = node('div', { class: 'share-segment-control' }, node('span', { class: 'share-control-label' }, label),
      node('div', { class: 'segments share-segments', role: 'group', 'aria-label': label }, controls));
    group.update = () => controls.forEach((control, index) => control.setAttribute('aria-pressed', String(state.value === choices[index][0])));
    return group;
  }
  const formatControl = segments(key('summaryFormat'), format, [['simple', key('summarySimple')], ['detailed', key('summaryDetailed')], ['visual', key('summaryVisual')]]);
  const languageControl = segments(key('shareLanguage'), language, [['en', 'English'], ['th', 'ไทย']]);
  const themeField = segments(key('shareTheme'), theme, [['light', key('light')], ['dark', key('dark')]]);
  const formatDescription = node('p', { class: 'share-format-description muted' });
  let visualMode = 'settlement';
  const modeButtons = ['settlement', 'spending', 'both'].map(mode => button(key(mode === 'settlement' ? 'visualSettlement' : mode === 'spending' ? 'visualSpending' : 'both'), () => {
    visualMode = mode;
    updateShare();
  }, { 'aria-pressed': mode === 'settlement' ? 'true' : 'false' }));
  const modeControl = node('div', { class: 'visual-mode-control' }, node('span', {}, key('visualContent')),
    node('div', { class: 'segments visual-mode-segments', role: 'group', 'aria-label': key('visualContent') }, modeButtons));
  const shareKey = (name, values) => t(language.value, name, values);
  const shareName = id => displayPersonName(id, language.value);
  const shareDate = date => formatDate(date, language.value);
  const title = () => session.name || shareKey(session.kind === 'quick' ? 'quick' : 'newSession');
  const amount = minor => formatMinor(minor, currency);
  const transfer = entry => `${shareName(entry.fromId)} → ${shareName(entry.toId)} · ${amount(entry.amountMinor)}`;
  const preview = node('textarea', { class: 'summary', readOnly: true });
  const previewField = field(key('summaryPreview'), preview);
  const hint = node('p', { class: 'notice', role: 'status' });
  const visual = node('div', { class: 'stack', hidden: true });
  const imageActions = node('div', { class: 'share-image-actions' });
  const includeSpending = node('input', { type: 'checkbox' });
  const spendingOption = node('label', { class: 'share-spending-option' }, includeSpending, ' ', key('includeSpending'));
  const saveImageButton = button(key('saveImage'), () => void saveImage());
  const copyImageButton = button(key('copyImage'), () => void copyImage(), { class: 'primary' });
  imageActions.append(saveImageButton, copyImageButton);

  function textSummary(detailed) {
    const headingLine = `${title()} (${shareKey('total')} ${amount(ledger.totalMinor)})`;
    const remaining = ['', shareKey('transfers'), ...(transfers.length ? transfers.map(transfer) : [shareKey('noTransfers')])];
    if (!detailed) return [headingLine, ...remaining].join('\n');
    return [headingLine, shareDate(session.eventDate), '', `${shareKey('expenses')} (${session.expenses.length})`,
      ...session.expenses.map((expense, index) => `${index + 1}. ${expense.description || shareKey('expense')} · ${shareKey('paidByLabel')} ${shareName(expense.payerId)} · ${amount(expense.totalMinor)}`),
      ...(includeSpending.checked ? ['', shareKey('spendingSummary'),
        ...ledger.people.map(person => `${shareName(person.id)} · ${shareKey('paidUpfront')}: ${amount(person.paidMinor)} · ${shareKey('ownCost')}: ${amount(ownCost(person))}`),
        `${shareKey('total')} · ${shareKey('paidUpfront')}: ${amount(ledger.totalMinor)} · ${shareKey('ownCost')}: ${amount(ledger.totalMinor)}`] : []),
      ...remaining].join('\n');
  }

  function visualCard() {
    const count = ledger.people.length;
    const showSettlement = visualMode !== 'spending';
    const showSpending = visualMode !== 'settlement';
    const rows = transfers.map(entry => node('div', { class: 'visual-transfer' },
      node('span', { class: 'visual-transfer-names' }, node('strong', {}, shareName(entry.fromId)),
        node('span', { 'aria-hidden': 'true' }, ' → '), node('span', { class: 'sr-only' }, ` ${shareKey('to')} `),
        node('strong', {}, shareName(entry.toId))), money(entry.amountMinor, currency)));
    return node('article', { class: 'visual-share-card stack', lang: language.value,
      dataset: { testid: 'visual-share-card', shareTheme: theme.value, visualMode } },
    node('div', { class: 'share-brand' }, node('img', { src: logoUrl, alt: '', width: '24', height: '24' }), 'Neptally'),
    heading(title(), 3),
    node('p', { class: 'share-caption' }, node('time', { datetime: session.eventDate }, shareDate(session.eventDate)), ' · ',
      shareKey(count === 1 ? 'onePerson' : 'peopleCount', { count }), ' · ',
      shareKey('expenseCount', { count: session.expenses.length }), ' · ', currency),
    node('div', { class: 'visual-share-totals' },
      node('div', { class: 'visual-primary-total' }, node('small', {}, shareKey(showSettlement ? 'outstandingTotal' : 'totalSpent')),
        money(showSettlement ? outstanding : ledger.totalMinor, currency)),
      showSettlement ? node('div', { class: 'visual-secondary-total' }, node('small', {}, shareKey('totalSpent')), money(ledger.totalMinor, currency)) : null),
    showSettlement ? node('section', { class: 'stack visual-settlement' }, heading(shareKey('transfers'), 3),
      transfers.length ? list(rows, 'visual-transfers') : node('p', { class: 'visual-settled' }, shareKey(session.expenses.length ? 'allSettled' : 'noTransfers'))) : null,
    showSpending ? node('section', { class: 'stack visual-spending' }, heading(shareKey('spendingSummary'), 3),
      node('div', { class: 'spending-table-wrap' }, node('table', { class: 'spending-table' },
        node('thead', {}, node('tr', {}, node('th', { scope: 'col' }, shareKey('participants')),
          node('th', { scope: 'col' }, shareKey('paidUpfront')), node('th', { scope: 'col' }, shareKey('ownCost')))),
        node('tbody', {}, ledger.people.map(person => node('tr', {}, node('td', {}, shareName(person.id)),
          node('td', {}, money(person.paidMinor, currency)), node('td', {}, money(ownCost(person), currency))))),
        node('tfoot', {}, node('tr', {}, node('th', { scope: 'row' }, shareKey('total')),
          node('td', {}, money(ledger.totalMinor, currency)), node('td', {}, money(ledger.totalMinor, currency))))))) : null);
  }

  function updateShare() {
    const showVisual = format.value === 'visual';
    formatControl.update(); languageControl.update(); themeField.update();
    formatDescription.textContent = key(format.value === 'simple' ? 'simpleDescription' : format.value === 'detailed' ? 'detailedDescription' : 'visualDescription');
    const copyButton = modal.querySelector('button[type="submit"]');
    copyButton.hidden = showVisual;
    copyButton.disabled = showVisual;
    copyButton.parentElement.classList.toggle('dialog-pair', !showVisual);
    previewField.hidden = showVisual;
    themeField.hidden = !showVisual;
    modeControl.hidden = !showVisual;
    modeButtons.forEach((control, index) => control.setAttribute('aria-pressed', String(['settlement', 'spending', 'both'][index] === visualMode)));
    spendingOption.hidden = format.value !== 'detailed';
    visual.hidden = !showVisual;
    imageActions.hidden = !showVisual;
    hint.textContent = '';
    if (showVisual) {
      visual.replaceChildren(visualCard());
    } else {
      visual.replaceChildren();
      preview.value = textSummary(format.value === 'detailed');
      preview.lang = language.value;
      preview.scrollTop = 0;
    }
  }
  // Keep the confirmation within the original button and announce only completed copies.
  function showCopied(control) {
    if (!control.originalCopyContent) {
      control.originalCopyContent = [...control.childNodes];
      control.originalCopyMinWidth = control.style.minWidth;
      control.originalCopyMinHeight = control.style.minHeight;
      const bounds = control.getBoundingClientRect();
      control.style.minWidth = bounds.width + 'px';
      control.style.minHeight = bounds.height + 'px';
    }
    control.replaceChildren(...labelled('check', key('copySuccess')));
    clearTimeout(control.copyTimer);
    control.copyTimer = setTimeout(() => {
      control.replaceChildren(...control.originalCopyContent);
      control.style.minWidth = control.originalCopyMinWidth;
      control.style.minHeight = control.originalCopyMinHeight;
      control.originalCopyContent = null;
    }, 2000);
  }

  let copying = false;
  async function copy() {
    if (copying) return;
    copying = true;
    const control = modal.querySelector('button[type="submit"]');
    try {
      await navigator.clipboard.writeText(preview.value);
      if (preview.isConnected && modal.open) { hint.textContent = ''; showCopied(control); }
    } catch {
      if (!preview.isConnected || !modal.open) return;
      hint.textContent = key('selectSummary');
      preview.focus();
      preview.select();
    } finally { copying = false; }
  }

  // Render from the same ledger and transfers as the Visual card, never from viewport pixels.
  async function imageBlob() {
    if (document.fonts?.ready) await document.fonts.ready;
    const logo = new Image();
    await new Promise((resolve, reject) => {
      logo.onload = resolve;
      logo.onerror = () => reject(new Error('Logo unavailable'));
      logo.src = logoUrl;
    });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    const width = 600, padding = 30, lineHeight = 26;
    const locale = language.value;
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(locale, { granularity: 'grapheme' }) : null;
    const wrap = (value, maxWidth, font) => {
      context.font = font;
      const units = segmenter ? [...segmenter.segment(String(value))].map(part => part.segment) : Array.from(String(value));
      const lines = []; let line = '';
      for (const unit of units) {
        if (line && context.measureText(line + unit).width > maxWidth) { lines.push(line); line = ''; }
        line += unit;
      }
      if (line || !lines.length) lines.push(line);
      return lines;
    };
    const dark = theme.value === 'dark';
    const colors = dark ? { bg: '#151f2e', wash: '#223a55', border: '#40536b', text: '#e5edf5', muted: '#b3c3d2', green: '#81d8a3' }
      : { bg: '#f6f8fb', wash: '#e9f2fc', border: '#c8d4e2', text: '#18283b', muted: '#52647a', green: '#176a3a' };
    const showSettlement = visualMode !== 'spending';
    const showSpending = visualMode !== 'settlement';
    const meta = shareDate(session.eventDate) + ' · ' + shareKey(ledger.people.length === 1 ? 'onePerson' : 'peopleCount', { count: ledger.people.length })
      + ' · ' + shareKey('expenseCount', { count: session.expenses.length }) + ' · ' + currency;
    // Measure the entire document first, then paint it at full height, independent of the preview viewport.
    function draw(paint) {
      let y = 42;
      const text = (value, x, at, font, color, align = 'left', maxWidth) => {
        context.font = font; context.fillStyle = color; context.textAlign = align;
        if (paint) {
          if (maxWidth == null) context.fillText(value, x, at);
          else context.fillText(value, x, at, maxWidth);
        }
      };
      const lines = (value, x, maxWidth, font, color, step = lineHeight) => {
        for (const line of wrap(value, maxWidth, font)) { text(line, x, y, font, color); y += step; }
      };
      const divider = () => { if (paint) { context.strokeStyle = colors.border; context.beginPath(); context.moveTo(padding, y); context.lineTo(width - padding, y); context.stroke(); } };
      if (paint) { context.fillStyle = colors.bg; context.fillRect(0, 0, width, canvas.height / 2); }
      if (paint) context.drawImage(logo, padding, y - 20, 26, 26);
      text('Neptally', padding + 34, y, '700 18px system-ui, sans-serif', colors.muted); y += 42;
      lines(title(), padding, width - 2 * padding, '700 25px system-ui, sans-serif', colors.text, 34);
      lines(meta, padding, width - 2 * padding, '16px system-ui, sans-serif', colors.muted, 24);
      y += 12;
      const boxHeight = showSettlement ? 132 : 86;
      if (paint) {
        context.fillStyle = colors.wash;
        context.beginPath();
        context.roundRect(padding, y, width - 2 * padding, boxHeight, 12);
        context.fill();
      }
      text(shareKey(showSettlement ? 'outstandingTotal' : 'totalSpent'), padding + 14, y + 25, '15px system-ui, sans-serif', colors.muted);
      text(formatMoney(showSettlement ? outstanding : ledger.totalMinor, currency), padding + 14, y + 57,
        '700 26px system-ui, sans-serif', colors.text, 'left', width - 2 * padding - 28);
      if (showSettlement) {
        if (paint) { context.strokeStyle = colors.border; context.beginPath(); context.moveTo(padding + 14, y + 78); context.lineTo(width - padding - 14, y + 78); context.stroke(); }
        text(shareKey('totalSpent'), padding + 14, y + 108, '16px system-ui, sans-serif', colors.muted);
        text(formatMoney(ledger.totalMinor, currency), width - padding - 14, y + 108, '700 16px system-ui, sans-serif', colors.text, 'right', 240);
      }
      y += boxHeight + 30;
      if (showSettlement) {
        text(shareKey('transfers'), padding, y, '700 19px system-ui, sans-serif', colors.text); y += 14;
        if (!transfers.length) { y += 28; lines(shareKey(session.expenses.length ? 'allSettled' : 'noTransfers'), padding, width - 2 * padding, '16px system-ui, sans-serif', colors.green); }
        for (const entry of transfers) {
          divider(); y += 23;
          const start = y;
          lines(shareName(entry.fromId) + ' → ' + shareName(entry.toId), padding, 365, '16px system-ui, sans-serif', colors.text);
          text(formatMoney(entry.amountMinor, currency), width - padding, start, '700 16px system-ui, sans-serif', colors.text, 'right', 145);
          y += 5;
        }
      }
      if (showSpending) {
        y += 30; text(shareKey('spendingSummary'), padding, y, '700 19px system-ui, sans-serif', colors.text); y += 30;
        text(shareKey('participants'), padding, y, '14px system-ui, sans-serif', colors.muted, 'left', 220);
        text(shareKey('paidUpfront'), 425, y, '14px system-ui, sans-serif', colors.muted, 'right', 130);
        text(shareKey('ownCost'), width - padding, y, '14px system-ui, sans-serif', colors.muted, 'right', 130); y += 15;
        const spendingRows = [...ledger.people.map(person => [shareName(person.id), person.paidMinor, ownCost(person)]),
          [shareKey('total'), ledger.totalMinor, ledger.totalMinor]];
        for (const [index, [name, paid, cost]] of spendingRows.entries()) {
          divider(); y += 23; const start = y;
          const total = index === spendingRows.length - 1;
          lines(name, padding, 245, total ? '700 16px system-ui, sans-serif' : '16px system-ui, sans-serif', colors.text);
          text(formatMoney(paid, currency), 425, start, total ? '700 16px system-ui, sans-serif' : '16px system-ui, sans-serif', colors.text, 'right', 135);
          text(formatMoney(cost, currency), width - padding, start, '700 16px system-ui, sans-serif', colors.text, 'right', 135);
          y += 5;
        }
      }
      return y + padding;
    }
    const height = draw(false);
    if (height > 16000) throw new Error('Summary too large');
    canvas.width = width * 2; canvas.height = Math.ceil(height * 2);
    context.scale(2, 2);
    draw(true);
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png'));
  }

  async function saveImage() {
    try {
      const blob = await imageBlob();
      const url = URL.createObjectURL(blob);
      const anchor = node('a', { href: url, download: 'neptally-summary.png' });
      document.body.append(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      hint.textContent = '';
    } catch { hint.textContent = key('imageSaveFailed'); }
  }

  async function copyImage() {
    if (copying) return;
    copying = true;
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('Clipboard unavailable');
      // Promise-valued data preserves the user gesture for browsers requiring it.
      const png = imageBlob();
      // Some clipboard implementations reject before consuming the promised image.
      png.catch(() => {});
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      if (copyImageButton.isConnected && modal.open) { hint.textContent = ''; showCopied(copyImageButton); }
    } catch { if (modal.open) hint.textContent = key('imageCopyFailed'); }
    finally { copying = false; }
  }
  dialog({ title: key('shareSummary'), confirmLabel: key('copy'), hideCancel: true,
    content: [formatControl, formatDescription, node('div', { class: 'share-controls' }, languageControl, themeField),
      modeControl, spendingOption, node('div', { class: 'share-preview' }, previewField, visual), hint],
    submit: () => { if (format.value !== 'visual') void copy(); return false; } });
  const form = modal.querySelector('form');
  form.classList.add('share-dialog-form');
  const titleElement = form.querySelector('h2');
  const bottomActions = form.lastElementChild;
  const closeControl = bottomActions.querySelector('button[type="button"]');
  const shareHeader = node('div', { class: 'share-dialog-header' });
  titleElement.before(shareHeader);
  shareHeader.append(titleElement, closeControl);
  bottomActions.prepend(imageActions);
  includeSpending.addEventListener('change', updateShare);
  updateShare();
}

function render(focus = false, view = null) {
  if (!model) return;
  dismissSuggestions();
  readViewState = null;
  openMenu?.close();
  const rawRoute = location.hash.slice(1) || 'home';
  if (repeatedEntry?.route !== rawRoute) repeatedEntry = null;
  const [route, value] = rawRoute.split('/');
  settlementOptionsOpen = renderRoute === rawRoute && Boolean(main.querySelector('.settlement-more[open]'));
  if (renderRoute && renderRoute !== rawRoute && rawRoute !== 'main') expenseUndo = null;
  renderRoute = rawRoute;
  let page = null;
  let contextual = false;
  let destination = 'home';
  let backLabel = key('back');
  if (['corrupt', 'unsupported'].includes(storageStatus)) page = heading('Neptally');
  else {
    try {
      const id = decodeURIComponent(value || '');
      const session = sessionOf(id);
      if (route === 'people') page = peoplePage(view);
      else if (route === 'history') page = historyPage();
      else if (route === 'settings') page = settingsPage();
      else if (route === 'help') {
        const index = value !== undefined && /^[0-5]$/.test(value) ? Number(value) : null;
        page = helpPage(index);
        contextual = true;
        destination = index === null ? (history.state?.neptallyOrigin === 'settings' ? 'settings' : 'home') : 'help';
      } else if (route === 'setup') {
        page = renderSetup(ui, id === 'quick' ? 'quick' : 'session', view);
        contextual = true;
      } else if (session && ['session', 'settle', 'expense'].includes(route)) {
        page = route === 'expense' && session.status === 'open'
          ? renderExpense(ui, id, repeatedEntry?.expenseDefaults, view) : sessionPage(session, route === 'settle');
        contextual = true;
        const origin = history.state?.neptallyOrigin;
        destination = mainTabs.includes(origin) ? origin : 'home';
        if ((route === 'expense' && session.status === 'open') || (route === 'settle'
          && (session.kind === 'session' || history.state?.neptallyBackToDetails))) {
          destination = `session/${encoded(id)}`;
          if (route === 'settle') backLabel = key('backToSession');
        }
      }
      else page = home();
    } catch (error) {
      console.error(error);
      page = panel(heading('Neptally'), node('p', { role: 'alert' }, key('appError')), link(key('home'), 'home'));
    }
  }
  drawChrome(contextual ? route : mainTabs.includes(route) ? route : 'home', contextual);
  document.body.classList.toggle('editing-expense', Boolean(page?.matches('.expense-form') || page?.querySelector('.expense-form')));
  let contextHeader = null;
  if (contextual) {
    const title = page.querySelector('h1');
    const titleGroup = title.parentElement;
    const subtitle = page.querySelector('.context-subtitle');
    contextHeader = node('div', { class: 'context-header' },
      button(icon('arrow-left'), () => navigate(destination, true), {
        class: 'button-quiet icon-button', 'aria-label': backLabel, title: backLabel,
      }), node('div', { class: 'context-title' }, title, subtitle), headerShortcuts());
    if (titleGroup.classList.contains('page-heading') && !titleGroup.childElementCount) titleGroup.remove();
  }
  main.replaceChildren(node('div', { class: 'stack' },
    contextHeader,
    banner(), navigator.onLine ? null : node('p', { class: 'notice', role: 'status' }, key('offline')), page));
  if (focus && !modal.open) main.focus({ preventScroll: true });
}

window.addEventListener('popstate', () => {
  if (modal.open) modal.close();
  entryDepth = Number(history.state?.neptallyDepth || 0);
  render(true);
});
window.addEventListener('hashchange', () => {
  if (location.hash !== '#main' && renderRoute !== location.hash.slice(1)) render(true);
});
document.getElementById('skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
window.addEventListener('storage', event => {
  if (['corrupt', 'unsupported', 'blocked'].includes(storageStatus)) return;
  if ((event.key === STORAGE_KEY || event.key === null) && event.newValue !== raw) {
    storageStatus = 'stale';
    paintBanner();
  }
});
window.addEventListener('online', () => render());
window.addEventListener('offline', () => render());
window.addEventListener('beforeunload', event => {
  if (storageStatus === 'blocked' || storageStatus === 'stale') {
    event.preventDefault();
    event.returnValue = '';
  }
});
if (window.visualViewport) {
  const updateViewport = () => {
    const focused = document.activeElement;
    const editing = focused && (focused.matches('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="file"])') || focused.isContentEditable);
    const inset = Math.max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop);
    const keyboardOpen = visualViewport.scale === 1 && window.innerHeight - visualViewport.height > 150
      && (editing || document.documentElement.classList.contains('keyboard-open'));
    document.documentElement.classList.toggle('keyboard-open', Boolean(keyboardOpen));
    document.documentElement.style.setProperty('--available-height', `${visualViewport.height}px`);
    document.documentElement.style.setProperty('--keyboard-inset', `${keyboardOpen ? inset : 0}px`);
  };
  visualViewport.addEventListener('resize', updateViewport);
  visualViewport.addEventListener('scroll', updateViewport);
  document.addEventListener('focusin', updateViewport);
  document.addEventListener('focusout', () => setTimeout(updateViewport, 0));
  updateViewport();
}
render();
