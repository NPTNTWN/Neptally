import {
  allocateCustom, allocateEqual, allocateItems, allocationAcknowledgement, parseMinor, MAX_EXPENSE_MINOR, ROUNDING_POLICY_ID,
} from './calculations.js';
import { formatMinor, currencySymbol } from './language.js';

const setupRoute = kind => `setup/${kind}`;
const sessionRoute = (id, view = 'session') => `${view}/${encodeURIComponent(id)}`;
const activeIds = session => session.memberIds.filter(id => !session.inactiveIds.includes(id));
const currentDraft = (doc, id) => Object.hasOwn(doc.drafts.bySessionId, id) ? doc.drafts.bySessionId[id] : null;
const now = () => new Date().toISOString();

let suggestionId = 0;
let closeActiveSuggestions = null;

export function dismissSuggestions() {
  closeActiveSuggestions?.();
}

function matches(query, entries) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const byName = new Map();
  for (const entry of entries) {
    const name = entry.text.trim().toLowerCase();
    if (name === normalized || !name.includes(normalized)) continue;
    const previous = byName.get(name);
    const latest = previous && previous.usedAt > entry.usedAt ? previous : entry;
    byName.set(name, { ...latest, count: (previous?.count ?? 0) + 1 });
  }
  return [...byName.values()].sort((a, b) => b.usedAt.localeCompare(a.usedAt)
    || b.count - a.count || a.text.localeCompare(b.text)).slice(0, 4);
}

export function autocomplete(ui, control, label, entries, recentLabel, onPick) {
  const id = `suggestions-${++suggestionId}`;
  const caption = ui.node('p', { class: 'suggestions-label', id: `${id}-label` }, ui.t(recentLabel));
  const list = ui.node('ul', { class: 'list', id, role: 'listbox', 'aria-labelledby': caption.id });
  const popup = ui.node('div', { class: 'suggestions-popup', hidden: true }, caption, list);
  const wrapper = ui.node('div', { class: 'autocomplete' }, ui.field(label, control), popup);
  control.setAttribute('role', 'combobox');
  control.setAttribute('aria-autocomplete', 'list');
  control.setAttribute('aria-controls', id);
  control.setAttribute('aria-expanded', 'false');
  control.autocomplete = 'off';

  let results = [];
  let marked = -1;
  let picking = false;
  let gesture = null;
  let composing = false;
  let canceled = false;
  let popupEvents;
  function close() {
    if (closeActiveSuggestions === close) closeActiveSuggestions = null;
    popupEvents?.abort();
    results = [];
    marked = -1;
    gesture = null;
    popup.hidden = true;
    list.replaceChildren();
    control.setAttribute('aria-expanded', 'false');
    control.removeAttribute('aria-activedescendant');
  }
  function pick(entry) {
    close();
    control.value = entry.text;
    picking = true;
    try {
      if (onPick) onPick(entry);
      else control.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      picking = false;
    }
  }
  function positionPopup() {
    const anchor = control.getBoundingClientRect();
    const viewport = window.visualViewport;
    let top = viewport?.offsetTop ?? 0;
    let bottom = top + (viewport?.height ?? window.innerHeight);
    const dialog = control.closest('dialog');
    if (dialog) {
      const bounds = dialog.getBoundingClientRect();
      top = Math.max(top, bounds.top);
      bottom = Math.min(bottom, bounds.bottom);
    } else {
      for (const header of document.querySelectorAll('.top, .context-header')) {
        if (getComputedStyle(header).position === 'sticky') top = Math.max(top, header.getBoundingClientRect().bottom);
      }
      for (const bar of document.querySelectorAll('.nav, .expense-save-actions')) {
        if (bar.getClientRects().length && getComputedStyle(bar).position === 'fixed') {
          bottom = Math.min(bottom, bar.getBoundingClientRect().top);
        }
      }
    }
    const above = anchor.top - top - 8;
    const below = bottom - anchor.bottom - 8;
    const openAbove = below < Math.min(220, caption.offsetHeight + list.scrollHeight) && above > below;
    popup.classList.toggle('above', openAbove);
    popup.style.setProperty('--suggestion-space', `${Math.max(64, openAbove ? above : below)}px`);
  }

  function refresh(event) {
    if (picking || composing || event.isComposing) return;
    close();
    results = matches(control.value, entries());
    if (!results.length) return;
    dismissSuggestions();
    list.replaceChildren(...results.map((entry, index) => ui.node('li', {
      class: 'suggestion', role: 'option', id: `${id}-${index}`, 'aria-selected': 'false',
      onpointerdown: event => {
        if (event.button !== 0) return;
        canceled = false;
        gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.preventDefault();
      },
      onpointerup: event => {
        if (gesture?.id === event.pointerId) canceled = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 10;
      },
      onpointercancel: () => { gesture = null; canceled = true; },
      onclick: event => {
        // Keep the target attached until the browser delivers its click after a tap.
        event.preventDefault();
        event.stopPropagation();
        gesture = null;
        if (!canceled || event.detail === 0) pick(entry);
      },
    }, ui.icon('rotate-ccw'), ui.node('span', {}, entry.label ?? entry.text))));
    popup.hidden = false;
    control.setAttribute('aria-expanded', 'true');
    closeActiveSuggestions = close;
    popupEvents = new AbortController();
    const signal = popupEvents.signal;
    document.addEventListener('pointerdown', event => { if (!wrapper.contains(event.target)) close(); }, { capture: true, signal });
    control.closest('dialog')?.addEventListener('close', close, { signal });
    window.addEventListener('resize', positionPopup, { signal });
    window.addEventListener('scroll', positionPopup, { capture: true, passive: true, signal });
    window.visualViewport?.addEventListener('resize', positionPopup, { signal });
    window.visualViewport?.addEventListener('scroll', positionPopup, { signal });
    positionPopup();
  }
  control.addEventListener('input', refresh);
  control.addEventListener('focus', refresh);
  control.addEventListener('compositionstart', () => { composing = true; close(); });
  control.addEventListener('compositionend', event => { composing = false; refresh(event); });
  control.addEventListener('blur', event => {
    if (!gesture && !wrapper.contains(event.relatedTarget)) close();
  });
  control.addEventListener('keydown', event => {
    if (composing || event.isComposing || event.keyCode === 229) {
      if (event.key === 'Enter') event.stopImmediatePropagation();
      return;
    }
    if (event.key === 'Escape' && results.length) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && results.length) {
      event.preventDefault();
      event.stopPropagation();
      if (results[marked]) pick(results[marked]);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      if (!results.length) refresh(event);
      if (!results.length) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const previous = marked < 0 && step < 0 ? 0 : marked;
      marked = (previous + step + results.length) % results.length;
      Array.from(list.children).forEach((option, index) => {
        option.setAttribute('aria-selected', String(index === marked));
      });
      control.setAttribute('aria-activedescendant', list.children[marked].id);
      const option = list.children[marked];
      const bounds = popup.getBoundingClientRect();
      const row = option.getBoundingClientRect();
      if (row.bottom > bounds.bottom) popup.scrollTop += row.bottom - bounds.bottom;
      else if (row.top < bounds.top) popup.scrollTop -= bounds.top - row.top;
    }
  });
  return wrapper;
}

