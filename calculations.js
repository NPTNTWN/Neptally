export const MAX_EXPENSE_MINOR = 100_000_000;
export const ROUNDING_POLICY_ID = 'ceil-v1';

const MAX_SAFE_MINOR = Number.MAX_SAFE_INTEGER;
const MAX_SAFE_BIGINT = BigInt(MAX_SAFE_MINOR);

function checkedInteger(value, label) {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${label} exceeds the safe integer range`);
  return value;
}

function checkedResult(value, label) {
  if (value < -MAX_SAFE_BIGINT || value > MAX_SAFE_BIGINT) {
    throw new RangeError(`${label} exceeds the safe integer range`);
  }
  return Number(value);
}

function add(left, right, label) {
  return checkedResult(BigInt(left) + BigInt(right), label);
}

function subtract(left, right, label) {
  return checkedResult(BigInt(left) - BigInt(right), label);
}

function checkedAmount(value, label, { min = 1, max = MAX_SAFE_MINOR } = {}) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`Invalid ${label}`);
  }
  return value;
}

function expenseAmount(amount) {
  return checkedAmount(amount, 'expense amount', { max: MAX_EXPENSE_MINOR });
}

function checkedId(id) {
  if (typeof id !== 'string' || id.trim() === '') throw new RangeError('Invalid participant ID');
  return id;
}

function distinctIds(ids) {
  if (!Array.isArray(ids) || ids.length === 0) throw new RangeError('Select at least one participant');
  const result = new Set();
  for (const id of ids) {
    checkedId(id);
    if (result.has(id)) throw new RangeError('Duplicate participant ID');
    result.add(id);
  }
  return result;
}

function entriesOf(object) {
  if (!object || typeof object !== 'object') throw new RangeError('Invalid shares');
  const prototype = Object.getPrototypeOf(object);
  if (prototype !== Object.prototype && prototype !== null) throw new RangeError('Invalid shares');
  const entries = Object.entries(object);
  if (entries.length === 0) throw new RangeError('Select at least one beneficiary');
  return entries;
}

function compareIds(left, right) {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function parseMinor(text, { allowZero = false, maxMinor = MAX_EXPENSE_MINOR } = {}) {
  checkedAmount(maxMinor, 'amount limit', { min: 0 });
  const match = typeof text === 'string' && /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match || match[0] !== text) throw new RangeError('Enter a decimal amount with up to two fractional digits');
  const digits = (match[1] + (match[2] ?? '').padEnd(2, '0')).replace(/^0+(?=\d)/, '');
  if (digits.length > String(maxMinor).length) throw new RangeError('Amount exceeds the limit');
  return checkedAmount(checkedResult(BigInt(digits), 'amount'), 'amount', { min: allowZero ? 0 : 1, max: maxMinor });
}

export function allocateEqual(totalMinor, beneficiaryIds) {
  expenseAmount(totalMinor);
  const ids = [...distinctIds(beneficiaryIds)];
  const count = BigInt(ids.length);
  const total = BigInt(totalMinor);
  const quotient = total / count;
  const rounded = total % count === 0n ? quotient : quotient + 1n;
  const share = checkedResult(rounded, 'equal share');
  const nominalTotal = checkedResult(count * rounded, 'nominal total');
  return {
    beneficiaryIds: ids,
    nominalShares: Object.fromEntries(ids.map(id => [id, share])),
    roundingCreditMinor: subtract(nominalTotal, totalMinor, 'rounding credit')
  };
}

export function allocateCustom(totalMinor, customShares) {
  expenseAmount(totalMinor);
  const entries = entriesOf(customShares);
  let sum = 0;
  for (const [id, amount] of entries) {
    checkedId(id);
    sum = add(sum, checkedAmount(amount, 'custom share', { min: 0 }), 'custom total');
  }
  if (sum !== totalMinor) throw new RangeError('Custom shares must equal the expense total');
  return {
    customShares: Object.fromEntries(entries),
    nominalShares: Object.fromEntries(entries),
    roundingCreditMinor: 0
  };
}

export function allocateItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new RangeError('Add at least one item');
  let totalMinor = 0;
  let nominalTotal = 0;
  let roundingCreditMinor = 0;
  const nominalShares = new Map();
  const allocations = [];
  for (const item of items) {
    if (!item || typeof item.name !== 'string') throw new RangeError('Invalid item name');
    const { name, amountMinor, beneficiaryIds } = item;
    const allocation = allocateEqual(amountMinor, beneficiaryIds);
    totalMinor = expenseAmount(add(totalMinor, amountMinor, 'itemized expense total'));
    roundingCreditMinor = add(roundingCreditMinor, allocation.roundingCreditMinor, 'itemized rounding credit');
    for (const [id, share] of Object.entries(allocation.nominalShares)) {
      nominalTotal = add(nominalTotal, share, 'itemized nominal total');
      nominalShares.set(id, add(nominalShares.get(id) ?? 0, share, 'itemized share'));
    }
    allocations.push({ name, amountMinor, ...allocation });
  }
  if (subtract(nominalTotal, roundingCreditMinor, 'itemized effective total') !== totalMinor) {
    throw new RangeError('Itemized allocation is out of balance');
  }
  return { totalMinor, items: allocations, nominalShares: Object.fromEntries(nominalShares), roundingCreditMinor };
}

export function requiresAcknowledgement(allocation, payerId) {
  const shares = allocation.nominalShares;
  const payerShare = Object.hasOwn(shares, payerId) ? shares[payerId] : 0;
  return allocation.roundingCreditMinor > payerShare;
}

export function allocationAcknowledgement({ payerId, method, totalMinor, policyId, allocation }) {
  if (!requiresAcknowledgement(allocation, payerId)) return null;

  // This comparison key survives JSON round trips and changes in object-key order.
  function sortKeys(value) {
    if (Array.isArray(value)) return value.map(sortKeys);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort(compareIds).map(key => [key, sortKeys(value[key])]));
    }
    return value;
  }

  return { allocationKey: JSON.stringify(sortKeys({ payerId, method, totalMinor, policyId, allocation })) };
}

export function deriveLedger({ memberIds, expenses, payments }) {
  const people = new Map([...distinctIds(memberIds)].map(id => [id, {
    id, paidMinor: 0, nominalShareMinor: 0, roundingCreditMinor: 0,
    paymentsSentMinor: 0, paymentsReceivedMinor: 0, netMinor: 0
  }]));
  let totalMinor = 0;
  let roundingCreditMinor = 0;
  let nominalTotal = 0;
  let paymentsTotal = 0;

  function participant(id) {
    if (!people.has(id)) throw new RangeError('Unknown session participant');
    return people.get(id);
  }

  for (const expense of expenses) {
    const payer = participant(expense.payerId);
    const total = expenseAmount(expense.totalMinor);
    const { nominalShares, roundingCreditMinor: credit } = expense.allocation;
    checkedAmount(credit, 'rounding credit', { min: 0 });
    payer.paidMinor = add(payer.paidMinor, total, 'amount paid');
    payer.roundingCreditMinor = add(payer.roundingCreditMinor, credit, 'payer rounding credit');
    totalMinor = add(totalMinor, total, 'total expenses');
    roundingCreditMinor = add(roundingCreditMinor, credit, 'total rounding credit');

    let expenseNominalTotal = 0;
    for (const [id, share] of entriesOf(nominalShares)) {
      checkedAmount(share, 'nominal share', { min: 0 });
      const person = participant(id);
      person.nominalShareMinor = add(person.nominalShareMinor, share, 'personal nominal shares');
      expenseNominalTotal = add(expenseNominalTotal, share, 'expense nominal total');
    }
    if (subtract(expenseNominalTotal, credit, 'expense effective total') !== total) {
      throw new RangeError('Expense allocation is out of balance');
    }
    nominalTotal = add(nominalTotal, expenseNominalTotal, 'session nominal total');
  }

  for (const { fromId, toId, amountMinor } of payments) {
    if (fromId === toId) throw new RangeError('Choose two different participants');
    const sender = participant(fromId);
    const recipient = participant(toId);
    checkedAmount(amountMinor, 'payment amount');
    paymentsTotal = add(paymentsTotal, amountMinor, 'total payments');
    sender.paymentsSentMinor = add(sender.paymentsSentMinor, amountMinor, 'payments sent');
    recipient.paymentsReceivedMinor = add(recipient.paymentsReceivedMinor, amountMinor, 'payments received');
  }

  let totalDebt = 0;
  let totalCredit = 0;
  for (const person of people.values()) {
    const difference = subtract(person.paidMinor, person.nominalShareMinor, 'net after shares');
    const credited = add(difference, person.roundingCreditMinor, 'net after rounding credit');
    const sent = add(credited, person.paymentsSentMinor, 'net after payments sent');
    person.netMinor = subtract(sent, person.paymentsReceivedMinor, 'net after payments received');
    if (person.netMinor < 0) {
      totalDebt = subtract(totalDebt, person.netMinor, 'total outstanding debt');
    } else {
      totalCredit = add(totalCredit, person.netMinor, 'total outstanding credit');
    }
  }
  if (totalCredit !== totalDebt || subtract(nominalTotal, roundingCreditMinor, 'session effective total') !== totalMinor) {
    throw new RangeError('Session ledger is out of balance');
  }
  return { totalMinor, roundingCreditMinor, people: [...people.values()] };
}

export function suggestTransfers({ people }) {
  const ids = new Set();
  const debtors = [];
  const creditors = [];
  let totalDebt = 0;
  let totalCredit = 0;

  for (const { id, netMinor } of people) {
    checkedId(id);
    checkedInteger(netMinor, 'net balance');
    if (ids.has(id)) throw new RangeError('Duplicate participant ID');
    ids.add(id);
    if (netMinor < 0) {
      const balance = subtract(0, netMinor, 'outstanding debt');
      totalDebt = add(totalDebt, balance, 'total debt');
      debtors.push({ id, balance });
    } else if (netMinor > 0) {
      totalCredit = add(totalCredit, netMinor, 'total credit');
      creditors.push({ id, balance: netMinor });
    }
  }
  if (totalDebt !== totalCredit) throw new RangeError('Cannot settle an unbalanced ledger');

  function largestFirst(left, right) {
    if (left.balance === right.balance) return compareIds(left.id, right.id);
    return left.balance > right.balance ? -1 : 1;
  }

  const transfers = [];
  while (debtors.length && creditors.length) {
    debtors.sort(largestFirst);
    creditors.sort(largestFirst);
    const debtor = debtors[0];
    const creditor = creditors[0];
    const amountMinor = Math.min(debtor.balance, creditor.balance);
    transfers.push({ fromId: debtor.id, toId: creditor.id, amountMinor });
    debtor.balance = subtract(debtor.balance, amountMinor, 'remaining debt');
    creditor.balance = subtract(creditor.balance, amountMinor, 'remaining credit');
    if (debtor.balance === 0) debtors.shift();
    if (creditor.balance === 0) creditors.shift();
  }
  return transfers;
}
