import { t, formatMinor, formatMoney, formatDate, localToday, guide } from './language.js';
import { parseMinor, deriveLedger, suggestTransfers } from './calculations.js';
import { STORAGE_KEY, createId, loadDocument, saveDocument, validateDocument, exportDocument, prepareRestore, applyRestore } from './storage.js';
import { renderSetup, renderExpense, renderRoster, openSetup, openExpense, convertQuick } from './expenses.js';

export const VERSION = '0.4.6';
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
const button = (label, onClick, options = {}) => node('button', { type: 'button', ...options, onclick: event => {
  // A touch activation in WebKit can leave focus on the previous element.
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
const personName = id => {
  const person = model.people.find(entry => entry.id === id);
  if (!person) return key('people');
  const name = person.name || key('self');
  const same = model.people.filter(entry => (entry.name || key('self')) === name);
  return same.length > 1 ? `${name} · ${same.indexOf(person) + 1}` : name;
};
function avatar(id) {
  const name = model.people.find(person => person.id === id)?.name?.trim() || key('self');
  const initials = name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  return node('span', { class: 'avatar', 'aria-hidden': 'true' },
    initials || '•');
}

function personChip(id) {
  return node('span', { class: 'person-chip' }, avatar(id), node('span', {}, personName(id)));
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
    }, { class: item.danger ? 'danger' : '' })));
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
    content.querySelector('button')?.focus({ preventScroll: true });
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
    const state = { neptallyDepth: entryDepth };
    if (replace) history.replaceState(state, '', hash);
    else history.pushState(state, '', hash);
  }
  render(true);
  window.scrollTo(0, 0);
}