function contactEntries(ui, available) {
  return ui.data.people.filter(person => !person.archived && person.name && available(person.id))
    .map(person => ({ text: person.name, usedAt: person.updatedAt, id: person.id, label: ui.personName(person.id) }));
}

function contactAutocomplete(ui, control, available) {
  control.addEventListener('input', () => { delete control.dataset.selectedContact; });
  return autocomplete(ui, control, ui.t('newPerson'), () => contactEntries(ui, available),
    'recentContacts', entry => { control.dataset.selectedContact = entry.id; });
}

function expenseEntries(ui, items = false) {
  return ui.data.sessions.flatMap(session => session.expenses.flatMap(expense => items
    ? (expense.allocation.items ?? []).filter(item => item.name).map(item => ({ text: item.name, usedAt: expense.updatedAt }))
    : expense.description ? [{ text: expense.description, usedAt: expense.updatedAt }] : []));
}

function notices(ui) {
  return ui.node('p', { class: 'notice', role: 'alert' });
}

function showDraftChoice(ui, resume, discard) {
  const askDiscard = () => ui.dialog({
    title: ui.t('discardQuestion'), confirmLabel: ui.t('discard'), submit: discard,
  });
  ui.dialog({
    title: ui.t('draftOpen'), confirmLabel: ui.t('resume'), submit: resume,
    extra: ui.button(ui.t('discard'), askDiscard),
  });
}

function clearSetup(ui) {
  return ui.change(doc => { doc.drafts.setup = null; }, { redraw: false });
}

export function openSetup(ui, kind) {
  const draft = ui.data.drafts.setup;
  if (kind === 'quick' || draft?.kind !== 'session') return ui.navigate(setupRoute(kind));
  showDraftChoice(ui, () => ui.navigate(setupRoute(draft.kind)), () => {
    if (!clearSetup(ui)) return false;
    ui.navigate(setupRoute(kind));
    return true;
  });
}

function setSetupDraft(doc, next) {
  const legacy = doc.drafts.setup;
  if (legacy?.kind === 'quick') {
    const { memberIds, currency, name, eventDate } = legacy;
    const owner = doc.preferences.selfPersonId;
    doc.drafts.quick = { memberIds, currency, expense: {
      mode: 'new', description: name, expenseDate: eventDate, payerId: memberIds.includes(owner) ? owner : memberIds[0] ?? '',
      method: 'equal', amount: '', beneficiaryIds: [...memberIds], customAmounts: {}, items: [],
    } };
  }
  doc.drafts.setup = next;
}

function defaultSetup(ui, kind) {
  const { selfPersonId, defaultCurrency } = ui.data.preferences;
  const self = ui.data.people.find(person => person.id === selfPersonId && !person.archived);
  return {
    mode: 'setup', kind, name: '', eventDate: ui.localToday(), currency: defaultCurrency,
    memberIds: self ? [self.id] : [],
  };
}

function newContact(ui, doc, name) {
  const id = ui.id(doc);
  const timestamp = now();
  doc.people.push({ id, name, archived: false, createdAt: timestamp, updatedAt: timestamp });
  return id;
}

function personCheck(ui, id, checked, change, label = ui.personName(id)) {
  const box = ui.node('input', { type: 'checkbox', value: id, checked });
  box.addEventListener('change', () => change(box.checked));
  return ui.node('label', { class: 'check' }, box, label);
}

function participantName(ui, name) {
  return ui.node('span', { class: 'person-name', title: name }, name);
}

function changeId(ids, id, included) {
  return included ? [...new Set([...ids, id])] : ids.filter(value => value !== id);
}

