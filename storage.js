import {
  allocateCustom, allocateEqual, allocateItems, allocationAcknowledgement, deriveLedger, ROUNDING_POLICY_ID
} from './calculations.js';

export const STORAGE_KEY = 'neptally:data';
export const SCHEMA_VERSION = 2;

const CURRENCIES = new Set(['CNY', 'THB']);
const LANGUAGES = new Set(['en', 'th']);
const THEMES = new Set(['light', 'dark']);
const SESSION_KINDS = new Set(['quick', 'session']);
const SESSION_STATUSES = new Set(['open', 'completed']);
const METHODS = new Set(['equal', 'custom', 'itemized']);
const DRAFT_MODES = new Set(['new', 'edit', 'duplicate']);

export class StorageError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = 'StorageError';
    this.code = code;
  }
}

function requireValue(condition, message) {
  if (!condition) throw new StorageError('invalid', message);
}

function isRecord(value) {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function record(value, label, fields) {
  requireValue(isRecord(value), `Invalid ${label}`);
  if (fields) {
    const keys = Object.keys(value);
    requireValue(keys.length === fields.length && fields.every(field => Object.hasOwn(value, field)), `Invalid ${label} fields`);
  }
}

function array(value, label) {
  requireValue(Array.isArray(value), `Invalid ${label}`);
  return value;
}

function string(value, label) {
  requireValue(typeof value === 'string', `Invalid ${label}`);
}

function named(value, label) {
  requireValue(typeof value === 'string' && value.trim() !== '', `Invalid ${label}`);
}

function isRecordId(value) {
  // A lone UTF-16 surrogate cannot be encoded as part of a session route.
  return typeof value === 'string' && value.trim() !== '' && !/\p{Surrogate}/u.test(value);
}

function isCalendarDate(value) {
  if (typeof value !== 'string' || value.length !== 10
    || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

function calendarDate(value, label) {
  requireValue(isCalendarDate(value), `Invalid ${label}`);
}

function timestamp(value, label) {
  const iso = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$(?![\s\S])/;
  requireValue(typeof value === 'string' && iso.test(value) && isCalendarDate(value.slice(0, 10))
    && Number.isFinite(Date.parse(value)), `Invalid ${label}`);
}

function references(value, allowed, label) {
  const found = new Set();
  for (const id of array(value, label)) {
    requireValue(allowed.has(id) && !found.has(id), `Invalid or repeated ${label} reference`);
    found.add(id);
  }
  return found;
}

function checkedCalculation(operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof RangeError || error instanceof TypeError) {
      throw new StorageError('invalid', 'Invalid financial record', { cause: error });
    }
    throw error;
  }
}

function matchesStored(value, expected) {
  if (value === expected) return true;
  if (Array.isArray(expected)) {
    return Array.isArray(value) && value.length === expected.length
      && expected.every((entry, index) => matchesStored(value[index], entry));
  }
  if (!isRecord(expected) || !isRecord(value)) return false;
  const keys = Object.keys(expected);
  return Object.keys(value).length === keys.length
    && keys.every(key => Object.hasOwn(value, key) && matchesStored(value[key], expected[key]));
}

function validateExpense(expense, members, registerId) {
  record(expense, 'expense', ['id', 'description', 'expenseDate', 'payerId', 'method', 'totalMinor',
    'allocation', 'policyId', 'acknowledgement', 'createdAt', 'updatedAt']);
  registerId(expense.id);
  string(expense.description, 'expense description');
  calendarDate(expense.expenseDate, 'expense date');
  requireValue(members.has(expense.payerId), 'Invalid payer reference');
  requireValue(expense.policyId === ROUNDING_POLICY_ID, 'Unsupported rounding policy');
  requireValue(METHODS.has(expense.method), 'Invalid allocation method');
  timestamp(expense.createdAt, 'expense creation time');
  timestamp(expense.updatedAt, 'expense update time');
  record(expense.allocation, 'allocation');
  const { method, totalMinor, allocation } = expense;
  const expected = checkedCalculation(() => {
    if (method === 'equal') return allocateEqual(totalMinor, allocation.beneficiaryIds);
    if (method === 'custom') return allocateCustom(totalMinor, allocation.customShares);
    return allocateItems(allocation.items);
  });
  if (method === 'itemized') requireValue(expected.totalMinor === totalMinor, 'Item totals must match the expense');
  requireValue(matchesStored(allocation, expected), 'Stored allocation differs from the saved inputs');
  const acknowledgement = allocationAcknowledgement({ ...expense, allocation: expected });
  requireValue(matchesStored(expense.acknowledgement, acknowledgement), 'Invalid allocation acknowledgement');
}

function validatePayment(payment, members, registerId) {
  record(payment, 'payment', ['id', 'fromId', 'toId', 'amountMinor', 'paymentDate', 'createdAt']);
  registerId(payment.id);
  requireValue(members.has(payment.fromId) && members.has(payment.toId), 'Invalid payment participant');
  calendarDate(payment.paymentDate, 'payment date');
  timestamp(payment.createdAt, 'payment creation time');
}

function validateSession(session, people, registerId) {
  record(session, 'session', ['id', 'kind', 'name', 'currency', 'currencyLockedAt', 'eventDate', 'status',
    'memberIds', 'inactiveIds', 'expenses', 'payments', 'createdAt', 'updatedAt', 'completedAt']);
  registerId(session.id);
  requireValue(SESSION_KINDS.has(session.kind), 'Invalid session kind');
  requireValue(SESSION_STATUSES.has(session.status), 'Invalid session status');
  requireValue(CURRENCIES.has(session.currency), 'Unsupported session currency');
  string(session.name, 'session name');
  if (session.kind === 'session') named(session.name, 'session name');
  calendarDate(session.eventDate, 'session date');
  timestamp(session.createdAt, 'session creation time');
  timestamp(session.updatedAt, 'session update time');
  const members = references(session.memberIds, people, 'session participant');
  const inactive = references(session.inactiveIds, members, 'inactive participant');
  requireValue(members.size > inactive.size, 'At least one session participant must be active');
  const expenses = array(session.expenses, 'session expenses');
  const payments = array(session.payments, 'session payments');
  if (session.kind === 'quick') requireValue(expenses.length <= 1, 'Quick Split can contain only one expense');
  if (session.currencyLockedAt !== null || expenses.length || payments.length) {
    timestamp(session.currencyLockedAt, 'currency lock time');
  }
  for (const expense of expenses) validateExpense(expense, members, registerId);
  for (const payment of payments) validatePayment(payment, members, registerId);
  const ledger = checkedCalculation(() => deriveLedger(session));
  if (session.status === 'completed') {
    timestamp(session.completedAt, 'completion time');
    requireValue(expenses.length > 0 && ledger.people.every(person => person.netMinor === 0),
      'Completed sessions require a saved expense and a settled balance');
  } else {
    requireValue(session.completedAt === null, 'Open session has a completion time');
  }
}

function validateExpenseDraftFields(draft, members) {
  string(draft.description, 'draft expense description');
  string(draft.expenseDate, 'draft expense date');
  string(draft.amount, 'draft expense amount');
  requireValue(draft.payerId === '' || members.has(draft.payerId), 'Invalid draft payer reference');
  requireValue(METHODS.has(draft.method), 'Invalid draft allocation method');
  references(draft.beneficiaryIds, members, 'draft beneficiary');
  record(draft.customAmounts, 'draft custom amounts');
  for (const [memberId, amount] of Object.entries(draft.customAmounts)) {
    requireValue(members.has(memberId), 'Invalid draft custom share reference');
    string(amount, 'draft custom share amount');
  }
  for (const item of array(draft.items, 'draft items')) {
    record(item, 'draft item', ['name', 'amount', 'beneficiaryIds']);
    string(item.name, 'draft item name');
    string(item.amount, 'draft item amount');
    references(item.beneficiaryIds, members, 'draft item beneficiary');
  }
}

function validateDrafts(drafts, people, sessions, legacy) {
  record(drafts, 'drafts', legacy ? ['setup', 'bySessionId'] : ['setup', 'bySessionId', 'quick']);
  if (!legacy && drafts.quick !== null) {
    requireValue(drafts.setup?.kind !== 'quick', 'Multiple unattached Quick Split drafts');
    const quick = drafts.quick;
    record(quick, 'Quick Split draft', ['currency', 'memberIds', 'expense']);
    requireValue(CURRENCIES.has(quick.currency), 'Invalid Quick Split currency');
    references(quick.memberIds, people, 'Quick Split participant');
    const expense = quick.expense;
    record(expense, 'Quick Split expense draft', ['mode', 'description', 'expenseDate', 'payerId', 'method',
      'amount', 'beneficiaryIds', 'customAmounts', 'items']);
    requireValue(expense.mode === 'new', 'Invalid Quick Split draft mode');
    validateExpenseDraftFields(expense, new Set(quick.memberIds));
  }
  if (drafts.setup !== null) {
    const setup = drafts.setup;
    record(setup, 'setup draft', ['mode', 'kind', 'name', 'eventDate', 'currency', 'memberIds']);
    requireValue(setup.mode === 'setup' && SESSION_KINDS.has(setup.kind) && CURRENCIES.has(setup.currency),
      'Invalid setup draft choices');
    string(setup.name, 'draft session name');
    string(setup.eventDate, 'draft session date');
    references(setup.memberIds, people, 'draft participant');
  }

  record(drafts.bySessionId, 'session drafts');
  for (const [id, draft] of Object.entries(drafts.bySessionId)) {
    const session = sessions.get(id);
    requireValue(session?.status === 'open', 'Draft must reference an open session');
    record(draft, 'expense draft');
    requireValue(DRAFT_MODES.has(draft.mode), 'Invalid draft mode');
    const fields = ['mode', 'description', 'expenseDate', 'payerId', 'method', 'amount',
      'beneficiaryIds', 'customAmounts', 'items'];
    if (draft.mode === 'edit') fields.push('expenseId');
    record(draft, 'expense draft', fields);
    if (draft.mode === 'edit') {
      requireValue(session.expenses.some(expense => expense.id === draft.expenseId), 'Invalid draft expense reference');
    }
    const members = new Set(session.memberIds);
    validateExpenseDraftFields(draft, members);
  }
}

export function validateDocument(document) {
  return validateSchema(document, SCHEMA_VERSION);
}

function validateSchema(document, version) {
  record(document, 'storage document');
  requireValue(Number.isSafeInteger(document.schemaVersion) && document.schemaVersion >= 0, 'Invalid schema version');
  if (document.schemaVersion !== version) {
    throw new StorageError('unsupported', 'Unsupported storage schema');
  }
  record(document, 'storage document', ['schemaVersion', 'revision', 'preferences', 'people', 'groups', 'sessions', 'drafts']);
  requireValue(Number.isSafeInteger(document.revision) && document.revision >= 0, 'Invalid storage revision');

  const ids = new Set();
  function registerId(id) {
    requireValue(isRecordId(id), 'Invalid record ID');
    requireValue(!ids.has(id), 'Duplicate record ID');
    ids.add(id);
  }

  const { preferences } = document;
  record(preferences, 'preferences', ['selfPersonId', 'language', 'theme', 'defaultCurrency']);
  requireValue(LANGUAGES.has(preferences.language) && THEMES.has(preferences.theme)
    && CURRENCIES.has(preferences.defaultCurrency), 'Unsupported preferences');
  const people = new Set();
  for (const person of array(document.people, 'people')) {
    record(person, 'person', ['id', 'name', 'archived', 'createdAt', 'updatedAt']);
    registerId(person.id);
    string(person.name, 'person name');
    if (person.id !== preferences.selfPersonId) named(person.name, 'contact name');
    requireValue(typeof person.archived === 'boolean', 'Invalid contact archive flag');
    timestamp(person.createdAt, 'person creation time');
    timestamp(person.updatedAt, 'person update time');
    people.add(person.id);
  }
  requireValue(people.has(preferences.selfPersonId), 'Missing profile person');

  for (const group of array(document.groups, 'groups')) {
    record(group, 'group', ['id', 'name', 'memberIds']);
    registerId(group.id);
    named(group.name, 'group name');
    references(group.memberIds, people, 'group member');
  }
  const sessions = new Map();
  for (const session of array(document.sessions, 'sessions')) {
    validateSession(session, people, registerId);
    sessions.set(session.id, session);
  }
  validateDrafts(document.drafts, people, sessions, version === 1);
  return document;
}

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (globalThis.crypto?.getRandomValues) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function createId(document, reservedIds = [], generate = randomId) {
  const occupied = new Set(reservedIds);
  if (document) {
    for (const person of document.people) occupied.add(person.id);
    for (const group of document.groups) occupied.add(group.id);
    for (const session of document.sessions) {
      occupied.add(session.id);
      for (const expense of session.expenses) occupied.add(expense.id);
      for (const payment of session.payments) occupied.add(payment.id);
    }
  }
  for (let attempt = 0; attempt < 32; attempt++) {
    const id = generate();
    if (isRecordId(id) && !occupied.has(id)) return id;
  }
  throw new StorageError('invalid', 'Could not create a unique record ID');
}

export function createEmptyDocument({
  language = 'en', theme = 'light', defaultCurrency = 'CNY',
  now = new Date().toISOString(), selfPersonId = createId()
} = {}) {
  return validateDocument({
    schemaVersion: SCHEMA_VERSION, revision: 0,
    preferences: { selfPersonId, language, theme, defaultCurrency },
    people: [{ id: selfPersonId, name: '', archived: false, createdAt: now, updatedAt: now }],
    groups: [], sessions: [], drafts: { setup: null, bySessionId: {}, quick: null }
  });
}

function parseDocument(json) {
  if (typeof json !== 'string') throw new StorageError('corrupt', 'Expected a JSON document');
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new StorageError('corrupt', 'Invalid JSON document', { cause: error });
  }
  if (parsed?.schemaVersion === 1 || parsed?.schemaVersion === SCHEMA_VERSION) {
    // JSON.parse can round a fractional token to an integer before validation.
    // Skip valid JSON strings and require ordinary integer tokens in our schema.
    const tokens = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    for (const [token] of json.matchAll(tokens)) {
      requireValue(token.startsWith('"') || /^-?\d+$/.test(token), 'Expected integer JSON numbers');
    }
  }
  if (parsed?.schemaVersion === 1) {
    return migrateDocument(parsed, { migrations: new Map([[1, document => {
      validateSchema(document, 1);
      return { ...document, schemaVersion: 2, drafts: { ...document.drafts, quick: null } };
    }]]) });
  }
  return validateDocument(parsed);
}