function dialog({ title, content, confirmLabel = key('confirm'), submit, extra, hideCancel = false, fallbackFocus }) {
  if (modal.open) modal.close();
  const trigger = document.activeElement;
  const problem = node('p', { class: 'notice', role: 'alert' });
  const form = node('form', { class: 'stack' });
  const cancel = button(key(hideCancel ? 'close' : 'cancel'), () => modal.close());
  cancel.autofocus = true;
  const primary = submit ? node('button', { class: 'primary', type: 'submit' }, confirmLabel) : null;
  form.append(node('h2', { id: 'dialog-title' }, title), ...[content].flat().filter(Boolean), problem,
    actions(extra, cancel, primary));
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
  cancel.focus({ preventScroll: true });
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

function change(mutator, { redraw = true, notify = false } = {}) {
  if (storageStatus === 'corrupt' || storageStatus === 'unsupported') return false;
  const proposal = structuredClone(model);
  try {
    if (mutator(proposal) === false) return false;
    validateDocument(proposal);
    if (storageStatus === 'blocked' || storageStatus === 'stale') model = proposal;
    else acceptSave(saveDocument(driver, proposal, raw), notify);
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

function saveSetting(update, success) {
  const applied = change(update);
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
  id: (document = model, reserved = []) => createId(document, reserved),
};

function drawChrome(route) {
  const prefs = model.preferences;
  document.documentElement.lang = prefs.language;
  document.documentElement.dataset.theme = prefs.theme;
  document.getElementById('skip').textContent = key('skip');
  const brand = link([node('img', { src: './assets/logo.svg', alt: '' }), 'Neptally'], 'home', 'logo');
  const theme = button(icon(prefs.theme === 'dark' ? 'sun' : 'moon'), () => {
    saveSetting(doc => { doc.preferences.theme = prefs.theme === 'dark' ? 'light' : 'dark'; });
    document.getElementById('theme-toggle')?.focus();
  }, { id: 'theme-toggle', class: 'button-quiet icon-button', 'aria-label': key('theme'), title: key('theme') });
  const lang = button(prefs.language.toUpperCase(), () => {
    saveSetting(doc => { doc.preferences.language = prefs.language === 'en' ? 'th' : 'en'; });
    document.getElementById('language-toggle')?.focus();
  }, { id: 'language-toggle', class: 'button-quiet icon-button', 'aria-label': key('language'), title: key('language') });
  header.replaceChildren(node('div', { class: 'top-inner' }, brand,
    node('div', { class: 'tools' }, theme, lang)));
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
  if (model.drafts.setup) drafts.push(link(`${key('resume')} · ${key(model.drafts.setup.kind === 'quick' ? 'quick' : 'newSession')}`, `setup/${model.drafts.setup.kind}`));
  if (model.drafts.quick && model.drafts.setup?.kind !== 'quick') {
    drafts.push(link(`${key('resume')} · ${key('quick')}`, 'setup/quick'));
  }
  for (const id of Object.keys(model.drafts.bySessionId)) {
    const session = sessionOf(id);
    if (session) drafts.push(link(`${key('resume')} · ${sessionName(session)}`, `expense/${encoded(id)}`));
  }
  const sessions = model.sessions.filter(session => session.status === 'open');
  const people = model.people.filter(person => person.id !== model.preferences.selfPersonId && !person.archived);
  return node('div', { class: 'stack home-view' }, hero,
    node('div', { class: 'start-cards' }, card('quick', 'quickHint', 'zap', 'quick'),
      card('newSession', 'sessionHint', 'folder-plus', 'session')),
    drafts.length ? panel(heading(key('drafts'), 2), list(drafts)) : null,
    node('section', { class: 'stack', 'aria-label': key('activeSessions') },
      node('div', { class: 'section-heading' }, heading(key('activeSessions'), 2), sessions.length ? node('span', { class: 'muted' }, sessions.length.toString()) : null),
      list(sessionLinks(sessions), 'active-sessions', key(model.sessions.length ? 'homeNoActive' : 'homeNoSessions'))),
    node('section', { class: 'stack' }, node('div', { class: 'section-heading' }, heading(key('savedPeople'), 2),
      link(labelled('chevron-right', key('people')), 'people', 'button-quiet people-link')),
    people.length ? node('div', { class: 'choices avatars' }, people.slice(0, 8).map(person =>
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
      return link([icon(session.kind === 'quick' ? 'receipt' : 'folder'),
        node('span', { class: 'session-row-name' }, node('strong', {}, sessionName(session)), node('small', {}, meta)),
        node('span', { class: 'session-row-balance' }, money(ledger.totalMinor, session.currency), node('small', {}, key(status))),
        icon('chevron-right')], `session/${encoded(session.id)}`, 'session-row');
    });
}

function historyPage() {
  const current = historyFilter === 'all' ? model.sessions :
    model.sessions.filter(session => session.status === (historyFilter === 'active' ? 'open' : 'completed'));
  return node('div', { class: 'stack history-view' }, heading(labelled('rotate-ccw', key('history'))),
    node('div', { class: 'history-filters', role: 'group', 'aria-label': key('history') }, ['all', 'active', 'completed'].map(name => button(key(name), () => {
      historyFilter = name;
      render();
      document.getElementById(`history-${name}`)?.focus();
    }, { id: `history-${name}`, 'aria-pressed': String(historyFilter === name) }))),
    list(sessionLinks(current), 'history-sessions', key(historyFilter === 'all' ? 'emptyHistory' : historyFilter === 'active' ? 'emptyHistoryActive' : 'emptyHistoryCompleted')));
}

function peoplePage() {
  const others = model.people.filter(person => person.id !== model.preferences.selfPersonId);
  const newName = textInput('', { maxlength: 160, required: true });
  const create = node('form', { class: 'stack', onsubmit: event => {
    event.preventDefault();
    const name = newName.value.trim();
    if (name && change(doc => {
      const now = new Date().toISOString();
      doc.people.push({ id: createId(doc), name, archived: false, createdAt: now, updatedAt: now });
    })) toast(key(storageStatus === 'ready' ? 'personAdded' : 'settingNotSaved'), storageStatus === 'ready' ? 'success' : 'error');
  } }, field(key('newPerson'), newName), actions(node('button', { class: 'primary', type: 'submit' }, key('addPerson'))));
  const people = others.map(person => node('div', { class: 'row between' }, node('span', { class: 'row' }, personChip(person.id),
    person.archived ? ` · ${key('archived')}` : ''),
  actions(button(icon('pencil'), () => rename(person, 'person'), {
    id: `rename-person-${encoded(person.id)}`, class: 'button-quiet icon-button', 'aria-label': key('rename'), title: key('rename'),
  }), button(icon(person.archived ? 'undo-2' : 'folder'), () => change(doc => {
      const current = doc.people.find(entry => entry.id === person.id);
      current.archived = !current.archived;
      current.updatedAt = new Date().toISOString();
    }), { class: 'button-quiet icon-button', 'aria-label': key(person.archived ? 'restore' : 'archive'),
      title: key(person.archived ? 'restore' : 'archive') }))));
  const groupName = textInput('', { maxlength: 160, required: true });
  const choices = model.people.filter(person => !person.archived).map(person => {
    const check = node('input', { type: 'checkbox', value: person.id });
    return [check, node('label', { class: 'check' }, check, personName(person.id))];
  });
  const groups = model.groups.map(group => node('div', { class: 'row between' },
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
  } }, field(key('groupName'), groupName), node('fieldset', {}, node('legend', {}, key('participants')),
    node('div', { class: 'choices' }, choices.map(([, label]) => label))),
    actions(node('button', { type: 'submit' }, key('saveGroup'))));
  return node('div', { class: 'stack' }, node('header', { class: 'page-heading' }, heading(labelled('user-round', key('people'))),
    node('p', { class: 'muted' }, key('peopleHint'))),
    panel(heading(key('savedPeople'), 2),
      node('div', { class: 'row between' }, node('span', { class: 'row' }, personChip(model.preferences.selfPersonId), node('small', {}, key('self'))),
        button(labelled('pencil', key('edit')), editProfile, { class: 'button-quiet' })),
      list(people, 'contacts', key('emptyPeople')), create),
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
    const control = select(prefs[property], options, { id: 'setting-' + property, onchange: event => {
      const value = event.target.value;
      saveSetting(doc => { doc.preferences[property] = value; }, success);
      document.getElementById('setting-' + property)?.focus();
    } });
    const row = field(labelled(symbol, key(label)), control);
    row.classList.add('settings-row');
    return row;
  };
  const disclosure = (label, symbol, content) => node('details', {},
    node('summary', { class: 'settings-row' }, labelled(symbol, key(label)), icon('chevron-down')),
    node('div', { class: 'settings-detail' }, content));
  const restore = node('input', { type: 'file', accept: '.json,application/json', onchange: async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const prepared = prepareRestore(await file.text(), model, raw);
      dialog({
        title: key('restoreTitle'), content: node('p', {}, key('restoreBody', prepared.counts)),
        confirmLabel: key('restore'), extra: button(key('export'), () => download(prepared.backup)),
        submit: problem => {
          if (storageStatus === 'blocked') {
            model = prepared.document;
          } else if (storageStatus === 'stale') {
            problem.textContent = key('stale');
            return false;
          } else {
            const result = applyRestore(driver, prepared);
            if (result.status !== 'saved') {
              storageStatus = result.status;
              paintBanner();
              problem.textContent = key(result.status === 'stale' ? 'stale' : 'temporary');
              return false;
            }
            acceptSave(result, false);
            toast(key('backupRestored'));
          }
          expenseUndo = null;
          navigate('home', true);
          return true;
        },
      });
    } catch { toast(key('invalidBackup'), true); }
  } });
  const restoreAction = field(labelled('upload', key('restoreBackup')), restore);
  restoreAction.className = 'button file-action settings-row';
  return node('div', { class: 'stack settings-page' }, heading(labelled('settings', key('settings'))),
    group(key('profileSection'), node('div', { class: 'settings-row' },
      personChip(self.id),
      button(key('edit'), editProfile, { id: 'edit-profile', class: 'button-quiet' }))),
    group(key('preferences'),
      preference('appearance', 'moon', 'theme', [['light', key('light')], ['dark', key('dark')]]),
      preference('language', 'sliders-horizontal', 'language', [['en', 'English'], ['th', 'ไทย']]),
      preference('defaultCurrency', 'receipt', 'defaultCurrency', [['CNY', '¥ CNY'], ['THB', '฿ THB']], 'currencySaved')),
    group(key('dataBackup'), button(labelled('download', key('exportBackup')), () => {
      try { exportCurrent(); toast(key('backupStarted'), 'info'); }
      catch { toast(key('exportFailed'), true); }
    }, { class: 'button-quiet settings-row' }), restoreAction,
    disclosure('privacyStorage', 'info', node('p', {}, key('privacy')))),
    group(key('support'), disclosure('guide', 'info', node('div', { class: 'stack guide-body' },
      guide[prefs.language].map(([title, body]) => node('section', {}, heading(title, 3), node('p', {}, body))))),
    node('div', { class: 'settings-row' }, node('span', {}, labelled('info', key('version'))), node('span', { class: 'muted' }, VERSION))));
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
  dialog({ title: key('deleteSession'), content: node('p', {}, key('deleteSessionBody')),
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
  const rows = session.expenses.map(expense => node('div', { class: 'expense-row' },
    icon('receipt'), node('div', { class: 'row-copy' }, node('strong', {}, expenseName(expense)), node('div', { class: 'muted' },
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
      node('header', { class: 'page-heading' }, heading(key('settlement')),
        node('p', { class: 'muted' }, `${sessionName(session)} · ${session.currency} · ${sessionMeta(session)}`),
        node('p', { class: 'muted' }, `${key('totalSpent')} `, money(ledger.totalMinor, session.currency))),
      settlementSection(session, ledger, transfers),
      node('div', { class: 'stack' }, actions(
        link(labelled('arrow-left', key('backToSession')), `session/${encoded(session.id)}`, 'button'),
        open && session.kind === 'quick' ? addExpense() : null,
        open ? button(labelled('check', key('complete')), () => setComplete(session, true),
          { class: 'primary', disabled: !canComplete }) : reopen()),
      open && !canComplete ? node('div', { class: 'muted compact-note' },
        !session.expenses.length ? node('p', {}, key('completeNeedsExpense')) : null,
        transfers.length ? node('p', {}, key('completeNeedsSettlement')) : null,
        draft ? node('p', {}, key('completeNeedsDraft')) : null) : null));
  }
  const roster = session.memberIds.filter(id => !session.inactiveIds.includes(id));
  return node('div', { class: 'stack session-view' }, panel(
    node('div', { class: 'section-heading' }, heading(sessionName(session)), overflow(`session-actions-${encoded(session.id)}`, [
      { label: key('modifySession'), icon: 'pencil', run: () => editSession(session) },
      ...(open ? [{ label: key('deleteSession'), icon: 'trash', danger: true, run: () => deleteSession(session) }] : []),
    ], 'session-actions')),
    node('p', { class: 'muted' }, `${dateText(session.eventDate)} · ${session.currency} · ${key(open ? 'active' : 'completed')}`),
    node('div', { class: 'session-total' }, node('span', { class: 'muted' }, key('totalSpent')), money(ledger.totalMinor, session.currency), node('span', { class: 'muted' }, sessionMeta(session))),
    node('div', { class: 'actions session-actions' }, open ? addExpense() : reopen(), link(labelled('arrow-right', key('settle')), `settle/${encoded(session.id)}`, 'button'),
      draft && open ? link(key('resume'), `expense/${encoded(session.id)}`, 'button') : null)),
  expensesSection(session),
  node('section', { class: 'stack roster-overview' },
    heading(key('participants'), 2), node('div', { class: 'choices' }, roster.map(personChip)),
    node('details', { class: 'disclosure' }, node('summary', {}, labelled('users', key('manageParticipants')),
      icon('chevron-down')), renderRoster(ui, session.id))));
}

function transferLine(fromId, toId, amountMinor, currency, forCopy = false) {
  const formatted = forCopy ? formatMinor(amountMinor, currency) : formatMoney(amountMinor, currency);
  return `${personName(fromId)} → ${personName(toId)} · ${formatted}`;
}

function settlementSection(session, ledger, transfers) {
  const open = session.status === 'open';
  const outstanding = transfers.reduce((sum, entry) => sum + entry.amountMinor, 0);
  const balances = ledger.people.map(person => node('div', { class: 'balance-row' }, personChip(person.id),
    node('span', { class: `balance-value ${person.netMinor > 0 ? 'credit-value' : person.netMinor < 0 ? 'debit-value' : 'muted'}` },
      node('small', {}, key(person.netMinor > 0 ? 'toReceive' : person.netMinor < 0 ? 'toPay' : 'settled')),
      ' ', money(Math.abs(person.netMinor), session.currency))));
  const details = ledger.people.map(person => node('div', { class: 'stack' }, heading(personName(person.id), 3),
    node('div', { class: 'detail-grid' }, [['paid', 'paidMinor'], ['share', 'nominalShareMinor'], ['credit', 'roundingCreditMinor'],
      ['sent', 'paymentsSentMinor'], ['received', 'paymentsReceivedMinor'], ['net', 'netMinor']]
      .map(([label, property]) => node('span', {}, node('small', { class: 'muted' }, key(label)), ' ', money(person[property], session.currency))))));
  const transferRows = transfers.map(entry => node('div', { class: 'transfer-card' },
    node('div', { class: 'transfer-summary' }, node('span', { class: 'transfer-people' },
      node('strong', {}, personName(entry.fromId)), ' ', icon('arrow-right'), node('span', { class: 'sr-only' }, key('to')),
      ' ', node('strong', {}, personName(entry.toId))),
      money(entry.amountMinor, session.currency)),
    open ? button(labelled('check', key('recordSuggested')), () => confirmSuggestedPayment(session, entry), {
      id: `transfer-${encoded(entry.fromId)}-${encoded(entry.toId)}`, class: 'button-quiet',
    }) : null));
  const paymentRows = session.payments.map(entry => node('div', { class: 'row between payment-row' },
    node('div', {}, transferLine(entry.fromId, entry.toId, entry.amountMinor, session.currency),
      node('div', { class: 'muted' }, dateText(entry.paymentDate))),
    open ? button(icon('undo-2'), () => confirmPaymentUndo(session, entry),
      { class: 'button-quiet icon-button', 'aria-label': key('undoPayment'), title: key('undoPayment') }) : null));
  return node('div', { class: 'stack' },
    node('section', { class: 'stack transfer-section' }, heading(key('transfers'), 2),
      node('div', { class: 'section-heading settlement-total', dataset: { testid: 'outstanding-total' } },
        node('span', {}, key('outstandingTotal')), money(outstanding, session.currency)),
      list(transferRows, 'transfers', key(session.expenses.length ? 'allSettled' : 'noTransfers')),
      actions(open && session.memberIds.length > 1 ? button(labelled('plus', key('recordPayment')), () => paymentDialog(session),
        { id: 'manual-repayment', class: 'button-quiet', dataset: { testid: 'manual-repayment' } }) : null)),
    panel(heading(key('ledger'), 2), list(balances, 'balances'),
      node('details', { class: 'disclosure inner-disclosure' }, node('summary', {}, labelled('sliders-horizontal', key('balanceDetails')),
        icon('chevron-down')), list(details, 'balance-details'))),
    panel(heading(key('repayments'), 2), list(paymentRows, 'payments', key('noRepayments'))),
    actions(button(labelled('copy', key('shareSummary')), () => shareSummary(session, ledger, transfers))));
}

function confirmSuggestedPayment(session, suggested) {
  dialog({ title: key('recordSuggested'),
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
  const amount = textInput(suggested ? formatMinor(suggested.amountMinor) : '', { inputmode: 'decimal', required: true });
  const warning = node('p', { class: 'notice', role: 'alert', dataset: { testid: 'overpayment-warning' } });
  let verified = null;
  const overpayment = () => {
    const current = sessionOf(session.id);
    const amountMinor = parseMinor(amount.value, { maxMinor: Number.MAX_SAFE_INTEGER });
    if (from.value === to.value || !current || current.status !== 'open') throw new Error('Invalid payment');
    const balances = deriveLedger(current).people;
    const source = balances.find(person => person.id === from.value);
    const target = balances.find(person => person.id === to.value);
    if (!source || !target) throw new Error('Invalid payment participants');
    const limit = Math.min(Math.max(-source.netMinor, 0), Math.max(target.netMinor, 0));
    return { amountMinor, limit };
  };
  const preview = () => {
    verified = null;
    warning.textContent = '';
    try {
      const { amountMinor, limit } = overpayment();
      if (amountMinor > limit) warning.textContent = key('overpayment');
    } catch { /* Input can be incomplete. */ }
  };
  for (const input of [from, to, amount]) input.addEventListener('input', preview);
  preview();
  dialog({
    title: key('recordPayment'), content: [field(key('from'), from), field(key('to'), to),
      field(key('amount'), amount), warning],
    fallbackFocus: () => document.getElementById('manual-repayment'),
    submit: problem => {
      const { amountMinor, limit } = overpayment();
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

function shareSummary(session, ledger, transfers) {
  const amount = minor => formatMinor(minor, session.currency);
  const transfer = entry => transferLine(entry.fromId, entry.toId, entry.amountMinor, session.currency, true);
  const headingLine = `${sessionName(session)} (${key('total')} ${amount(ledger.totalMinor)})`;
  const remaining = ['', key('transfers'), ...(transfers.length ? transfers.map(transfer) : [key('noTransfers')])];
  const simple = [headingLine, ...remaining].join('\n');
  const detailed = [headingLine, dateText(session.eventDate), '', key('expenses'),
    ...session.expenses.map(expense => `${expenseName(expense)} · ${key('payer')} ${personName(expense.payerId)} · ${amount(expense.totalMinor)}`),
    '', key('effectiveShares'), ...ledger.people.map(person => {
      const share = `${personName(person.id)} · ${amount(person.nominalShareMinor - person.roundingCreditMinor)}`;
      return person.roundingCreditMinor ? `${share} (${key('credit')} ${amount(person.roundingCreditMinor)})` : share;
    }), '', key('repayments'), ...(session.payments.length ? session.payments.map(payment =>
      `${dateText(payment.paymentDate)} · ${transfer(payment)}`) : [key('noRepayments')]), ...remaining].join('\n');
  const preview = node('textarea', { class: 'summary', readOnly: true, value: simple });
  const format = select('simple', [['simple', key('summarySimple')], ['detailed', key('summaryDetailed')]]);
  const hint = node('p', { class: 'notice', role: 'status' });
  format.addEventListener('change', () => {
    preview.value = format.value === 'detailed' ? detailed : simple;
    preview.scrollTop = 0;
    hint.textContent = '';
  });
  let copying = false;
  async function copy() {
    if (copying) return;
    copying = true;
    try {
      await navigator.clipboard.writeText(preview.value);
      if (preview.isConnected && modal.open) modal.close();
      toast(key('copied'));
    } catch {
      if (!preview.isConnected || !modal.open) return;
      hint.textContent = key('selectSummary');
      preview.focus();
      preview.select();
    } finally {
      copying = false;
    }
  }
  dialog({ title: key('shareSummary'), confirmLabel: key('copy'), hideCancel: true,
    content: [field(key('summaryFormat'), format), field(key('summaryPreview'), preview), hint],
    submit: () => { void copy(); return false; } });
}

function render(focus = false) {
  if (!model) return;
  openMenu?.close();
  const rawRoute = location.hash.slice(1) || 'home';
  if (repeatedEntry?.route !== rawRoute) repeatedEntry = null;
  const [route, value] = rawRoute.split('/');
  if (renderRoute && renderRoute !== rawRoute && rawRoute !== 'main') expenseUndo = null;
  renderRoute = rawRoute;
  drawChrome(route === 'main' ? 'home' : route);
  let page = null;
  if (['corrupt', 'unsupported'].includes(storageStatus)) page = heading('Neptally');
  else {
    try {
      const id = decodeURIComponent(value || '');
      const session = sessionOf(id);
      if (route === 'people') page = peoplePage();
      else if (route === 'history') page = historyPage();
      else if (route === 'settings') page = settingsPage();
      else if (route === 'setup') page = renderSetup(ui, id === 'quick' ? 'quick' : 'session');
      else if (session && route === 'session') page = sessionPage(session);
      else if (session && route === 'settle') page = sessionPage(session, true);
      else if (session && route === 'expense') page = session.status === 'open'
        ? renderExpense(ui, id, repeatedEntry?.expenseDefaults) : sessionPage(session);
      else page = home();
    } catch (error) {
      console.error(error);
      page = panel(heading('Neptally'), node('p', { role: 'alert' }, key('appError')), link(key('home'), 'home'));
    }
  }
  main.replaceChildren(node('div', { class: 'stack' },
    ['setup', 'session', 'expense'].includes(route) ? actions(button(labelled('arrow-left', key('back')),
      () => {
        const session = route === 'expense' ? sessionOf(decodeURIComponent(value || '')) : null;
        const destination = session ? `${session.kind === 'quick' && session.expenses.length ? 'settle' : 'session'}/${encoded(session.id)}` : 'home';
        navigate(destination, true);
      }, { class: 'back button-quiet' })) : null,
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
    document.documentElement.classList.toggle('keyboard-open', Boolean(editing && visualViewport.scale === 1 && window.innerHeight - visualViewport.height > 150));
    document.documentElement.style.setProperty('--available-height', `${visualViewport.height}px`);
  };
  visualViewport.addEventListener('resize', updateViewport);
  document.addEventListener('focusin', updateViewport);
  document.addEventListener('focusout', () => setTimeout(updateViewport, 0));
  updateViewport();
}
render();