export function renderSetup(ui, kind, view) {
  if (kind === 'quick') return renderExpense(ui, null, null, view);
  const saved = () => ui.data.drafts.setup?.kind === 'session' ? ui.data.drafts.setup : null;
  const title = ui.t('newSession');

  const defaults = defaultSetup(ui, kind);
  const draft = structuredClone(view?.draft ?? saved() ?? defaults);
  ui.preserveView(() => ({ draft }));
  const available = () => ui.data.people.filter(person => !person.archived);
  draft.memberIds = draft.memberIds.filter(id => available().some(person => person.id === id));
  const problem = notices(ui);
  const groupMessage = ui.node('p', { class: 'notice', role: 'status' });
  const choices = ui.node('div', { class: 'choose-grid' });
  const selectedCount = ui.node('span', { class: 'muted compact-note', role: 'status' });
  const addName = ui.input('', { maxlength: 160 });
  const name = ui.input(draft.name, { maxlength: 160 });
  const date = ui.node('input', { type: 'date', value: draft.eventDate });
  const currency = ui.select(draft.currency, [['CNY', '¥ CNY'], ['THB', '฿ THB']]);
  const persist = () => {
    problem.textContent = '';
    const meaningful = JSON.stringify(draft) !== JSON.stringify(defaults);
    const next = meaningful ? structuredClone(draft) : null;
    if (JSON.stringify(saved()) === JSON.stringify(next)) return;
    if (!ui.change(doc => setSetupDraft(doc, next), { redraw: false })) problem.textContent = ui.t('invalid');
  };
  function showSelectedCount() {
    selectedCount.textContent = ui.t('selectedCount', { count: draft.memberIds.length });
  }
  function drawPeople() {
    choices.replaceChildren(...available().map(({ id }) => personCheck(ui, id, draft.memberIds.includes(id), selected => {
      draft.memberIds = changeId(draft.memberIds, id, selected);
      persist();
      showSelectedCount();
    }, ui.node('span', { class: 'setup-person' }, ui.avatar(id), participantName(ui, ui.personName(id))))));
    showSelectedCount();
  }
  drawPeople();
  name.addEventListener('input', () => { draft.name = name.value; persist(); });
  date.addEventListener('input', () => { draft.eventDate = date.value; persist(); });
  currency.addEventListener('change', () => { draft.currency = currency.value; persist(); });
  function usePerson(id) {
    draft.memberIds = changeId(draft.memberIds, id, true);
    persist();
    drawPeople();
    addName.value = '';
    delete addName.dataset.selectedContact;
  }
  function addPerson() {
    if (addName.dataset.selectedContact) return usePerson(addName.dataset.selectedContact);
    const personName = addName.value.trim();
    if (!personName) {
      problem.textContent = ui.t('requiredName');
      addName.focus();
      return;
    }
    const added = ui.change(doc => {
      const id = newContact(ui, doc, personName);
      setSetupDraft(doc, { ...structuredClone(draft), memberIds: [...draft.memberIds, id] });
    }, { redraw: false, notify: true });
    if (!added) {
      problem.textContent = ui.t('invalid');
      return;
    }
    draft.memberIds = [...ui.data.drafts.setup.memberIds];
    addName.value = '';
    problem.textContent = '';
    drawPeople();
    addName.focus();
  }
  const groups = ui.select('', [['', ui.t('chooseGroup')], ...ui.data.groups.map(group => [group.id, group.name])]);
  const applyGroup = () => {
    const group = ui.data.groups.find(item => item.id === groups.value);
    if (!group) return;
    const eligible = new Set(available().map(person => person.id));
    const included = group.memberIds.filter(id => eligible.has(id));
    draft.memberIds = [...new Set([...draft.memberIds, ...included])];
    persist();
    drawPeople();
    groupMessage.textContent = ui.t('groupSkipped', { count: group.memberIds.length - included.length });
  };
  const discard = ui.button(ui.t('discard'), () => {
    if (!saved()) return ui.navigate('home', true);
    ui.dialog({
      title: ui.t('discardQuestion'), confirmLabel: ui.t('discard'), submit: () => {
        if (!clearSetup(ui)) return false;
        ui.navigate('home', true);
        return true;
      },
    });
  }, { class: 'button-quiet danger' });
  const form = ui.node('form', { class: 'panel stack setup-form' }, ui.heading(title),
    ui.node('fieldset', { class: 'stack setup-section' }, ui.node('legend', {}, ui.t('setupDetails')),
    autocomplete(ui, name, ui.t(kind === 'quick' ? 'optionalSessionName' : 'sessionName'), () => ui.data.sessions
      .filter(session => session.name).map(session => ({ text: session.name, usedAt: session.updatedAt })), 'recentSessions'),
    ui.node('div', { class: 'grid paired' }, ui.field(ui.t('date'), date), ui.field(ui.t('currency'), currency))),
    ui.node('fieldset', { class: 'stack setup-section' }, ui.node('legend', { class: 'participant-legend' }, ui.node('span', {}, ui.t('joining')), selectedCount),
    ui.data.groups.length ? ui.node('div', { class: 'stack' }, ui.field(ui.t('groups'), groups),
      ui.actions(ui.button(ui.t('apply'), applyGroup)), groupMessage) : null,
    choices,
    ui.node('details', { class: 'disclosure' }, ui.node('summary', {}, ui.icon('plus'), ui.node('span', {}, ui.t('addNewPerson')), ui.icon('chevron-down')),
      ui.node('div', { class: 'inline-add' }, contactAutocomplete(ui, addName, id => !draft.memberIds.includes(id)),
        ui.button(ui.icon('plus'), addPerson, { class: 'icon-button', 'aria-label': ui.t('addPerson'), title: ui.t('addPerson') })))), problem,
    ui.actions(discard),
    ui.node('button', { class: 'primary setup-submit', type: 'submit' }, ui.labelled('arrow-right', ui.t(kind === 'quick' ? 'continue' : 'createSession'))));
  addName.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      addPerson();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (kind === 'session' && !draft.name.trim()) {
      problem.textContent = ui.t('requiredName');
      problem.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (draft.memberIds.length < 2) {
      problem.textContent = ui.t('choosePeople');
      problem.scrollIntoView({ block: 'nearest' });
      return;
    }
    let id;
    const created = ui.change(doc => {
      id = ui.id(doc);
      const timestamp = now();
      doc.sessions.push({
        id, kind, name: draft.name.trim(), currency: draft.currency, currencyLockedAt: null, eventDate: draft.eventDate,
        status: 'open', memberIds: [...draft.memberIds], inactiveIds: [], expenses: [], payments: [],
        createdAt: timestamp, updatedAt: timestamp, completedAt: null,
      });
      setSetupDraft(doc, null);
    }, { redraw: false, notify: true });
    if (created) {
      ui.savedToast('sessionCreated');
      ui.navigate(sessionRoute(id, kind === 'quick' ? 'expense' : 'session'), true);
    }
    else problem.textContent = ui.t('invalid');
  });
  return form;
}

function defaultPayer(doc, session) {
  const eligible = activeIds(session);
  let recent;
  for (const expense of [...session.expenses].reverse()) {
    if (eligible.includes(expense.payerId) && (!recent || expense.updatedAt > recent.updatedAt)) recent = expense;
  }
  if (recent) return recent.payerId;
  const self = doc.preferences.selfPersonId;
  return eligible.includes(self) ? self : eligible[0];
}

function draftReferences(draft, id) {
  return draft && (draft.payerId === id || draft.beneficiaryIds.includes(id) || Object.hasOwn(draft.customAmounts, id)
    || draft.items.some(item => item.beneficiaryIds.includes(id)));
}

function removeDraftPerson(doc, session, draft, id) {
  if (draft.payerId === id) draft.payerId = defaultPayer(doc, session);
  draft.beneficiaryIds = changeId(draft.beneficiaryIds, id, false);
  delete draft.customAmounts[id];
  for (const item of draft.items) item.beneficiaryIds = changeId(item.beneficiaryIds, id, false);
}

function updateRoster(ui, sessionId, personId, activate, approved = false) {
  return ui.change(doc => {
    const session = doc.sessions.find(entry => entry.id === sessionId);
    if (session?.status !== 'open') return false;
    const person = doc.people.find(entry => entry.id === personId);
    if (!person || (!session.memberIds.includes(personId) && (!activate || person.archived))) return false;
    if (activate) {
      session.memberIds = changeId(session.memberIds, personId, true);
      session.inactiveIds = changeId(session.inactiveIds, personId, false);
    } else {
      if (session.inactiveIds.includes(personId) || activeIds(session).length < 2) return false;
      const draft = currentDraft(doc, sessionId);
      if (draftReferences(draft, personId) && !approved) return false;
      session.inactiveIds = changeId(session.inactiveIds, personId, true);
      if (draftReferences(draft, personId)) removeDraftPerson(doc, session, draft, personId);
    }
    session.updatedAt = now();
    return true;
  }, { notify: true });
}

export function renderRoster(ui, sessionId) {
  const session = ui.sessionOf(sessionId);
  const editable = session.status === 'open';
  const problem = notices(ui);
  function selectPerson(id, activate) {
    const current = ui.sessionOf(sessionId);
    if (!activate && activeIds(current).length < 2) {
      problem.textContent = ui.t('keepPerson');
      return;
    }
    if (!activate && draftReferences(currentDraft(ui.data, sessionId), id)) {
      ui.dialog({
        title: ui.t('removeDraftRefs'), content: ui.node('p', {}, ui.personName(id)),
        confirmLabel: ui.t('deactivate'), submit: () => updateRoster(ui, sessionId, id, false, true),
      });
    } else if (!updateRoster(ui, sessionId, id, activate)) {
      problem.textContent = ui.t('invalid');
    }
  }
  const rows = session.memberIds.map(id => {
    const inactive = session.inactiveIds.includes(id);
    return ui.node('div', { class: 'row between' },
      ui.node('span', {}, ui.personName(id), inactive ? ` · ${ui.t('inactive')}` : ''),
      editable ? ui.button(ui.t(inactive ? 'reactivate' : 'deactivate'), () => selectPerson(id, inactive)) : null);
  });
  const isNew = id => !session.memberIds.includes(id);
  const people = ui.data.people.filter(person => !person.archived && isNew(person.id));
  const choose = ui.select('', [['', ui.t('choosePerson')], ...people.map(person => [person.id, ui.personName(person.id)])]);
  const addName = ui.input('', { maxlength: 160 });
  const add = ui.node('form', { class: 'stack', onsubmit: event => {
    event.preventDefault();
    if (addName.dataset.selectedContact) return selectPerson(addName.dataset.selectedContact, true);
    const name = addName.value.trim();
    if (!name) {
      problem.textContent = ui.t('requiredName');
      addName.focus();
      return;
    }
    if (!ui.change(doc => {
      const current = doc.sessions.find(entry => entry.id === sessionId);
      if (current?.status !== 'open') return false;
      current.memberIds.push(newContact(ui, doc, name));
      current.updatedAt = now();
      return true;
    }, { notify: true })) problem.textContent = ui.t('invalid');
  } }, contactAutocomplete(ui, addName, isNew),
  ui.actions(ui.node('button', { type: 'submit' }, ui.t('addPerson'))));
  return ui.panel(ui.heading(ui.t('rosterParticipants'), 2), ui.list(rows, 'roster'),
    editable ? ui.node('div', { class: 'stack' },
      people.length ? ui.node('div', { class: 'stack' }, ui.field(ui.t('savedPeople'), choose),
        ui.actions(ui.button(ui.t('addSavedPerson'), () => { if (choose.value) selectPerson(choose.value, true); }))) : null,
      add, problem) : null);
}