function storageDriver(driver) {
  return driver === undefined ? globalThis.localStorage : driver;
}

export function loadDocument(driver, defaults = {}) {
  let raw;
  try {
    raw = storageDriver(driver).getItem(STORAGE_KEY);
  } catch {
    return { status: 'blocked', document: createEmptyDocument(defaults), raw: null };
  }
  if (raw === null) return { status: 'empty', document: createEmptyDocument(defaults), raw: null };
  try {
    return { status: 'ready', document: parseDocument(raw), raw };
  } catch (error) {
    const status = error.code === 'unsupported' ? 'unsupported' : 'corrupt';
    return { status, document: createEmptyDocument(defaults), raw };
  }
}

function writeDocument(driver, proposed, expectedRaw, replace) {
  validateDocument(proposed);
  let current = null;
  if (expectedRaw !== null) {
    try {
      current = parseDocument(expectedRaw);
    } catch {
      return { status: 'blocked', document: proposed, raw: expectedRaw };
    }
  }
  const currentRevision = current?.revision ?? 0;
  if (!replace && proposed.revision !== currentRevision) {
    return { status: 'stale', document: proposed, raw: expectedRaw };
  }
  if (!replace && current) {
    const locked = new Map(current.sessions.filter(session => session.currencyLockedAt).map(session => [session.id, session]));
    for (const session of proposed.sessions) {
      const previous = locked.get(session.id);
      requireValue(!previous || (session.currency === previous.currency &&
        session.currencyLockedAt === previous.currencyLockedAt), 'Session currency is locked');
    }
  }
  if (currentRevision === Number.MAX_SAFE_INTEGER) {
    return { status: 'blocked', document: proposed, raw: expectedRaw };
  }
  const document = { ...proposed, revision: currentRevision + 1 };
  const raw = JSON.stringify(document);
  try {
    const store = storageDriver(driver);
    // Compare the complete opening snapshot immediately before the single root write.
    if (store.getItem(STORAGE_KEY) !== expectedRaw) {
      return { status: 'stale', document: proposed, raw: expectedRaw };
    }
    store.setItem(STORAGE_KEY, raw);
  } catch {
    return { status: 'blocked', document: proposed, raw: expectedRaw };
  }
  return { status: 'saved', document: replace ? JSON.parse(raw) : document, raw };
}

