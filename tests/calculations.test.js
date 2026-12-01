import assert from 'node:assert/strict';
import test from 'node:test';
import * as calculations from '../calculations.js';

const { allocateEqual, allocateCustom, allocateItems, deriveLedger, parseMinor, suggestTransfers,
  requiresAcknowledgement, allocationAcknowledgement, ROUNDING_POLICY_ID } = calculations;
const members = ['self', 'space', 'ploy', 'napas'];

function equalExpense(payerId, totalMinor, beneficiaryIds) {
  return {
    payerId, method: 'equal', totalMinor, policyId: ROUNDING_POLICY_ID,
    allocation: allocateEqual(totalMinor, beneficiaryIds)
  };
}

function ledger(expenses, memberIds = members, payments = []) {
  return deriveLedger({ memberIds, expenses, payments });
}

function nets(result) {
  return result.people.map(person => person.netMinor);
}

test('parses minor units without floating point rounding and honors the expense cap', () => {
  assert.equal(parseMinor('37.01'), 3701);
  assert.equal(parseMinor('00.4'), 40);
  assert.equal(parseMinor('0000001'), 100);
  assert.equal(parseMinor('1000000.00'), 100_000_000);
  assert.equal(parseMinor('0', { allowZero: true }), 0);
  assert.equal(parseMinor('90071992547409.91', { maxMinor: Number.MAX_SAFE_INTEGER }), Number.MAX_SAFE_INTEGER);
});

test('rejects malformed decimals, excess precision, amounts above the cap and unsafe units', () => {
  for (const invalid of ['', '.3', '3.', '00.001', '1e2', '-1', '+1', ' 1', '1 ', '1\n', '1,00',
    'NaN', 'Infinity', '๑๒', '0.00', '1000000.01', 37, null]) {
    assert.throws(() => parseMinor(invalid), { name: 'RangeError' });
  }
  assert.throws(() => parseMinor('90071992547409.92', { maxMinor: Number.MAX_SAFE_INTEGER }), RangeError);
});

test('C01 splits 37.00 by three with a separate 0.02 payer credit and unchanged total', () => {
  for (const currency of ['CNY', 'THB']) {
    const expense = equalExpense('self', 3700, ['self', 'space', 'ploy']);
    const result = deriveLedger({ currency, memberIds: members, expenses: [expense], payments: [] });
    assert.deepEqual(expense.allocation.nominalShares, { self: 1234, space: 1234, ploy: 1234 });
    assert.equal(result.totalMinor, 3700);
    assert.equal(result.roundingCreditMinor, 2);
    assert.equal(result.people[0].nominalShareMinor - result.people[0].roundingCreditMinor, 1232);
    assert.deepEqual(nets(result), [2468, -1234, -1234, 0]);
    assert.equal(requiresAcknowledgement(expense.allocation, 'self'), false);
  }
});

test('C02 binds payer-surplus acknowledgement to the payer and exact allocation', () => {
  const expense = equalExpense('self', 1000, ['space', 'ploy', 'napas']);
  const tiny = equalExpense('self', 1, members);
  assert.deepEqual(nets(ledger([expense])), [1002, -334, -334, -334]);
  assert.deepEqual(nets(ledger([tiny])), [3, -1, -1, -1]);
  assert.equal(requiresAcknowledgement(expense.allocation, 'self'), true);
  assert.equal(requiresAcknowledgement(tiny.allocation, 'self'), true);
  const acknowledgement = allocationAcknowledgement(expense);
  assert.ok(acknowledgement.allocationKey);
  assert.deepEqual(allocationAcknowledgement({ ...expense, description: 'Rename only' }), acknowledgement);
  assert.notDeepEqual(allocationAcknowledgement(tiny), acknowledgement);
  assert.notDeepEqual(allocationAcknowledgement({ ...expense, payerId: 'space' }), acknowledgement);
});

test('C03 handles exact equal splits, one beneficiary and payer-only splits', () => {
  const exact = equalExpense('self', 6000, ['self', 'space', 'ploy']);
  assert.deepEqual(nets(ledger([exact])), [4000, -2000, -2000, 0]);
  assert.deepEqual(nets(ledger([equalExpense('self', 6000, ['napas'])])), [6000, 0, 0, -6000]);
  assert.deepEqual(nets(ledger([equalExpense('self', 6000, ['self'])])), [0, 0, 0, 0]);
  assert.throws(() => allocateEqual(6000, []), RangeError);
  assert.throws(() => allocateEqual(6000, ['self', 'self']), RangeError);
  assert.throws(() => allocateEqual(0, ['self']), RangeError);
  assert.throws(() => allocateEqual(100_000_001, ['self']), RangeError);
});