function defaultExpense(ui, session) {
  return {
    mode: 'new', description: '', expenseDate: ui.localToday(), payerId: defaultPayer(ui.data, session),
    method: 'equal', amount: '', beneficiaryIds: activeIds(session), customAmounts: {}, items: [],
  };
}

function draftFromExpense(ui, session, expense, mode) {
  const { allocation } = expense;
  return {
    ...defaultExpense(ui, session),
    mode, ...(mode === 'edit' ? { expenseId: expense.id } : {}),
    description: expense.description, expenseDate: mode === 'edit' ? expense.expenseDate : ui.localToday(),
    payerId: expense.payerId, method: expense.method,
    amount: expense.method === 'itemized' ? '' : formatMinor(expense.totalMinor),
    beneficiaryIds: [...(allocation.beneficiaryIds ?? activeIds(session))],
    customAmounts: Object.fromEntries(Object.entries(allocation.customShares ?? {}).map(([id, minor]) => [id, formatMinor(minor)])),
    items: (allocation.items ?? []).map(item => ({
      name: item.name, amount: formatMinor(item.amountMinor), beneficiaryIds: [...item.beneficiaryIds],
    })),
  };
}

function setExpenseDraft(doc, sessionId, draft) {
  if (draft) doc.drafts.bySessionId = { ...doc.drafts.bySessionId, [sessionId]: structuredClone(draft) };
  else delete doc.drafts.bySessionId[sessionId];
}

function startExpense(ui, sessionId, mode, expenseId) {
  const session = ui.sessionOf(sessionId);
  if (session?.status !== 'open') return false;
  const source = session.expenses.find(item => item.id === expenseId);
  if (mode !== 'new' && !source) return false;
  if (session.kind === 'quick' && session.expenses.length && mode !== 'edit') {
    return confirmConversion(ui, session, source);
  }
  if (source && !ui.change(doc => {
    const current = doc.sessions.find(entry => entry.id === sessionId);
    if (current?.status !== 'open' || currentDraft(doc, sessionId)) return false;
    setExpenseDraft(doc, sessionId, draftFromExpense(ui, current, source, mode));
    return true;
  }, { redraw: false })) return false;
  ui.navigate(sessionRoute(sessionId, 'expense'));
  return true;
}

export function openExpense(ui, sessionId, mode = 'new', expenseId) {
  if (ui.sessionOf(sessionId)?.status !== 'open') return;
  const start = () => startExpense(ui, sessionId, mode, expenseId);
  if (!currentDraft(ui.data, sessionId)) return start();
  showDraftChoice(ui, () => ui.navigate(sessionRoute(sessionId, 'expense')), () => {
    if (!ui.change(doc => { setExpenseDraft(doc, sessionId, null); }, { redraw: false })) return false;
    return start();
  });
}

function confirmConversion(ui, session, duplicateSource, destination = 'expense') {
  const original = session.expenses[0];
  const name = ui.input(ui.expenseName(original), { maxlength: 160, required: true });
  ui.dialog({
    title: ui.t('convertTitle'), confirmLabel: ui.t('convert'),
    content: [ui.node('p', {}, ui.t('convertBody')),
      autocomplete(ui, name, ui.t('sessionName'), () => ui.data.sessions.filter(item => item.name)
        .map(item => ({ text: item.name, usedAt: item.updatedAt })), 'recentSessions')],
    submit: problem => {
      if (!name.value.trim()) {
        problem.textContent = ui.t('requiredName');
        return false;
      }
      const converted = ui.change(doc => {
        const current = doc.sessions.find(entry => entry.id === session.id);
        if (current?.kind !== 'quick' || current.status !== 'open' || current.expenses[0]?.id !== original.id
          || currentDraft(doc, session.id)) return false;
        current.kind = 'session';
        current.name = name.value.trim();
        current.updatedAt = now();
        if (duplicateSource) setExpenseDraft(doc, session.id, draftFromExpense(ui, current, duplicateSource, 'duplicate'));
        return true;
      }, { redraw: false, notify: true });
      if (converted) ui.navigate(sessionRoute(session.id, destination));
      else problem.textContent = ui.t('invalid');
      return converted;
    },
  });
  return true;
}

export function convertQuick(ui, sessionId, addExpense = true) {
  if (addExpense) return openExpense(ui, sessionId, 'new');
  const session = ui.sessionOf(sessionId);
  if (session?.kind !== 'quick' || session.status !== 'open' || session.expenses.length !== 1) return;
  if (currentDraft(ui.data, sessionId)) {
    return ui.dialog({ title: ui.t('draftOpen'), content: ui.t('completeNeedsDraft'), hideCancel: true });
  }
  return confirmConversion(ui, session, null, 'session');
}

function expenseAmounts(draft) {
  if (draft.method === 'itemized') {
    const allocation = allocateItems(draft.items.map(item => ({
      name: item.name, amountMinor: parseMinor(item.amount), beneficiaryIds: item.beneficiaryIds,
    })));
    return { totalMinor: allocation.totalMinor, allocation };
  }
  const totalMinor = parseMinor(draft.amount);
  if (draft.method === 'equal') return { totalMinor, allocation: allocateEqual(totalMinor, draft.beneficiaryIds) };
  const customShares = Object.fromEntries(Object.entries(draft.customAmounts)
    .map(([id, amount]) => [id, parseMinor(amount, { allowZero: true })]));
  return { totalMinor, allocation: allocateCustom(totalMinor, customShares) };
}

function allocationInput(expense) {
  const { allocation, payerId, method, totalMinor } = expense;
  const inputs = {
    equal: () => allocation.beneficiaryIds,
    custom: () => Object.keys(allocation.customShares).sort().map(id => [id, allocation.customShares[id]]),
    itemized: () => allocation.items.map(item => [item.name, item.amountMinor, item.beneficiaryIds]),
  };
  return JSON.stringify([payerId, method, totalMinor, inputs[method]()]);
}