export function saveDocument(driver, proposed, expectedRaw) {
  return writeDocument(driver, proposed, expectedRaw, false);
}

export function exportDocument(document) {
  return JSON.stringify(validateDocument(document), null, 2);
}

function freezeDocument(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeDocument(child);
    Object.freeze(value);
  }
  return value;
}

export function prepareRestore(json, currentDocument, expectedRaw) {
  const document = parseDocument(json);
  const counts = {
    people: document.people.length,
    groups: document.groups.length,
    sessions: document.sessions.length,
    expenses: 0,
    payments: 0,
    drafts: Object.keys(document.drafts.bySessionId).length + Number(document.drafts.setup !== null) + Number(document.drafts.quick !== null)
  };
  for (const session of document.sessions) {
    counts.expenses += session.expenses.length;
    counts.payments += session.payments.length;
    requireValue(Number.isSafeInteger(counts.expenses) && Number.isSafeInteger(counts.payments), 'Invalid restore counts');
  }
  return freezeDocument({ document, counts, backup: exportDocument(currentDocument), expectedRaw });
}

export function applyRestore(driver, prepared) {
  return writeDocument(driver, prepared.document, prepared.expectedRaw, true);
}

export function migrateDocument(source, {
  targetVersion = SCHEMA_VERSION, migrations = new Map(), validate = validateDocument
} = {}) {
  try {
    record(source, 'migration source');
    requireValue(Number.isSafeInteger(source.schemaVersion) && Number.isSafeInteger(targetVersion)
      && source.schemaVersion >= 0 && source.schemaVersion <= targetVersion, 'Invalid migration versions');
    let document = structuredClone(source);
    while (document.schemaVersion < targetVersion) {
      const version = document.schemaVersion;
      const step = migrations.get(version);
      requireValue(typeof step === 'function', 'Missing migration step');
      document = step(document);
      requireValue(isRecord(document) && document.schemaVersion === version + 1, 'Migration did not advance one version');
    }
    validate(document);
    return document;
  } catch (error) {
    throw new StorageError('migration', 'Document migration failed', { cause: error });
  }
}