test('C04 aggregates item totals, beneficiaries and payer receipts', () => {
  const allocation = allocateItems([
    { name: 'All', amountMinor: 12000, beneficiaryIds: members },
    { name: 'Beef', amountMinor: 6000, beneficiaryIds: ['self', 'space'] },
    { name: 'Drinks', amountMinor: 2400, beneficiaryIds: ['ploy', 'napas'] },
    { name: 'Rice', amountMinor: 1600, beneficiaryIds: members }
  ]);
  assert.equal(allocation.totalMinor, 22000);
  assert.equal(allocation.roundingCreditMinor, 0);
  assert.deepEqual(allocation.nominalShares, { self: 6400, space: 6400, ploy: 4600, napas: 4600 });
  assert.deepEqual(allocation.items[1], {
    name: 'Beef', amountMinor: 6000, beneficiaryIds: ['self', 'space'],
    nominalShares: { self: 3000, space: 3000 }, roundingCreditMinor: 0
  });
  const result = ledger([{ method: 'itemized', payerId: 'self', totalMinor: 22000, allocation }]);
  assert.deepEqual(nets(result), [15600, -6400, -4600, -4600]);
});

test('item rounding happens per item and the cap applies to the whole bill', () => {
  const allocation = allocateItems([
    { name: '', amountMinor: 1, beneficiaryIds: ['space', 'ploy'] },
    { name: '', amountMinor: 1, beneficiaryIds: ['space', 'ploy'] }
  ]);
  assert.deepEqual(allocation.nominalShares, { space: 2, ploy: 2 });
  assert.equal(allocation.roundingCreditMinor, 2);
  assert.deepEqual(nets(ledger([{ payerId: 'self', totalMinor: 2, allocation }])), [4, -2, -2, 0]);
  assert.throws(() => allocateItems([]), RangeError);
  assert.throws(() => allocateItems([{ name: '', amountMinor: 1, beneficiaryIds: [] }]), RangeError);
  assert.throws(() => allocateItems([
    { name: 'One', amountMinor: 100_000_000, beneficiaryIds: ['self'] },
    { name: 'Two', amountMinor: 1, beneficiaryIds: ['self'] }
  ]), RangeError);
});

test('C05 accepts exact nonnegative custom shares and rejects mismatched or unsafe inputs', () => {
  const custom = allocateCustom(20000, { self: 8000, space: 6000, ploy: 4000, napas: 2000 });
  assert.deepEqual(custom.nominalShares, { self: 8000, space: 6000, ploy: 4000, napas: 2000 });
  assert.equal(custom.roundingCreditMinor, 0);
  assert.deepEqual(nets(ledger([{ payerId: 'self', totalMinor: 20000, allocation: custom }])),
    [12000, -6000, -4000, -2000]);
  assert.deepEqual(allocateCustom(100, { self: 100, space: 0 }).nominalShares, { self: 100, space: 0 });
  for (const invalid of [{}, { self: 99 }, { self: 100, space: -1 }, { self: 100.5 },
    { self: Number.MAX_SAFE_INTEGER, space: 1 }, { self: '100' }]) {
    assert.throws(() => allocateCustom(100, invalid), RangeError);
  }
});

test('C06 preserves the sample dinner participant order and exact nets', () => {
  const result = ledger([
    equalExpense('self', 400, ['self', 'napas']),
    equalExpense('self', 3000, members),
    equalExpense('napas', 600, ['space', 'ploy', 'napas']),
    equalExpense('space', 2000, members)
  ]);
  assert.deepEqual(result.people.map(person => person.id), members);
  assert.deepEqual(result.people.map(person => person.nominalShareMinor), [1450, 1450, 1450, 1650]);
  assert.deepEqual(nets(result), [1950, 550, -1450, -1050]);
  assert.equal(result.totalMinor, 6000);
});