const normalizedDescription = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

function duplicateKey(expense) {
  const { allocation } = expense;
  const shares = Object.keys(allocation.nominalShares).sort().map(id => [id, allocation.nominalShares[id]]);
  const items = allocation.items?.map(item => JSON.stringify([
    normalizedDescription(item.name), item.amountMinor, [...item.beneficiaryIds].sort(),
  ])).sort() ?? [];
  return JSON.stringify([normalizedDescription(expense.description), expense.totalMinor, expense.expenseDate,
    expense.payerId, shares, allocation.roundingCreditMinor, items]);
}

export function findDuplicateExpense(doc, candidate, currency, excludedId) {
  const signature = duplicateKey(candidate);
  for (const session of doc.sessions) {
    if (session.currency !== currency) continue;
    const expense = session.expenses.find(entry => entry.id !== excludedId && duplicateKey(entry) === signature);
    if (expense) return { expense, session };
  }
  return null;
}

export function confirmDuplicate(ui, match, submit, confirmLabel, preview = null) {
  const modal = ui.dialog({
    title: ui.t(match ? 'possibleDuplicate' : 'intentionalDuplicate'), confirmLabel,
    content: [preview, ui.node('p', {}, ui.t('duplicateBody')), match ? ui.node('div', { class: 'notice stack' },
      ui.node('strong', {}, ui.sessionName(match.session)), ui.node('p', {}, ui.expenseName(match.expense), ' · ',
        ui.money(match.expense.totalMinor, match.session.currency), ' · ', ui.dateText(match.expense.expenseDate))) : null],
    extra: match ? ui.button(ui.t('reviewExpense'), () => {
      modal.close();
      ui.reviewExpense(match.session.id, match.expense.id);
    }, { class: 'primary' }) : null,
    stacked: Boolean(match),
    submit,
  });
  return modal;
}

function allocationPeople(draft) {
  const beneficiaries = draft.method === 'equal' ? draft.beneficiaryIds
    : draft.method === 'itemized' ? draft.items.flatMap(item => item.beneficiaryIds)
      : Object.keys(draft.customAmounts);
  return new Set([draft.payerId, ...beneficiaries]);
}

function buildExpense(draft, original) {
  const details = { payerId: draft.payerId, method: draft.method, ...expenseAmounts(draft),
    policyId: original?.policyId ?? ROUNDING_POLICY_ID };
  const preserve = original && allocationInput(original) === allocationInput(details);
  return {
    ...details, description: draft.description.trim(), expenseDate: draft.expenseDate,
    allocation: preserve ? original.allocation : details.allocation,
    acknowledgement: preserve ? original.acknowledgement : allocationAcknowledgement(details),
  };
}

function selection(ui, ids, selectedIds, onChange, personLabel, compact = false) {
  const choices = ui.node('div', { class: 'choose-grid expense-choices' });
  const update = next => {
    selectedIds = next;
    for (const input of choices.querySelectorAll('input')) input.checked = next.includes(input.value);
    onChange(next);
  };
  choices.append(...ids.map(id => personCheck(ui, id, selectedIds.includes(id), checked => {
    update(changeId(selectedIds, id, checked));
  }, compact ? participantName(ui, personLabel(id))
    : ui.node('span', { class: 'setup-person' }, ui.avatar(id), participantName(ui, personLabel(id))))));
  return ui.node('fieldset', { class: compact ? 'item-people' : null }, ui.node('legend', {}, ui.t('participants')),
    ui.actions(ui.button(ui.t('selectAll'), () => update([...ids]), { class: 'button-quiet' }),
      ui.button(ui.t(compact ? 'clearSelection' : 'selectNone'), () => update([]), { class: 'button-quiet' })), choices);
}

const amountInput = (ui, value = '') => ui.input(value, { inputmode: 'decimal' });