function remapSession(session, from, to) {
  const id = value => value === from ? to : value;
  const shares = values => Object.fromEntries(Object.entries(values).map(([person, amount]) => [id(person), amount]));
  const remapAllocation = allocation => ({
    ...allocation,
    nominalShares: shares(allocation.nominalShares),
    ...(allocation.beneficiaryIds ? { beneficiaryIds: allocation.beneficiaryIds.map(id) } : {}),
    ...(allocation.customShares ? { customShares: shares(allocation.customShares) } : {}),
    ...(allocation.items ? { items: allocation.items.map(remapAllocation) } : {}),
  });
  const mapped = {
    ...session,
    memberIds: session.memberIds.map(id),
    inactiveIds: session.inactiveIds.map(id),
    expenses: session.expenses.map(expense => {
      const next = { ...expense, payerId: id(expense.payerId), allocation: remapAllocation(expense.allocation) };
      next.acknowledgement = allocationAcknowledgement(next);
      return next;
    }),
    payments: session.payments.map(payment => ({ ...payment, fromId: id(payment.fromId), toId: id(payment.toId) })),
  };
  const before = deriveLedger(session);
  const expected = { ...before, people: before.people.map(person => ({ ...person, id: id(person.id) })) };
  requireValue(matchesStored(deriveLedger(mapped), expected), 'Profile mapping changes balances');
  return mapped;
}