test('repayments apply as actuals, including partial, off-suggestion and reversed balances', () => {
  const expense = equalExpense('self', 1000, ['space']);
  const partial = { fromId: 'space', toId: 'self', amountMinor: 400 };
  assert.deepEqual(suggestTransfers(ledger([expense], members, [partial])),
    [{ fromId: 'space', toId: 'self', amountMinor: 600 }]);
  assert.deepEqual(suggestTransfers(ledger([expense], members, [
    partial, { fromId: 'space', toId: 'self', amountMinor: 700 }
  ])), [{ fromId: 'self', toId: 'space', amountMinor: 100 }]);
  const offSuggestion = ledger([
    expense, equalExpense('ploy', 500, ['napas'])
  ], members, [{ fromId: 'space', toId: 'ploy', amountMinor: 300 }]);
  assert.deepEqual(nets(offSuggestion), [1000, -700, 200, -500]);
});

test('transfer matching reorders remaining balances and breaks ties by stable ID', () => {
  const result = { people: [
    { id: 'D', netMinor: -600 }, { id: 'z', netMinor: 300 }, { id: 'c', netMinor: 900 },
    { id: 'B', netMinor: -600 }
  ] };
  assert.deepEqual(suggestTransfers(result), [
    { fromId: 'B', toId: 'c', amountMinor: 600 },
    { fromId: 'D', toId: 'c', amountMinor: 300 },
    { fromId: 'D', toId: 'z', amountMinor: 300 }
  ]);
  assert.deepEqual(suggestTransfers({ people: [
    { id: 'debtor', netMinor: -1000 }, { id: 'secondary', netMinor: -700 },
    { id: 'creditor', netMinor: 800 }, { id: 'alternate', netMinor: 900 }
  ] }), [
    { fromId: 'debtor', toId: 'alternate', amountMinor: 900 },
    { fromId: 'secondary', toId: 'creditor', amountMinor: 700 },
    { fromId: 'debtor', toId: 'creditor', amountMinor: 100 }
  ]);
});

test('ledger rejects unknown members, malformed transfers, forged shares and checked overflow', () => {
  assert.throws(() => ledger([equalExpense('self', 10, ['missing'])]), RangeError);
  assert.throws(() => ledger([], members, [{ fromId: 'self', toId: 'self', amountMinor: 1 }]), RangeError);
  assert.throws(() => ledger([], members, [{ fromId: 'self', toId: 'space', amountMinor: 0 }]), RangeError);
  assert.throws(() => ledger([{ payerId: 'self', totalMinor: 2,
    allocation: { nominalShares: { space: 1 }, roundingCreditMinor: 0 } }]), RangeError);
  assert.throws(() => ledger([], members, [
    { fromId: 'self', toId: 'space', amountMinor: Number.MAX_SAFE_INTEGER },
    { fromId: 'ploy', toId: 'napas', amountMinor: 1 }
  ]), RangeError);
  assert.throws(() => ledger([equalExpense('self', 1, ['space'])], members, [
    { fromId: 'self', toId: 'space', amountMinor: Number.MAX_SAFE_INTEGER }
  ]), RangeError);
  assert.throws(() => suggestTransfers({ people: [{ id: 'self', netMinor: -1 }] }), RangeError);
});

test('rejects a sum of outstanding credits that would overflow despite safe expenses and payments', () => {
  const expense = equalExpense('self', 100, ['space']);
  const payment = { fromId: 'ploy', toId: 'napas', amountMinor: Number.MAX_SAFE_INTEGER };
  assert.throws(() => ledger([expense], members, [payment]), RangeError);
});

test('generated safe-range inputs conserve originals and applying every suggestion zeroes the ledger', () => {
  let seed = 73421;
  function sample(max) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % max;
  }
  for (let index = 0; index < 200; index++) {
    const ids = Array.from({ length: 2 + sample(15) }, (_, person) => `id-${person}`);
    const expenses = Array.from({ length: 1 + sample(12) }, () => {
      const selected = ids.filter(() => (sample(128) & 8) === 0);
      return equalExpense(ids[sample(ids.length)], 1 + sample(100_000_000), selected.length ? selected : [ids[0]]);
    });
    const result = ledger(expenses, ids);
    assert.equal(result.totalMinor, expenses.reduce((sum, item) => sum + item.totalMinor, 0));
    assert.equal(result.people.reduce((sum, person) => sum + person.nominalShareMinor, 0)
      - result.roundingCreditMinor, result.totalMinor);
    assert.equal(nets(result).reduce((sum, net) => sum + net, 0), 0);
    const transfers = suggestTransfers(result);
    assert.ok(transfers.every(transfer => transfer.amountMinor > 0 && transfer.fromId !== transfer.toId));
    assert.ok(nets(ledger(expenses, ids, transfers)).every(net => net === 0));
  }
});