export function renderExpense(ui, sessionId, repeated, view) {
  const quick = sessionId === null;
  const legacy = quick && ui.data.drafts.setup?.kind === 'quick' ? ui.data.drafts.setup : null;
  const combined = quick ? ui.data.drafts.quick : null;
  const setup = quick ? legacy ?? defaultSetup(ui, 'quick') : null;
  const session = quick ? {
    kind: 'quick', expenses: [], inactiveIds: [],
    memberIds: [...(view?.memberIds ?? combined?.memberIds ?? setup.memberIds)],
    currency: view?.currency ?? combined?.currency ?? setup.currency,
  } : ui.sessionOf(sessionId);
  const saved = quick ? combined?.expense : currentDraft(ui.data, sessionId);
  if (!saved && session.kind === 'quick' && session.expenses.length) {
    return ui.panel(ui.heading(ui.sessionName(session)), ui.actions(
      ui.link(ui.t('settle'), sessionRoute(sessionId, 'settle'), 'button'),
      ui.button(ui.t('addExpense'), () => convertQuick(ui, sessionId), { class: 'primary' })));
  }
  const defaults = defaultExpense(ui, session);
  if (repeated) {
    defaults.expenseDate = repeated.expenseDate;
    if (activeIds(session).includes(repeated.payerId)) defaults.payerId = repeated.payerId;
  }
  if (quick) defaults.payerId ??= '';
  if (quick && legacy) {
    defaults.expenseDate = legacy.eventDate;
    defaults.description = legacy.name;
  }
  const draft = structuredClone(view?.draft ?? saved ?? defaults);
  ui.preserveView(() => ({ draft, memberIds: session.memberIds, currency: session.currency }));
  const original = draft.mode === 'edit' ? session.expenses.find(item => item.id === draft.expenseId) : null;
  const route = sessionRoute(sessionId, 'expense');
  const returnRoute = quick ? 'home' : sessionRoute(sessionId);
  const blankItem = () => ({ name: '', amount: '', beneficiaryIds: activeIds(session) });
  const problem = notices(ui);
  problem.id = 'expense-problem';
  const preview = ui.node('section', { class: 'panel stack', 'aria-live': 'polite', dataset: { testid: 'allocation-preview' } });
  const inactiveNotice = ui.node('p', { class: 'notice', role: 'status' });
  const splitFields = ui.node('div', { class: 'stack' });
  const itemsTotal = ui.node('output', { class: 'row between item-total', dataset: { testid: 'items-total' } });
  const addItem = ui.button(ui.labelled('plus', ui.t('addItem')), () => {
    draft.items.push(blankItem());
    drawSplit();
    changeField();
    splitFields.querySelector('.item-card:last-of-type input')?.focus();
  });
  const description = ui.input(draft.description, { maxlength: 160 });
  const date = ui.node('input', { type: 'date', value: draft.expenseDate, required: true });
  const amount = amountInput(ui, draft.amount);
  const prefix = ui.node('span', { class: 'amount-prefix', 'aria-hidden': 'true' }, currencySymbol(session.currency));
  const amountLabel = ui.field(ui.t('amount'), amount);
  amount.replaceWith(ui.node('span', { class: 'prefixed-control' }, prefix));
  amountLabel.lastElementChild.append(amount);
  const amountField = ui.node('div', { class: 'amount-entry' }, amountLabel);
  const amountSpot = ui.node('div');
  let eligible = session.memberIds.filter(id => draft.mode === 'edit' || !session.inactiveIds.includes(id) || draftReferences(draft, id));
  const personLabel = id => session.inactiveIds.includes(id)
    ? `${ui.personName(id)} · ${ui.t('inactive')}` : ui.personName(id);
  const payer = ui.select(draft.payerId, [['', ui.t('choosePerson')], ...eligible.map(id => [id, personLabel(id)])]);
  const baseFields = ui.node('div', { class: 'grid paired' }, ui.field(ui.t('payer'), payer), ui.field(ui.t('date'), date));
  const methodControls = new Map(['equal', 'custom', 'itemized'].map(method => [method, ui.node('input', {
    type: 'radio', name: 'method', value: method, checked: draft.method === method,
  })]));
  const shareDisclosure = quick ? ui.node('details', { class: 'disclosure split-people' }) : null;
  let committed = false;

  function writeDraft(doc, next) {
    if (!quick) return setExpenseDraft(doc, sessionId, next);
    doc.drafts.quick = next ? { currency: session.currency, memberIds: [...session.memberIds], expense: next } : null;
    if (doc.drafts.setup?.kind === 'quick') doc.drafts.setup = null;
  }

  function persist() {
    const meaningfulItems = draft.items.filter(item => item.name || item.amount
      || JSON.stringify(item.beneficiaryIds) !== JSON.stringify(defaults.beneficiaryIds));
    const allowed = { ...defaults, ...draft, items: meaningfulItems };
    const meaningful = draft.mode !== 'new' || JSON.stringify(allowed) !== JSON.stringify(defaults)
      || (quick && (legacy || session.currency !== setup.currency
        || JSON.stringify(session.memberIds) !== JSON.stringify(setup.memberIds)));
    const next = meaningful ? allowed : null;
    const existing = quick ? ui.data.drafts.quick : currentDraft(ui.data, sessionId);
    const proposed = quick && next ? { currency: session.currency, memberIds: session.memberIds, expense: next } : next;
    if (!legacy && JSON.stringify(existing) === JSON.stringify(proposed)) return;
    if (!ui.change(doc => writeDraft(doc, next), { redraw: false })) problem.textContent = ui.t('invalid');
  }

  function updateQuickMember(id, selected) {
    if (session.memberIds.includes(id) === selected) return;
    session.memberIds = changeId(session.memberIds, id, selected);
    eligible = session.memberIds;
    if (!selected) removeDraftPerson(ui.data, session, draft, id);
    else draft.beneficiaryIds = changeId(draft.beneficiaryIds, id, true);
    draft.payerId ||= defaultPayer(ui.data, session) ?? '';
    payer.replaceChildren(...ui.select(draft.payerId,
      [['', ui.t('choosePerson')], ...eligible.map(member => [member, personLabel(member)])]).children);
    payer.value = draft.payerId;
    drawSplit();
    changeField();
  }

  function quickParticipants() {
    const choices = ui.node('div', { class: 'choose-grid' });
    const count = ui.node('span', { class: 'muted compact-note', role: 'status' });
    const draw = () => { count.textContent = ui.t('selectedCount', { count: session.memberIds.length }); choices.replaceChildren(...ui.data.people
      .filter(person => !person.archived || session.memberIds.includes(person.id))
      .map(person => personCheck(ui, person.id, session.memberIds.includes(person.id),
        checked => { updateQuickMember(person.id, checked); count.textContent = ui.t('selectedCount', { count: session.memberIds.length }); },
        ui.node('span', { class: 'setup-person' }, ui.avatar(person.id), participantName(ui, personLabel(person.id)))))); };
    const name = ui.input('', { maxlength: 160 });
    const add = () => {
      if (!name.value.trim()) { name.focus(); return; }
      let id;
      if (name.dataset.selectedContact) id = name.dataset.selectedContact;
      else if (!ui.change(doc => { id = newContact(ui, doc, name.value.trim()); }, { redraw: false })) return;
      updateQuickMember(id, true);
      name.value = '';
      delete name.dataset.selectedContact;
      draw();
      name.focus();
    };
    name.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.defaultPrevented && !event.isComposing) { event.preventDefault(); add(); }
    });
    draw();
    const groups = ui.select('', [['', ui.t('chooseGroup')], ...ui.data.groups.map(group => [group.id, group.name])]);
    const notice = ui.node('p', { class: 'notice', role: 'status' });
    return ui.node('fieldset', { class: 'stack' }, ui.node('legend', { class: 'participant-legend' }, ui.node('span', {}, ui.t('joining')), count), choices,
      ui.data.groups.length ? ui.node('details', { class: 'disclosure' }, ui.node('summary', {}, ui.icon('users'),
        ui.node('span', {}, ui.t('groups')), ui.icon('chevron-down')), ui.node('div', { class: 'inline-add' }, ui.field(ui.t('groups'), groups),
        ui.button(ui.t('apply'), () => {
          const group = ui.data.groups.find(item => item.id === groups.value);
          if (!group) return;
          const available = group.memberIds.filter(id => ui.data.people.some(person => person.id === id && !person.archived));
          for (const id of available) updateQuickMember(id, true);
          notice.textContent = ui.t('groupSkipped', { count: group.memberIds.length - available.length });
          draw();
        }), notice)) : null,
      ui.node('details', { class: 'disclosure' }, ui.node('summary', {}, ui.icon('plus'), ui.node('span', {}, ui.t('addNewPerson')), ui.icon('chevron-down')),
        ui.node('div', { class: 'inline-add' }, contactAutocomplete(ui, name, id => !session.memberIds.includes(id)),
          ui.button(ui.icon('plus'), add, { class: 'icon-button', 'aria-label': ui.t('addPerson') }))));
  }

  function changeField() {
    problem.textContent = '';
    for (const invalid of form.querySelectorAll('[aria-invalid="true"]')) {
      invalid.removeAttribute('aria-invalid');
      invalid.removeAttribute('aria-errormessage');
    }
    persist();
    drawPreview();
  }

  function useExact(details) {
    draft.beneficiaryIds = Object.keys(details.allocation.nominalShares);
    draft.amount = formatMinor(details.totalMinor);
    draft.customAmounts = {};
    amount.value = draft.amount;
    setMethod('custom');
    methodControls.get('custom').focus();
  }

  function drawPreview() {
    if (quick && draft.method === 'equal') {
      shareDisclosure.querySelector('.share-count').textContent = ui.t('selectedCount', { count: draft.beneficiaryIds.length });
    }
    if (draft.method === 'itemized') {
      let total = 0;
      try {
        for (const item of draft.items) {
          if (item.amount.trim()) total += parseMinor(item.amount);
          if (total > MAX_EXPENSE_MINOR) throw new RangeError();
        }
      } catch {
        total = null;
      }
      itemsTotal.replaceChildren(ui.node('strong', {}, ui.t('itemsTotal')),
        total === null ? '—' : ui.money(total, session.currency));
    }
    const inactive = session.inactiveIds.filter(id => allocationPeople(draft).has(id));
    inactiveNotice.textContent = (draft.mode === 'duplicate' || draft.mode === 'new') && inactive.length
      ? `${ui.t('reviewInactive')} ${inactive.map(ui.personName).join(', ')}` : '';
    let details;
    try {
      details = expenseAmounts(draft);
    } catch {
      preview.hidden = true;
      preview.replaceChildren();
      return;
    }
    preview.hidden = false;
    const { allocation, totalMinor } = details;
    const payoff = allocationAcknowledgement({
      ...details, payerId: draft.payerId, method: draft.method, policyId: original?.policyId ?? ROUNDING_POLICY_ID,
    });
    preview.replaceChildren(
      ui.node('div', { class: 'row between allocation-total' }, ui.heading(ui.t('total'), 2), ui.money(totalMinor, session.currency)),
      ui.heading(ui.t('individualShares'), 3),
      ui.list(Object.entries(allocation.nominalShares).map(([id, minor]) => ui.node('div', { class: 'row between' },
        ui.node('span', {}, personLabel(id)), ui.money(minor, session.currency)))),
      ...(allocation.roundingCreditMinor ? [
        ui.node('div', { class: 'row between' },
          ui.node('span', {}, `${ui.t('credit')} · ${ui.personName(draft.payerId)}`),
          ui.money(allocation.roundingCreditMinor, session.currency)),
      ] : []),
      ...(payoff ? [ui.node('p', { class: 'notice' }, ui.t('surplusBody')),
        ui.actions(ui.button(ui.t('exact'), () => useExact(details)))] : []));
  }

  function drawSplit() {
    if (draft.method === 'itemized') {
      amountField.remove();
      amountSpot.hidden = true;
    } else {
      amountSpot.hidden = false;
      if (amountField.parentNode !== amountSpot) amountSpot.append(amountField);
    }
    if (draft.method === 'equal') {
      const checks = selection(ui, eligible, draft.beneficiaryIds, ids => {
        draft.beneficiaryIds = ids;
        changeField();
      }, personLabel);
      if (shareDisclosure) {
        shareDisclosure.replaceChildren(ui.node('summary', {}, ui.icon('users'), ui.node('span', {}, ui.t('shareParticipants')),
          ui.node('small', { class: 'share-count' }), ui.icon('chevron-down')), checks);
        splitFields.replaceChildren(shareDisclosure);
      } else splitFields.replaceChildren(checks);
    } else if (draft.method === 'custom') {
      splitFields.replaceChildren(ui.node('fieldset', { class: 'stack' }, ui.node('legend', {}, ui.t('participants')),
        ui.node('p', { class: 'muted' }, ui.t('customHint')),
        ui.node('div', { class: 'grid' }, eligible.map(id => {
          const input = amountInput(ui, Object.hasOwn(draft.customAmounts, id) ? draft.customAmounts[id] : '');
          input.addEventListener('input', () => {
            if (input.value) draft.customAmounts = { ...draft.customAmounts, [id]: input.value };
            else delete draft.customAmounts[id];
            changeField();
          });
          return ui.field(personLabel(id), input);
        }))));
    } else {
      splitFields.replaceChildren(...draft.items.map((item, index) => {
        const name = ui.input(item.name, { maxlength: 160 });
        const itemAmount = amountInput(ui, item.amount);
        name.addEventListener('input', () => { item.name = name.value; changeField(); });
        itemAmount.addEventListener('input', () => { item.amount = itemAmount.value; changeField(); });
        const remove = ui.button(ui.labelled('trash', ui.t('removeItem')), () => {
          draft.items.splice(index, 1);
          drawSplit();
          changeField();
          const cards = splitFields.querySelectorAll('.item-card');
          (cards[Math.min(index, cards.length - 1)]?.querySelector('input') ?? addItem).focus();
        }, { class: 'button-quiet' });
        return ui.node('fieldset', { class: 'stack item-card' }, ui.node('legend', {}, ui.t('itemNumber', { number: index + 1 })),
          ui.node('div', { class: 'item-fields' },
            autocomplete(ui, name, ui.t('itemName'), () => expenseEntries(ui, true), 'recentItems'),
            ui.field(ui.t('amount'), itemAmount)),
          selection(ui, eligible, item.beneficiaryIds, ids => {
            item.beneficiaryIds = ids;
            changeField();
          }, personLabel, true),
          ui.actions(remove));
      }), ui.node('div', { class: 'row between item-controls' }, addItem, itemsTotal));
    }
  }

  function setMethod(method) {
    draft.method = method;
    methodControls.get(method).checked = true;
    if (method === 'itemized' && !draft.items.length) draft.items.push(blankItem());
    drawSplit();
    changeField();
  }

  for (const [method, radio] of methodControls) radio.addEventListener('change', () => setMethod(method));
  description.addEventListener('input', () => { draft.description = description.value; changeField(); });
  date.addEventListener('input', () => { draft.expenseDate = date.value; changeField(); });
  amount.addEventListener('input', () => { draft.amount = amount.value; changeField(); });
  payer.addEventListener('change', () => { draft.payerId = payer.value; changeField(); });
  if (draft.method === 'itemized' && !draft.items.length) draft.items.push(blankItem());
  if (shareDisclosure) shareDisclosure.open = draft.beneficiaryIds.length !== session.memberIds.length;
  drawSplit();
  drawPreview();

  const saveAnother = ui.node('button', { type: 'submit' }, ui.labelled('plus', ui.t('saveAnother')));
  const discard = ui.button(ui.t('discard'), () => {
    if (!(quick ? ui.data.drafts.quick || ui.data.drafts.setup?.kind === 'quick' : currentDraft(ui.data, sessionId))) {
      return ui.navigate(returnRoute, true);
    }
    ui.dialog({
      title: ui.t('discardQuestion'), confirmLabel: ui.t('discard'), submit: () => {
        if (!ui.change(doc => writeDraft(doc, null), { redraw: false })) return false;
        ui.navigate(returnRoute, true);
        return true;
      },
    });
  }, { class: 'button-quiet danger' });
  const title = quick ? 'quick' : draft.mode === 'edit' ? 'editExpense' : draft.mode === 'duplicate' ? 'duplicateExpense' : 'addExpense';
  const currency = quick ? ui.select(session.currency, [['CNY', '¥ CNY'], ['THB', '฿ THB']], { onchange: event => {
    session.currency = event.target.value;
    prefix.textContent = currencySymbol(session.currency);
    changeField();
  } }) : null;
  const form = ui.node('form', { class: quick ? 'stack expense-form quick-form' : 'panel stack expense-form' },
    ui.node('div', { class: 'page-heading' }, ui.heading(ui.t(title)),
      quick ? null : ui.node('p', { class: 'muted context-subtitle' }, `${ui.sessionName(session)} · ${session.currency}`)),
    quick ? [amountSpot, autocomplete(ui, description, ui.t('description'), () => expenseEntries(ui), 'recentDescriptions'),
      ui.node('div', { class: 'grid paired' }, ui.field(ui.t('date'), date), ui.field(ui.t('currency'), currency)),
      quickParticipants(), ui.field(ui.t('payer'), payer)] :
    ui.node('fieldset', { class: 'stack' }, ui.node('legend', {}, ui.t('expenseDetails')), amountSpot,
    autocomplete(ui, description, ui.t('description'), () => expenseEntries(ui), 'recentDescriptions'),
    baseFields, repeated && !saved ? ui.node('small', {}, ui.t('repeatedExpenseHint')) : null),
    ui.node('fieldset', {}, ui.node('legend', {}, ui.t('method')), ui.node('div', { class: 'method-segments' },
      [...methodControls].map(([method, radio]) => ui.node('label', { class: 'check' }, radio, ui.t(method))))),
    splitFields, inactiveNotice, preview, problem,
    ui.actions(discard),
    ui.node('div', { class: 'actions expense-save-actions' },
      ui.node('button', { class: 'primary', type: 'submit' }, ui.labelled('check', ui.t(quick ? 'saveAndSettle' : 'save'))),
      session.kind === 'quick' ? null : saveAnother));

  function commit(another, acknowledgementKey = null, duplicateId = null) {
    if (committed) return false;
    let savedId = sessionId;
    const savedExpense = ui.change(doc => {
      if (quick) {
        if (session.memberIds.length < 2 || !session.memberIds.includes(draft.payerId)) return false;
        const candidate = buildExpense(draft);
        const duplicate = findDuplicateExpense(doc, candidate, session.currency);
        if (duplicate && duplicate.expense.id !== duplicateId) return false;
        if (candidate.acknowledgement && candidate.acknowledgement.allocationKey !== acknowledgementKey) return false;
        const stamp = now();
        savedId = ui.id(doc);
        const expense = { ...candidate, id: ui.id(doc, [savedId]), createdAt: stamp, updatedAt: stamp };
        doc.sessions.push({
          id: savedId, kind: 'quick', name: candidate.description, currency: session.currency,
          currencyLockedAt: stamp, eventDate: candidate.expenseDate, status: 'open',
          memberIds: [...session.memberIds], inactiveIds: [], expenses: [expense], payments: [],
          createdAt: stamp, updatedAt: stamp, completedAt: null,
        });
        writeDraft(doc, null);
        return true;
      }
      const current = doc.sessions.find(entry => entry.id === sessionId);
      if (current?.status !== 'open' || !current.memberIds.includes(draft.payerId)) return false;
      const editing = draft.mode === 'edit';
      const index = editing ? current.expenses.findIndex(item => item.id === draft.expenseId) : -1;
      if ((editing && index < 0) || (!editing && current.kind === 'quick' && current.expenses.length)) return false;
      if (!editing && current.inactiveIds.some(id => allocationPeople(draft).has(id))) return false;
      const previous = current.expenses[index];
      const candidate = buildExpense(draft, previous);
      const duplicate = findDuplicateExpense(doc, candidate, current.currency, previous?.id);
      if (duplicate && duplicate.expense.id !== duplicateId) return false;
      if (candidate.acknowledgement && (!previous || previous.acknowledgement?.allocationKey !== candidate.acknowledgement.allocationKey)
        && candidate.acknowledgement.allocationKey !== acknowledgementKey) return false;
      const timestamp = now();
      const record = { ...candidate, id: previous?.id ?? ui.id(doc),
        createdAt: previous?.createdAt ?? timestamp, updatedAt: timestamp };
      if (editing) current.expenses[index] = record;
      else current.expenses.push(record);
      current.currencyLockedAt ??= timestamp;
      current.updatedAt = timestamp;
      setExpenseDraft(doc, sessionId, null);
      return true;
    }, { redraw: false, notify: true });
    if (!savedExpense) {
      problem.textContent = ui.t('invalid');
      return false;
    }
    committed = true;
    ui.savedToast('expenseSaved');
    if (quick || (session.kind === 'quick' && !session.expenses.length && draft.mode !== 'edit')) {
      ui.navigate(sessionRoute(savedId, 'settle'), true);
    } else {
      ui.navigate(another ? route : returnRoute, true,
        another ? { payerId: draft.payerId, expenseDate: draft.expenseDate } : null);
    }
    return true;
  }

  function saveExpense(candidate, another, duplicateId = null) {
    const key = candidate.acknowledgement?.allocationKey;
    if (!key || key === original?.acknowledgement?.allocationKey) {
      return commit(another, null, duplicateId);
    }
    const modal = ui.dialog({
      title: ui.t('surplusTitle'), confirmLabel: ui.t('acknowledge'),
      content: [ui.node('p', {}, ui.t('surplusBody')),
        ui.node('p', {}, `${ui.t('credit')} `, ui.money(candidate.allocation.roundingCreditMinor, session.currency))],
      extra: ui.button(ui.t('exact'), () => { modal.close(); useExact(candidate); }),
      submit: modalProblem => {
        const saved = commit(another, key, duplicateId);
        if (!saved) modalProblem.textContent = ui.t('invalid');
        return saved;
      },
    });
    return true;
  }

  function showProblem(message, controls = []) {
    problem.textContent = ui.t(message);
    for (const control of controls) {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-errormessage', problem.id);
    }
    problem.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (committed || document.querySelector('dialog[open]')) return;
    if (quick && session.memberIds.length < 2) return showProblem('choosePeople');
    if (!draft.payerId) return showProblem('choosePayer', [payer]);
    if (draft.mode !== 'edit' && session.inactiveIds.some(id => allocationPeople(draft).has(id))) return showProblem('reviewInactive');
    if (draft.method !== 'itemized') {
      try { parseMinor(draft.amount); } catch { return showProblem('invalidAmount', [amount]); }
    }
    if (draft.method === 'equal' && !draft.beneficiaryIds.length) {
      if (shareDisclosure) shareDisclosure.open = true;
      return showProblem('chooseBeneficiary');
    }
    let candidate;
    try {
      candidate = buildExpense(draft, original);
    } catch {
      return showProblem(draft.method === 'itemized' ? 'invalidItems' : draft.method === 'custom' ? 'invalidShares' : 'invalid',
        splitFields.querySelectorAll('input[inputmode="decimal"]'));
    }
    const another = event.submitter === saveAnother;
    const match = findDuplicateExpense(ui.data, candidate, session.currency, original?.id);
    if (!match && draft.mode !== 'duplicate') return saveExpense(candidate, another);
    confirmDuplicate(ui, match, modalProblem => {
      const saved = saveExpense(candidate, another, match?.expense.id);
      if (!saved) modalProblem.textContent = ui.t('invalid');
      return saved;
    }, ui.t('saveSeparate'));
  });
  return quick ? form : ui.node('div', { class: 'stack' }, form,
    ui.node('details', { class: 'disclosure' }, ui.node('summary', {}, ui.labelled('users', ui.t('manageParticipants')),
      ui.icon('chevron-down')), renderRoster(ui, sessionId)));
}
