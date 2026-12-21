import assert from 'node:assert/strict';
import test from 'node:test';
import * as storage from '../storage.js';

const {
  STORAGE_KEY, createEmptyDocument, validateDocument, loadDocument, saveDocument,
  exportDocument, prepareRestore, applyRestore, createId, migrateDocument
} = storage;
const stamp = '2026-11-30T02:18:23.412Z';
const localDate = '2026-11-30';

function dataFixture() {
  return {
    schemaVersion: 2,
    revision: 12,
    preferences: { selfPersonId: 'self-1', language: 'th', theme: 'dark', defaultCurrency: 'THB' },
    people: [
      { id: 'self-1', name: '', archived: false, createdAt: stamp, updatedAt: stamp },
      { id: 'friend-1', name: '<script>แป้ง</script>', archived: true, createdAt: stamp, updatedAt: stamp }
    ],
    groups: [{ id: 'group-1', name: 'Dinner group', memberIds: ['self-1', 'friend-1'] }],
    sessions: [{
      id: 'session-1', kind: 'session', name: 'Dinner', currency: 'CNY', currencyLockedAt: stamp,
      eventDate: localDate, status: 'open', memberIds: ['self-1', 'friend-1'], inactiveIds: ['friend-1'],
      expenses: [{
        id: 'expense-1', description: 'Rice', expenseDate: localDate, payerId: 'self-1',
        method: 'equal', totalMinor: 299,
        allocation: { beneficiaryIds: ['self-1', 'friend-1'],
          nominalShares: { 'self-1': 150, 'friend-1': 150 }, roundingCreditMinor: 1 },
        policyId: 'ceil-v1', acknowledgement: null, createdAt: stamp, updatedAt: stamp
      }],
      payments: [{ id: 'payment-1', fromId: 'friend-1', toId: 'self-1', amountMinor: 50,
        paymentDate: localDate, createdAt: stamp }],
      createdAt: stamp, updatedAt: stamp, completedAt: null
    }],
    drafts: {
      quick: null,
      setup: { mode: 'setup', kind: 'session', name: 'in progress', eventDate: '', currency: 'THB',
        memberIds: [] },
      bySessionId: {
        'session-1': {
          mode: 'edit', expenseId: 'expense-1', description: 'Draft edit', expenseDate: '', payerId: '',
          method: 'itemized', amount: '11.', beneficiaryIds: ['friend-1'], customAmounts: { 'friend-1': 'x' },
          items: [{ name: 'Draft item', amount: '1.', beneficiaryIds: ['self-1', 'friend-1'] }]
        }
      }
    }
  };
}