function canReplaceSession(current, incoming, draft) {
  if (current.currency !== incoming.currency) return false;
  if (!draft) return true;
  if (incoming.status !== 'open' || current.kind !== incoming.kind
    || !matchesStored(incoming.memberIds, current.memberIds)
    || !matchesStored(incoming.inactiveIds, current.inactiveIds)) return false;
  return draft.mode !== 'edit' || matchesStored(
    incoming.expenses.find(expense => expense.id === draft.expenseId),
    current.expenses.find(expense => expense.id === draft.expenseId));
}

export function prepareMerge(prepared, current, { mapProfile = false, exclude = [], useImported = [] } = {}) {
  const incoming = prepared.document;
  const from = incoming.preferences.selfPersonId;
  const to = current.preferences.selfPersonId;
  const needsMapping = from !== to;
  const ambiguous = needsMapping && (incoming.people.some(person => person.id === to)
    || current.people.some(person => person.id === from));
  const map = needsMapping && mapProfile && !ambiguous;
  const skipped = new Set(exclude);
  const replacements = new Set(useImported);
  const mapId = id => map && id === from ? to : id;
  const result = { ...current };
  const counts = { additions: 0, duplicates: 0, kept: 0 };
  for (const type of ['people', 'groups']) {
    const existing = new Map(current[type].map(item => [item.id, item]));
    result[type] = [...current[type]];
    for (const item of incoming[type]) {
      if (map && type === 'people' && item.id === from) continue;
      const mapped = map && type === 'groups' ? { ...item, memberIds: item.memberIds.map(mapId) } : item;
      const previous = existing.get(item.id);
      if (!previous) {
        result[type].push(mapped);
        counts.additions++;
      } else if (matchesStored(mapped, previous)) counts.duplicates++;
      else counts.kept++;
    }
  }
  const byId = new Map(current.sessions.map(session => [session.id, session]));
  const sessions = incoming.sessions.map(source => {
    const imported = map ? remapSession(source, from, to) : source;
    const currentSession = byId.get(imported.id);
    const state = !currentSession ? 'new' : matchesStored(imported, currentSession) ? 'duplicate' : 'conflict';
    const draft = Object.hasOwn(current.drafts.bySessionId, imported.id) ? current.drafts.bySessionId[imported.id] : null;
    const canReplace = state === 'conflict' && canReplaceSession(currentSession, imported, draft);
    if (!skipped.has(imported.id)) {
      if (state === 'new' || (canReplace && replacements.has(imported.id))) byId.set(imported.id, imported);
    }
    return { imported, current: currentSession, state, canReplace };
  });
  result.sessions = [...byId.values()];
  return { document: result, sessions, counts, needsMapping, ambiguous, map };
}

export function applyMerge(driver, prepared, current, choices) {
  if (exportDocument(current) !== prepared.backup) return { status: 'stale' };
  const proposal = prepareMerge(prepared, current, choices);
  requireValue(!proposal.ambiguous && (!proposal.needsMapping || proposal.map), 'Profile mapping needs confirmation');
  const requested = new Set(choices?.useImported);
  requireValue([...requested].every(id => proposal.sessions.some(row => row.imported.id === id && row.canReplace)),
    'Unsafe session replacement');
  validateDocument(proposal.document);
  if (matchesStored(proposal.document, current)) {
    try {
      return { status: storageDriver(driver).getItem(STORAGE_KEY) === prepared.expectedRaw ? 'unchanged' : 'stale' };
    } catch {
      return { status: 'blocked' };
    }
  }
  return applyRestore(driver, { document: proposal.document, expectedRaw: prepared.expectedRaw });
}