function memoryStorage(raw = null) {
  const data = new Map(raw === null ? [] : [[STORAGE_KEY, raw]]);
  return { data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

const defaultSettings = { language: 'th', theme: 'dark', selfPersonId: 'self-1', now: stamp };

test('V1 storage and backups migrate without changing records, preferences or legacy drafts', () => {
  const expected = dataFixture();
  expected.drafts.setup.kind = 'quick';
  const legacy = structuredClone(expected);
  legacy.schemaVersion = 1;
  delete legacy.drafts.quick;
  const raw = JSON.stringify(legacy);
  const driver = memoryStorage(raw);
  assert.deepEqual(loadDocument(driver).document, expected);
  assert.equal(driver.getItem(STORAGE_KEY), raw);
  assert.equal(saveDocument(driver, expected, raw).status, 'saved');
  assert.equal(JSON.parse(driver.getItem(STORAGE_KEY)).schemaVersion, 2);
  const replacement = prepareRestore(raw, expected, driver.getItem(STORAGE_KEY));
  assert.deepEqual(replacement.document, expected);
  assert.equal(applyRestore(driver, replacement).status, 'saved');
});

test('failed V1 migration preserves the original stored bytes and rejects the backup', () => {
  const legacy = dataFixture();
  legacy.schemaVersion = 1;
  delete legacy.drafts.quick;
  legacy.sessions[0].expenses[0].payerId = 'missing';
  const raw = JSON.stringify(legacy);
  const driver = memoryStorage(raw);
  assert.equal(loadDocument(driver).status, 'corrupt');
  assert.equal(driver.getItem(STORAGE_KEY), raw);
  assert.throws(() => prepareRestore(raw, dataFixture(), raw), { code: 'migration' });
});

test('V2 backup exports and restores the combined Quick Split draft without adding a session', () => {
  const doc = dataFixture();
  const { expenseId, ...expense } = doc.drafts.bySessionId['session-1'];
  doc.drafts.quick = { currency: 'THB', memberIds: ['self-1', 'friend-1'], expense: { ...expense, mode: 'new' } };
  const driver = memoryStorage();
  const backup = exportDocument(doc);
  const prepared = prepareRestore(backup, createEmptyDocument(defaultSettings), null);
  assert.equal(prepared.counts.drafts, 3);
  assert.equal(applyRestore(driver, prepared).status, 'saved');
  const restored = loadDocument(driver).document;
  assert.deepEqual(restored.drafts, doc.drafts);
  assert.deepEqual(restored.sessions, doc.sessions);
});

test('normal writes cannot change or clear a surviving currency lock', () => {
  const original = dataFixture();
  const raw = exportDocument(original);
  const driver = memoryStorage(raw);
  const recurrency = structuredClone(original);
  recurrency.sessions[0].currency = 'THB';
  assert.throws(() => saveDocument(driver, recurrency, raw));
  const unlocked = structuredClone(original);
  unlocked.sessions[0].currencyLockedAt = null;
  unlocked.sessions[0].expenses = [];
  unlocked.sessions[0].payments = [];
  unlocked.drafts.bySessionId = {};
  assert.throws(() => saveDocument(driver, unlocked, raw));
  assert.equal(driver.getItem(STORAGE_KEY), raw);
});

test('fractional JSON money cannot silently round into a valid minor-unit integer', () => {
  const original = dataFixture();
  const raw = exportDocument(original);
  const edited = raw.replace(/("totalMinor":\s*)299/, '$1299.0000000000000001');
  assert.notEqual(edited, raw);
  assert.throws(() => prepareRestore(edited, original, raw));
});

test('starts clean and honors first-visit preferences without writing at startup', () => {
  const driver = memoryStorage();
  const loaded = loadDocument(driver, defaultSettings);
  assert.equal(loaded.status, 'empty');
  assert.equal(loaded.raw, null);
  assert.deepEqual(loaded.document, {
    schemaVersion: 2, revision: 0,
    preferences: { selfPersonId: 'self-1', language: 'th', theme: 'dark', defaultCurrency: 'CNY' },
    people: [{ id: 'self-1', name: '', archived: false, createdAt: stamp, updatedAt: stamp }],
    groups: [], sessions: [], drafts: { setup: null, bySessionId: {}, quick: null }
  });
  assert.equal(driver.data.size, 0);
});

test('blocked storage returns a valid exportable document', () => {
  const driver = { getItem() { throw new DOMException('Unavailable', 'SecurityError'); } };
  const loaded = loadDocument(driver, defaultSettings);
  assert.equal(loaded.status, 'blocked');
  assert.equal(loaded.raw, null);
  assert.deepEqual(JSON.parse(exportDocument(loaded.document)), loaded.document);
});

test('V2 round-trips retained IDs, historical shares and incomplete raw drafts', () => {
  const fixture = dataFixture();
  const raw = exportDocument(fixture);
  const driver = memoryStorage(raw);
  assert.deepEqual(loadDocument(driver), { status: 'ready', document: fixture, raw });
  assert.deepEqual(JSON.parse(raw).drafts, fixture.drafts);
  const saved = saveDocument(driver, { ...fixture, preferences: { ...fixture.preferences, theme: 'light' } }, raw);
  assert.equal(saved.status, 'saved');
  assert.equal(saved.document.revision, 13);
  assert.equal(loadDocument(driver).document.preferences.theme, 'light');
  assert.deepEqual(loadDocument(driver).document.sessions, fixture.sessions);
  assert.equal(driver.data.size, 1);
});

test('bad JSON, invalid schema 1 and unsupported versions stay byte-for-byte intact', () => {
  const invalidShape = JSON.stringify({ schemaVersion: 1, revision: 0 });
  const unsupported = JSON.stringify({ ...dataFixture(), schemaVersion: 3 });
  for (const [raw, status] of [['broken{', 'corrupt'], [invalidShape, 'corrupt'], [unsupported, 'unsupported']]) {
    const driver = memoryStorage(raw);
    const loaded = loadDocument(driver, defaultSettings);
    assert.equal(loaded.status, status);
    assert.equal(loaded.raw, raw);
    assert.equal(loadDocument(driver, defaultSettings).document.sessions.length, 0);
    assert.equal(saveDocument(driver, loaded.document, raw).status, 'blocked');
    assert.equal(applyRestore(driver, prepareRestore(exportDocument(dataFixture()), loaded.document, raw)).status, 'blocked');
    assert.equal(driver.getItem(STORAGE_KEY), raw);
  }
});

test('rejects forged amounts and shares, damaged references, duplicate IDs and unsupported settings', () => {
  const invalid = [
    document => { document.preferences.selfPersonId = 'missing'; },
    document => { document.preferences.defaultCurrency = 'EUR'; },
    document => { document.people[1].id = 'self-1'; },
    document => { document.groups[0].id = 'expense-1'; },
    document => { document.groups[0].memberIds.push('missing'); },
    document => { document.sessions[0].memberIds.push('missing'); },
    document => { document.sessions[0].inactiveIds.push('self-1'); },
    document => { document.sessions[0].expenses[0].payerId = 'missing'; },
    document => { document.sessions[0].expenses[0].totalMinor = 0; },
    document => { document.sessions[0].expenses[0].totalMinor = 100_000_001; },
    document => { document.sessions[0].expenses[0].policyId = 'unknown'; },
    document => { document.sessions[0].expenses[0].expenseDate = '2026-02-30'; },
    document => { document.sessions[0].expenses[0].allocation.nominalShares['self-1'] = 149; },
    document => { document.sessions[0].expenses[0].allocation.roundingCreditMinor = 0; },
    document => { document.sessions[0].payments[0].amountMinor = Number.MAX_SAFE_INTEGER + 1; },
    document => { document.sessions[0].payments[0].toId = 'friend-1'; },
    document => { document.sessions[0].currencyLockedAt = null; },
    document => { document.sessions[0].eventDate = '2026-13-01'; },
    document => { document.sessions[0].createdAt = '2026-11-30'; }
  ];
  const valid = dataFixture();
  const raw = exportDocument(valid);
  const driver = memoryStorage(raw);
  for (const invalidate of invalid) {
    const document = dataFixture();
    invalidate(document);
    assert.throws(() => validateDocument(document), { code: 'invalid' });
    assert.throws(() => prepareRestore(JSON.stringify(document), valid, raw), { code: 'invalid' });
    assert.equal(driver.getItem(STORAGE_KEY), raw);
  }
});

test('invalid drafts cannot point to an orphan session, expense or participant', () => {
  const invalid = [
    draft => { draft.setup.memberIds = ['missing']; },
    draft => { draft.bySessionId.missing = draft.bySessionId['session-1']; },
    draft => { draft.bySessionId['session-1'].expenseId = 'missing'; },
    draft => { draft.bySessionId['session-1'].items[0].beneficiaryIds = ['missing']; },
    draft => { draft.bySessionId['session-1'].customAmounts['missing'] = '0.12'; },
    draft => { draft.bySessionId['session-1'].customAmounts['friend-1'] = 1000; },
    draft => { draft.bySessionId['session-1'].payerId = 'missing'; },
    draft => { draft.bySessionId['session-1'].mode = 'setup'; }
  ];
  for (const invalidate of invalid) {
    const document = dataFixture();
    invalidate(document.drafts);
    assert.throws(() => validateDocument(document), { code: 'invalid' });
  }
});

test('participant and session IDs that match prototype property names are handled as own keys', () => {
  const fixture = dataFixture();
  const old = 'friend-1';
  const name = '__proto__';
  fixture.people[1].id = name;
  fixture.groups[0].memberIds[1] = name;
  fixture.sessions[0].memberIds[1] = name;
  fixture.sessions[0].inactiveIds[0] = name;
  fixture.sessions[0].expenses[0].allocation.beneficiaryIds[1] = name;
  fixture.sessions[0].expenses[0].allocation.nominalShares = { 'self-1': 150, [name]: 150 };
  fixture.sessions[0].payments[0].fromId = name;
  const draft = fixture.drafts.bySessionId['session-1'];
  draft.beneficiaryIds[0] = name;
  draft.customAmounts = { [name]: draft.customAmounts[old] };
  draft.items[0].beneficiaryIds[1] = name;
  fixture.sessions[0].id = 'constructor';
  fixture.drafts.bySessionId = { constructor: draft };
  assert.deepEqual(loadDocument(memoryStorage(exportDocument(fixture))).document, fixture);
  assert.equal(Object.prototype[old], undefined);
});

test('storage accepts Unicode record IDs that can be routed and rejects an unpaired surrogate', () => {
  const fixture = dataFixture();
  const draft = fixture.drafts.bySessionId['session-1'];
  const session = fixture.sessions[0];
  session.id = 'แป้ง💫/20';
  fixture.drafts.bySessionId = { [session.id]: draft };
  assert.doesNotThrow(() => validateDocument(fixture));
  session.id = '\uD800';
  fixture.drafts.bySessionId = { [session.id]: draft };
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
});

test('forged or missing surplus acknowledgement is rejected and editing text preserves a valid one', async () => {
  const { allocateEqual, allocationAcknowledgement } = await import('../calculations.js');
  const fixture = dataFixture();
  const session = fixture.sessions[0];
  session.memberIds.push('guest-2');
  fixture.people.push({ id: 'guest-2', name: 'Guest', archived: false, createdAt: stamp, updatedAt: stamp });
  const expense = session.expenses[0];
  expense.totalMinor = 3;
  expense.allocation = allocateEqual(3, ['friend-1', 'guest-2']);
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
  expense.acknowledgement = allocationAcknowledgement(expense);
  expense.description = 'Updated only';
  assert.deepEqual(loadDocument(memoryStorage(exportDocument(fixture))).document, fixture);
  expense.payerId = 'guest-2';
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
});

test('itemized imports validate every stored item allocation as well as the bill total', async () => {
  const { allocateItems } = await import('../calculations.js');
  const fixture = dataFixture();
  const expense = fixture.sessions[0].expenses[0];
  expense.method = 'itemized';
  expense.allocation = allocateItems([
    { name: 'Lunch', amountMinor: 100, beneficiaryIds: ['self-1', 'friend-1'] },
    { name: 'Dinner', amountMinor: 199, beneficiaryIds: ['self-1', 'friend-1'] }
  ]);
  assert.doesNotThrow(() => validateDocument(fixture));
  expense.allocation.items[0].nominalShares['friend-1'] = 49;
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
});

test('completed sessions require a settled ledger, no session draft and at least one expense', () => {
  const fixture = dataFixture();
  const session = fixture.sessions[0];
  session.status = 'completed';
  session.completedAt = stamp;
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
  delete fixture.drafts.bySessionId[session.id];
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
  session.payments[0].amountMinor = 150;
  assert.doesNotThrow(() => validateDocument(fixture));
  session.expenses = [];
  session.payments = [];
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
});

test('refuses cumulative repayment overflow, including when the affected parties differ', () => {
  const fixture = dataFixture();
  fixture.sessions[0].payments[0].amountMinor = Number.MAX_SAFE_INTEGER;
  fixture.sessions[0].payments.push({ id: 'payment-2', fromId: 'self-1', toId: 'friend-1', amountMinor: 1,
    paymentDate: localDate, createdAt: stamp });
  assert.throws(() => validateDocument(fixture), { code: 'invalid' });
});

test('quota failure preserves stored bytes and provides the validated pending work for export', () => {
  const document = createEmptyDocument(defaultSettings);
  const driver = memoryStorage();
  const first = saveDocument(driver, document, null);
  const pending = { ...first.document, preferences: { ...first.document.preferences, theme: 'light' } };
  driver.setItem = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
  const failed = saveDocument(driver, pending, first.raw);
  assert.equal(failed.status, 'blocked');
  assert.deepEqual(JSON.parse(exportDocument(failed.document)), pending);
  assert.equal(driver.getItem(STORAGE_KEY), first.raw);
  assert.equal(loadDocument(driver).document.preferences.theme, 'dark');
});

test('unsafe next revision is blocked while the pending change stays exportable', () => {
  const base = { ...dataFixture(), revision: Number.MAX_SAFE_INTEGER };
  const raw = exportDocument(base);
  const driver = memoryStorage(raw);
  const pending = { ...base, preferences: { ...base.preferences, theme: 'light' } };
  const result = saveDocument(driver, pending, raw);
  assert.equal(result.status, 'blocked');
  assert.deepEqual(JSON.parse(exportDocument(result.document)), pending);
  assert.equal(driver.getItem(STORAGE_KEY), raw);
});

test('stale writes are rejected even if the raw document has the same revision', () => {
  const fixture = dataFixture();
  const raw = exportDocument(fixture);
  const driver = memoryStorage(raw);
  const remote = { ...fixture, preferences: { ...fixture.preferences, theme: 'light' } };
  const local = { ...fixture, preferences: { ...fixture.preferences, language: 'en' } };
  const competingRaw = JSON.stringify(remote);
  driver.setItem(STORAGE_KEY, competingRaw);
  const stale = saveDocument(driver, local, raw);
  assert.equal(stale.status, 'stale');
  assert.deepEqual(JSON.parse(exportDocument(stale.document)), local);
  assert.equal(driver.getItem(STORAGE_KEY), competingRaw);
});

test('restore preview can be canceled and confirmed restore replaces the whole document', () => {
  const target = createEmptyDocument(defaultSettings);
  const driver = memoryStorage();
  const base = saveDocument(driver, target, null);
  const imported = dataFixture();
  const prepared = prepareRestore(exportDocument(imported), base.document, base.raw);
  assert.deepEqual(prepared.counts, { people: 2, groups: 1, sessions: 1, expenses: 1, payments: 1, drafts: 2 });
  assert.deepEqual(JSON.parse(prepared.backup), base.document);
  assert.equal(driver.getItem(STORAGE_KEY), base.raw);
  const result = applyRestore(driver, prepared);
  assert.equal(result.status, 'saved');
  assert.deepEqual(loadDocument(driver).document, { ...imported, revision: 2 });
});

test('restore rechecks the opening snapshot and a changed preview cannot be written', () => {
  const fixture = dataFixture();
  const driver = memoryStorage();
  const base = saveDocument(driver, createEmptyDocument(defaultSettings), null);
  const prepared = prepareRestore(exportDocument(fixture), base.document, base.raw);
  const remote = saveDocument(driver, { ...base.document, preferences: { ...base.document.preferences, language: 'en' } }, base.raw);
  assert.equal(applyRestore(driver, prepared).status, 'stale');
  assert.equal(driver.getItem(STORAGE_KEY), remote.raw);
  const newPreview = prepareRestore(exportDocument(fixture), remote.document, remote.raw);
  assert.throws(() => { newPreview.document.preferences.language = 'en'; }, TypeError);
  assert.equal(driver.getItem(STORAGE_KEY), remote.raw);
});

test('stable IDs retry collisions with all live records and reserved pending IDs', () => {
  const candidates = ['self-1', 'group-1', 'session-1', 'expense-1', 'payment-1', 'pending', 'free'];
  assert.equal(createId(dataFixture(), ['pending'], () => candidates.shift()), 'free');
});

test('synthetic migrations execute in order on a copy and preserve IDs and allocations', () => {
  const fixture = dataFixture();
  const source = { ...fixture, schemaVersion: 42, contacts: fixture.people };
  delete source.people;
  const baseline = structuredClone(source);
  const raw = JSON.stringify(source);
  const driver = memoryStorage(raw);
  const steps = new Map([
    [42, draft => {
      draft.people = draft.contacts;
      delete draft.contacts;
      return { ...draft, schemaVersion: 43 };
    }],
    [43, draft => {
      assert.ok(draft.people);
      return { ...draft, schemaVersion: 44 };
    }]
  ]);
  const options = { targetVersion: 44, migrations: steps,
    validate: document => validateDocument({ ...document, schemaVersion: 2 }) };
  assert.deepEqual(migrateDocument(source, options), { ...fixture, schemaVersion: 44 });
  assert.deepEqual(source, baseline);
  assert.equal(loadDocument(driver).status, 'unsupported');
  assert.equal(driver.getItem(STORAGE_KEY), raw);
  steps.set(43, draft => {
    draft.sessions[0].expenses[0].allocation.nominalShares['friend-1'] = 100;
    return { ...draft, schemaVersion: 44 };
  });
  assert.throws(() => migrateDocument(source, options), { code: 'migration' });
  steps.set(43, draft => ({ ...draft, schemaVersion: 43 }));
  assert.throws(() => migrateDocument(source, options), { code: 'migration' });
  assert.deepEqual(source, baseline);
  assert.equal(driver.getItem(STORAGE_KEY), raw);
});

test('merge adds distinct IDs, skips repeats and keeps local profile, groups and drafts', () => {
  const current = dataFixture();
  const imported = dataFixture();
  imported.people[1].name = 'Different contact version';
  imported.groups[0].name = 'Different group version';
  imported.preferences.theme = 'light';
  imported.drafts.setup.name = 'Imported draft';
  imported.sessions.push({ ...imported.sessions[0], id: 'separate', expenses: [], payments: [] });
  const raw = exportDocument(current);
  const driver = memoryStorage(raw);
  const prepared = prepareRestore(exportDocument(imported), current, raw);
  assert.equal(storage.prepareMerge(prepared, current).counts.kept, 2);
  const merged = storage.applyMerge(driver, prepared, current);
  assert.equal(merged.status, 'saved');
  for (const field of ['preferences', 'people', 'groups', 'drafts']) assert.deepEqual(merged.document[field], current[field]);
  assert.deepEqual(merged.document.sessions.map(session => session.id), ['session-1', 'separate']);
  assert.equal(storage.applyMerge(driver, prepareRestore(exportDocument(imported), merged.document, merged.raw), merged.document).status, 'unchanged');
  assert.equal(driver.getItem(STORAGE_KEY), merged.raw);
});

test('session conflicts default to current and protect an incompatible draft', () => {
  const current = dataFixture();
  const imported = dataFixture();
  imported.sessions[0].expenses[0].description = 'Different expense';
  const raw = exportDocument(current);
  const driver = memoryStorage(raw);
  const prepared = prepareRestore(exportDocument(imported), current, raw);
  assert.equal(storage.prepareMerge(prepared, current).sessions[0].state, 'conflict');
  assert.equal(storage.applyMerge(driver, prepared, current).status, 'unchanged');
  const choice = { useImported: ['session-1'] };
  assert.throws(() => storage.applyMerge(driver, prepared, current, choice), /Unsafe/);
  delete current.drafts.bySessionId['session-1'];
  const newRaw = exportDocument(current);
  driver.setItem(STORAGE_KEY, newRaw);
  const updated = prepareRestore(exportDocument(imported), current, newRaw);
  assert.equal(storage.applyMerge(driver, updated, current, { exclude: ['session-1'] }).status, 'unchanged');
  const result = storage.applyMerge(driver, updated, current, choice);
  assert.deepEqual(result.document.sessions[0], imported.sessions[0]);
  assert.deepEqual(result.document.drafts, current.drafts);
});

test('explicit profile mapping preserves shares and repayments and rejects overlapping identities', () => {
  const imported = dataFixture();
  const current = createEmptyDocument({ selfPersonId: 'local', now: stamp });
  const driver = memoryStorage();
  const prepared = prepareRestore(exportDocument(imported), current, null);
  assert.throws(() => storage.applyMerge(driver, prepared, current), /confirmation/);
  assert.equal(driver.getItem(STORAGE_KEY), null);
  const result = storage.applyMerge(driver, prepared, current, { mapProfile: true });
  const session = result.document.sessions[0];
  assert.equal(session.expenses[0].payerId, 'local');
  assert.deepEqual(session.expenses[0].allocation.nominalShares, { local: 150, 'friend-1': 150 });
  assert.equal(session.expenses[0].allocation.roundingCreditMinor, 1);
  assert.deepEqual(session.payments[0], { ...imported.sessions[0].payments[0], toId: 'local' });
  assert.deepEqual(result.document.groups[0].memberIds, ['local', 'friend-1']);
  assert.deepEqual(result.document.drafts, current.drafts);
  current.people.push({ ...imported.people[0], name: 'An existing contact' });
  assert.throws(() => storage.applyMerge(driver, prepareRestore(exportDocument(imported), current, result.raw), current, { mapProfile: true }), /confirmation/);
});

test('merge rejects duplicate global IDs, stale writes and quota failure without altering bytes', () => {
  const current = dataFixture();
  const imported = dataFixture();
  imported.sessions[0].id = 'another-session';
  imported.drafts.bySessionId = {};
  const raw = exportDocument(current);
  const driver = memoryStorage(raw);
  let prepared = prepareRestore(exportDocument(imported), current, raw);
  assert.throws(() => storage.applyMerge(driver, prepared, current), /Duplicate record ID/);
  assert.equal(driver.getItem(STORAGE_KEY), raw);
  imported.sessions[0].expenses[0].id = 'another-expense';
  imported.sessions[0].payments[0].id = 'another-payment';
  prepared = prepareRestore(exportDocument(imported), current, raw);
  assert.equal(storage.applyMerge({ ...driver, setItem() { throw new Error('quota'); } }, prepared, current).status, 'blocked');
  assert.equal(driver.getItem(STORAGE_KEY), raw);
  driver.setItem(STORAGE_KEY, raw + ' ');
  assert.equal(storage.applyMerge(driver, prepared, current).status, 'stale');
  assert.equal(driver.getItem(STORAGE_KEY), raw + ' ');
});
