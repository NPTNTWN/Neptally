const strings = {
  profileSection: ['Profile', 'โปรไฟล์'], preferences: ['Preferences', "ตั้งค่าทั่วไป"],
  appearance: ['Appearance', 'ธีม'], dataBackup: ['Data & Backup', "ข้อมูลและไฟล์สำรอง"],
  exportBackup: ['Export backup', "ดาวน์โหลดไฟล์สำรอง"], privacyStorage: ['Privacy & storage', "ความเป็นส่วนตัวและข้อมูล"],
  support: ['Support', 'ความช่วยเหลือ'], version: ['Version', 'เวอร์ชัน'],
  profileSaved: ['Profile saved.', 'บันทึกโปรไฟล์แล้ว'], currencySaved: ['Default currency saved.', 'บันทึกสกุลเงินเริ่มต้นแล้ว'],
  sessionCreated: ['Session created.', "สร้างกลุ่มแล้ว"],
  expenseSaved: ['Expense saved.', "บันทึกแล้ว"],
  expenseMoved: ['Expense moved.', 'ย้ายค่าใช้จ่ายแล้ว'],
  paymentRecorded: ['Payment recorded.', "บันทึกยอดจ่ายคืนแล้ว"],
  sessionCompleted: ['Session completed.', "ปิดกลุ่มแล้ว"],
  personAdded: ['Person added.', 'เพิ่มรายชื่อแล้ว'], personSaved: ['Person updated.', "แก้ไขชื่อแล้ว"],
  backupStarted: ['Backup download started.', "กำลังดาวน์โหลดไฟล์สำรอง"], backupRestored: ['Backup restored.', "กู้คืนข้อมูลแล้ว"],
  exportFailed: ['Could not export the backup.', "ดาวน์โหลดไฟล์สำรองไม่ได้"],
  settingNotSaved: ['This setting could not be saved to browser storage.', "บันทึกการตั้งค่าลงในเบราว์เซอร์ไม่ได้"],
  home: ['Home', 'หน้าหลัก'], people: ['People', 'รายชื่อ'], history: ['History', 'ประวัติ'], settings: ['Settings', 'ตั้งค่า'],
  add: ['Add', 'เพิ่ม'], moreOptions: ['More options', "เพิ่มเติม"],
  undoLastPayment: ['Undo last repayment', "ยกเลิกบันทึกการจ่ายคืนล่าสุด"],
  overview: ['Overview', 'ภาพรวม'],
  quick: ['Quick Split', 'หารบิล'], newSession: ['New Session', "สร้างกลุ่ม"],
  intro: ['Shared expenses, simplified.', "หารค่าใช้จ่ายกับเพื่อนง่าย ๆ ในที่เดียว"],
  quickHint: ['Split a single bill or purchase.', "หารค่าใช้จ่ายบิลเดียว"],
  sessionHint: ['Track multiple shared expenses.', "รวมหลายบิลไว้ด้วยกัน"],
  peopleHint: ['Save people you split expenses with.', "บันทึกรายชื่อคนที่หารค่าใช้จ่ายด้วย"],
  peopleCount: ['{count} people', '{count} คน'], onePerson: ['1 person', '1 คน'],
  expenseCount: ['{count} expenses', '{count} รายการ'], oneExpense: ['1 expense', '1 รายการ'],
  unsettled: ['Unsettled', "ยังจ่ายไม่ครบ"], moreActions: ['More actions', "ตัวเลือกเพิ่มเติม"],
  activeSessions: ['Active sessions', "รายการที่ยังไม่ปิด"], savedPeople: ['Saved people', "รายชื่อที่บันทึกไว้"], drafts: ['Drafts', "แบบร่าง"],
  emptySessions: ['No active sessions yet.', "ยังไม่มีรายการที่เปิดอยู่"], emptyPeople: ['No saved people yet.', "ยังไม่มีรายชื่อที่บันทึกไว้"],
  homeNoSessions: ['Start with Quick Split or create a session.', "เริ่มหารบิลหรือสร้างกลุ่มได้เลย"],
  homeNoActive: ['No active expense sessions.', "ไม่มีรายการที่เปิดอยู่"],
  homeNoPeople: ['Add people as you split expenses.', "เพิ่มรายชื่อได้ตอนเริ่มหารบิล"],
  emptyHistory: ['No sessions to show.', "ยังไม่มีรายการ"], emptyExpenses: ['No expenses yet.', 'ยังไม่มีค่าใช้จ่าย'],
  emptyHistoryActive: ['No active sessions.', "ไม่มีรายการที่เปิดอยู่"], emptyHistoryCompleted: ['No completed sessions.', "ยังไม่มีรายการที่ปิดแล้ว"],
  emptyExpensesOpen: ['No expenses yet. Add one to get started.', 'ยังไม่มีค่าใช้จ่าย เพิ่มรายการแรกได้เลย'],
  skip: ['Skip to content', 'ข้ามไปที่เนื้อหา'], mainNav: ['Main navigation', 'เมนูหลัก'], back: ['Back', "กลับ"],
  dark: ['Dark', 'มืด'], light: ['Light', 'สว่าง'], theme: ['Theme', 'ธีม'], language: ['Language', 'ภาษา'],
  defaultCurrency: ['Default currency', 'สกุลเงินเริ่มต้น'], currency: ['Currency', 'สกุลเงิน'],
  self: ['You', 'คุณ'], profile: ['Your name', 'ชื่อของคุณ'], apply: ['Apply', 'นำไปใช้'],
  all: ['All', 'ทั้งหมด'], active: ['Active', "ยังไม่ปิด"], completed: ['Completed', 'ปิดแล้ว'], settled: ['Settled', "จ่ายครบแล้ว"],
  date: ['Date', 'วันที่'], sessionName: ['Session name', 'ชื่อกลุ่ม'], description: ['Description', "ค่าอะไร?"], expense: ['Expense', 'ค่าใช้จ่าย'],
  optionalSessionName: ['Session name (optional)', "ชื่อกลุ่ม (ไม่ใส่ก็ได้)"],
  expenses: ['Expenses', 'ค่าใช้จ่าย'], amount: ['Amount', "ยอดเงิน"], payer: ['Paid by', 'ใครจ่ายก่อน?'], paidByLabel: ['Paid by', 'จ่ายโดย'],
  participants: ['Participants', 'คนที่ร่วมหาร'], rosterParticipants: ['Participants', 'คนในกลุ่ม'], addPerson: ['Add person', 'เพิ่มรายชื่อ'], newPerson: ['New person', 'ชื่อใหม่'],
  joining: ['Who’s joining?', "มีใครบ้าง?"], selectedCount: ['Selected: {count}', 'เลือกแล้ว {count} คน'],
  setupDetails: ['Session details', "รายละเอียดกลุ่ม"],
  expenseDetails: ['Expense details', 'รายละเอียดค่าใช้จ่าย'],
  groups: ['Saved groups', "กลุ่มรายชื่อที่บันทึกไว้"], groupName: ['Group name', 'ชื่อกลุ่มรายชื่อ'], saveGroup: ['Save group', 'บันทึกกลุ่มรายชื่อ'],
  groupSkipped: ['Archived people skipped: {count}', "ไม่รวมรายชื่อที่ซ่อนไว้ {count} คน"], archive: ['Archive', 'ซ่อน'], restore: ['Restore', 'กู้คืนข้อมูล'], restorePerson: ['Restore', 'แสดงรายชื่ออีกครั้ง'],
  archived: ['Archived', "ซ่อนไว้"], inactive: ['Inactive', "ไม่ได้อยู่ในกลุ่มที่ใช้งาน"], deactivate: ['Deactivate', 'นำออกจากกลุ่ม'], reactivate: ['Reactivate', 'เพิ่มกลับเข้ากลุ่ม'],
  continue: ['Continue', 'ถัดไป'], createSession: ['Create session', 'สร้างกลุ่ม'], save: ['Save', 'บันทึก'], saveAnother: ['Save & add another', "บันทึกและเพิ่มต่อ"],
  saveAndSettle: ['Save & view settlement', "บันทึกและดูสรุปยอด"],
  addExpense: ['Add expense', 'เพิ่มค่าใช้จ่าย'], edit: ['Edit', 'แก้ไข'], duplicate: ['Duplicate', 'ทำสำเนา'], delete: ['Delete', 'ลบ'], rename: ['Rename', 'เปลี่ยนชื่อ'],
  total: ['Total', 'ยอดรวม'], equal: ['Equally', "หารเท่ากัน"], custom: ['By amount', "ใส่ยอดเอง"], itemized: ['By item', 'แยกตามรายการ'],
  method: ['How to split?', "หารแบบไหน?"], selectAll: ['Select all', 'เลือกทั้งหมด'], selectNone: ['Select none', "ยกเลิกทั้งหมด"],
  shareParticipants: ['Who shares this bill?', "บิลนี้หารกับใครบ้าง?"],
  clearSelection: ['Clear', "ยกเลิกการเลือก"], itemsTotal: ['Items total', 'ยอดรวมรายการ'],
  repeatedExpenseHint: ['Payer and date carried over. You can change either.', "ใช้คนจ่ายก่อนและวันที่จากรายการที่แล้ว แก้ได้ทั้งสองช่อง"],
  addItem: ['Add item', 'เพิ่มรายการ'], removeItem: ['Remove item', 'ลบรายการ'], itemName: ['Item name', 'ชื่อรายการ'],
  cancel: ['Cancel', 'ยกเลิก'], confirm: ['Confirm', 'ยืนยัน'], undo: ['Undo', 'เลิกทำ'], close: ['Close', 'ปิด'],
  removeExpense: ['Delete expense?', "ลบค่าใช้จ่ายนี้ไหม?"], deletedExpense: ['Expense deleted.', 'ลบค่าใช้จ่ายแล้ว'],
  deleteEditDraft: ['This also discards the edit draft for this expense.', "แบบร่างที่แก้ไขค่าใช้จ่ายนี้ไว้จะถูกลบด้วย"],
  affectedPayments: ['Repayments: {count}', 'บันทึกการจ่ายคืน: {count}'], affectedDrafts: ['Drafts: {count}', 'แบบร่าง: {count}'],
  deleteConsequences: ['Related expenses, repayment history and drafts will be deleted. Saved contacts and other records remain.', 'ค่าใช้จ่าย ประวัติการจ่ายคืน และแบบร่างที่เกี่ยวข้องจะถูกลบ รายชื่อและรายการอื่นยังคงอยู่'],
  deleteIrreversible: ['Deletion cannot be undone.', 'ลบแล้วจะย้อนกลับไม่ได้'], deleteOutstanding: ['Outstanding payments are not considered paid.', 'ยอดที่ยังค้างไม่ได้ถือว่าจ่ายแล้ว'],
  editBill: ['Edit bill', 'แก้ไขบิล'], deleteBill: ['Delete bill', 'ลบบิล'], editGroup: ['Edit group', 'แก้ไขกลุ่ม'], deleteGroup: ['Delete group', 'ลบกลุ่ม'],
  deleteBillQuestion: ['Delete this bill?', 'ลบบิลนี้ไหม?'], deleteGroupQuestion: ['Delete this group?', 'ลบกลุ่มนี้ไหม?'],
  deleteRecordDetails: ['Expenses: {expenses} · Repayments: {payments} · Drafts: {drafts}. These will be removed.', 'ค่าใช้จ่าย: {expenses} · บันทึกการจ่ายคืน: {payments} · แบบร่าง: {drafts} รายการเหล่านี้จะถูกลบ'],
  deleteRecordConsequence: ['This record and its history cannot be recovered after deletion. Saved contacts and other records remain.', 'เมื่อลบแล้วจะกู้คืนรายการและประวัตินี้ไม่ได้ รายชื่อที่บันทึกและรายการอื่นยังคงอยู่'],
  deleteSession: ['Delete session?', "ลบกลุ่มนี้ไหม?"], deleteSessionBody: ['This removes the session, expenses, repayments, and drafts.', "ค่าใช้จ่าย บันทึกการจ่ายคืน และแบบร่างทั้งหมดในกลุ่มนี้จะถูกลบด้วย"],
  resume: ['Resume draft', "ทำรายการต่อ"], discard: ['Discard draft', "ลบแบบร่าง"], draftOpen: ['A draft is already open.', "มีแบบร่างที่ทำค้างไว้อยู่"],
  discardQuestion: ['Discard this draft?', "ลบแบบร่างนี้ไหม?"],
  reviewInactive: ['Review any inactive participants before saving this copy.', "ตรวจสอบรายชื่อคนที่ไม่ได้อยู่ในกลุ่มที่ใช้งาน ก่อนบันทึกสำเนา"],
  removeDraftRefs: ['Remove from the current draft?', "เอารายชื่อนี้ออกจากแบบร่างไหม?"],
  convertTitle: ['Convert to session', "เปลี่ยนเป็นกลุ่ม"], convert: ['Convert', 'เปลี่ยนเป็นกลุ่ม'],
  convertBody: ['Keep this expense and add more to the same session.', "เก็บบิลนี้และเพิ่มบิลอื่น ๆ ในกลุ่มเดียวกันได้"],
  moveToSession: ['Move to existing session', "ย้ายเข้ากลุ่มที่มีอยู่"],
  moveExpense: ['Move expense', "ย้ายบิล"], moveSeparate: ['Move as a separate expense', "ย้ายเป็นบิลแยก"],
  destinationSession: ['Destination session', "กลุ่มที่จะย้ายเข้า"], chooseSession: ['Choose a session', 'เลือกกลุ่ม'],
  moveBody: ['The bill will leave Quick Split and appear in the selected session.', "บิลนี้จะออกจากรายการหารบิลเดิมและไปอยู่ในกลุ่มที่เลือก"],
  noMoveDestination: ['No compatible move. Both records must be open, use the same currency and active participants, and have no unfinished drafts. The Quick Split must have no recorded payments.', "ยังไม่มีกลุ่มที่ย้ายเข้าได้ ทั้งสองรายการต้องยังไม่ปิด ใช้สกุลเงินเดียวกัน มีรายชื่อคนที่ยังอยู่ในกลุ่มตรงกัน และไม่มีแบบร่างค้างอยู่ บิลที่จะย้ายต้องยังไม่มีบันทึกการจ่ายคืน"],
  moveNeedsStorage: ['Moving requires working browser storage. Reload or export your work before trying again.', "ย้ายบิลไม่ได้เพราะต้องบันทึกข้อมูลลงในเบราว์เซอร์ หากมีข้อมูลที่ยังไม่ได้บันทึก ให้ดาวน์โหลดไฟล์สำรองก่อน แล้วโหลดหน้าใหม่เพื่อลองอีกครั้ง"],
  viewExpenseDetails: ['View expense details', "ดูรายละเอียดบิล"],
  possibleDuplicate: ['Possible duplicate expense', "บิลนี้อาจซ้ำ"], intentionalDuplicate: ['Save a copy of this expense?', "บันทึกสำเนาบิลนี้ไหม?"],
  duplicateBody: ['Continue only if this is a separate bill.', "บันทึกแยกเฉพาะเมื่อเป็นคนละบิลเท่านั้น"],
  reviewExpense: ['Review matching expense', "ดูบิลที่ตรงกัน"], saveSeparate: ['Save as a separate expense', "บันทึกแยก"],
  invalidAmount: ['Enter a valid amount greater than zero.', "ใส่ยอดเงินให้ถูกต้องและมากกว่า 0"],
  choosePayer: ['Choose who paid.', "เลือกคนที่จ่ายก่อน"], chooseBeneficiary: ['Choose at least one person to share the bill.', "เลือกคนที่ร่วมหารอย่างน้อย 1 คน"],
  invalidShares: ['Enter valid shares that add up to the bill total.', "ใส่ยอดของแต่ละคนให้ถูกต้องและรวมกันเท่ากับยอดบิล"],
  invalidItems: ['Enter at least one item. Each item needs a valid amount and someone to share it. Check the total too.', "เพิ่มอย่างน้อย 1 รายการ แต่ละรายการต้องมียอดเงินที่ถูกต้องและคนที่ร่วมหาร ตรวจสอบยอดรวมด้วย"],
  recordPartial: ['Record partial payment', "บันทึกจ่ายบางส่วน"],
  surplusTitle: ['Confirm rounding credit', "ตรวจสอบส่วนต่างจากการปัดเศษ"],
  surplusBody: ['Rounding would reimburse the payer more than the original expense. Review the credit or use exact amounts.', "การปัดเศษจะทำให้คนที่จ่ายก่อนได้เงินคืนมากกว่ายอดที่จ่ายจริง ตรวจสอบส่วนต่างหรือใส่ยอดเองให้ตรงกับยอดบิล"],
  exact: ['Use exact amounts', "ใส่ยอดเองให้ตรง"], credit: ['Rounding credit', 'ส่วนต่างจากการปัดเศษ'],
  settle: ['Settle', "สรุปยอด"], settlement: ['Settlement', "สรุปยอด"],
  transfers: ['Who pays whom?', "ใครต้องจ่ายให้ใคร?"], repayments: ['Recorded payments', "ประวัติการจ่ายคืน"],
  backToSession: ['Back to session', "กลับไปที่กลุ่ม"], balanceDetails: ['Balance details', "รายละเอียดการหาร"],
  toReceive: ['To receive', "รอรับเงินคืน"], toPay: ['To pay', "ต้องจ่ายคืน"], totalSpent: ['Total spent', "ค่าใช้จ่ายทั้งหมด"],
  noTransfers: ['No outstanding transfers.', "ไม่มียอดที่ต้องจ่ายคืน"], noRepayments: ['No repayments recorded.', "ยังไม่มีบันทึกการจ่ายคืน"],
  allSettled: ['All settled. No payments are outstanding.', "จ่ายครบทุกคนแล้ว ไม่มียอดค้าง"],
  outstandingTotal: ['Outstanding total', "ยอดค้างจ่ายรวม"],
  ledger: ['Individual balances', 'ยอดของแต่ละคน'], paid: ['Paid', "จ่ายไปก่อน"], share: ['Own share', "ส่วนของตัวเอง"], net: ['Balance', "ยอดสุทธิ"],
  sent: ['Payments made', "จ่ายคืนไปแล้ว"], received: ['Payments received', "ได้รับเงินคืนแล้ว"],
  recordPayment: ['Record repayment', "บันทึกยอดจ่ายคืน"], from: ['From', "คนจ่ายคืน"], to: ['To', "คนรับเงินคืน"], undoPayment: ['Undo repayment', "ยกเลิกบันทึกการจ่ายคืน"],
  recordSuggested: ['Mark as paid', "จ่ายคืนแล้ว"], recordSuggestedTitle: ['Mark as paid', 'บันทึกว่าจ่ายคืนแล้ว'],
  overpayment: ['Overpayment. This amount exceeds the balance for this transfer. Confirm only if the transfer happened.', "ยอดนี้มากกว่ายอดที่ต้องจ่ายคืน ยืนยันเฉพาะเมื่อจ่ายเงินจริงแล้วเท่านั้น"],
  overpaymentConfirm: ['Press Confirm again to record this overpayment.', "กดยืนยันอีกครั้งเพื่อบันทึกยอดจ่ายคืนที่เกิน"],
  copy: ['Copy summary', "คัดลอกสรุปยอด"], copied: ['Summary copied.', "คัดลอกแล้ว"], selectSummary: ['Select and copy this summary.', "เลือกข้อความสรุปยอดแล้วคัดลอกได้เลย"],
  shareSummary: ['Share summary', "แชร์ยอด"], summaryFormat: ['Format', 'รูปแบบ'], summaryPreview: ['Preview', 'ตัวอย่าง'],
  summarySimple: ['Simple', 'แบบย่อ'], summaryDetailed: ['Detailed', 'แบบละเอียด'],
  effectiveShares: ['Individual shares after rounding', "ยอดของแต่ละคนหลังคิดส่วนต่างจากการปัดเศษ"],
  roundingNote: ['Equal shares are rounded up. The payer receives the rounding credit.', "หารเท่ากันจะปัดยอดขึ้น ส่วนต่างเป็นของคนที่จ่ายก่อน"],
  complete: ['Complete session', 'ปิดกลุ่ม'], reopen: ['Reopen', 'เปิดอีกครั้ง'], completionRule: ['Complete after saving an expense, settling all balances and finishing drafts.', "ปิดกลุ่มได้เมื่อมีค่าใช้จ่ายอย่างน้อย 1 รายการ จ่ายคืนครบแล้ว และไม่มีแบบร่างค้าง"],
  completeNeedsExpense: ['Add an expense before completing.', "เพิ่มค่าใช้จ่ายก่อนปิดรายการ"], completeNeedsSettlement: ['Settle outstanding balances before completing.', "จ่ายยอดค้างให้ครบก่อนปิดรายการ"], completeNeedsDraft: ['Finish or discard the draft before completing.', "บันทึกหรือลบแบบร่างก่อนปิดรายการ"],
  individualShares: ['Individual shares', "ยอดที่หารได้ของแต่ละคน"],
  modifySession: ['Edit session', 'แก้ไขกลุ่ม'], choosePeople: ['Choose at least two participants.', "เลือกคนอย่างน้อย 2 คน"],
  keepPerson: ['Keep at least one active participant.', "ต้องเหลือคนที่ยังอยู่ในกลุ่มอย่างน้อย 1 คน"],
  invalid: ['Check the amounts and required fields. Use up to two decimal places and select participants.', "ตรวจสอบยอดเงิน ช่องที่ต้องกรอก และคนที่เลือก ยอดเงินใช้ทศนิยมได้ไม่เกิน 2 ตำแหน่ง"],
  requiredName: ['Enter a name.', "ใส่ชื่อก่อน"], noGroups: ['No saved groups yet.', 'ยังไม่มีกลุ่มรายชื่อ'],
  export: ['Export JSON', "ดาวน์โหลด JSON"], restoreBackup: ['Restore backup', 'กู้คืนข้อมูลสำรอง'], restoreTitle: ['Replace current data?', "ใช้ข้อมูลจากไฟล์นี้แทนข้อมูลปัจจุบันไหม?"],
  restoreBody: ['This backup includes {people} people, {groups} groups, {sessions} sessions, {expenses} expenses, {payments} repayments, and {drafts} drafts.', "ไฟล์นี้มีรายชื่อ {people} คน กลุ่มรายชื่อ {groups} กลุ่ม กลุ่มค่าใช้จ่าย {sessions} กลุ่ม ค่าใช้จ่าย {expenses} รายการ บันทึกการจ่ายคืน {payments} รายการ และแบบร่าง {drafts} รายการ"],
  invalidBackup: ['This backup could not be restored. Current data is unchanged.', "กู้คืนข้อมูลจากไฟล์นี้ไม่ได้ ข้อมูลเดิมยังอยู่ครบ"],
  temporary: ['Temporary mode. Changes are not saved in this browser. Export JSON before closing or reloading.', "ตอนนี้ใช้งานชั่วคราวได้ แต่ข้อมูลใหม่จะไม่ถูกบันทึกในเบราว์เซอร์ ดาวน์โหลดไฟล์ JSON ก่อนปิดหรือโหลดหน้าใหม่"],
  stale: ['Another tab changed the data. Export any unsaved work, then reload to review the latest records.', "ข้อมูลถูกแก้ไขจากแท็บอื่น ดาวน์โหลดข้อมูลที่ยังไม่ได้บันทึกก่อน แล้วโหลดหน้าใหม่เพื่อดูข้อมูลล่าสุด"],
  corrupt: ['Stored data could not be read. The original data is intact.', "อ่านข้อมูลในเบราว์เซอร์ไม่ได้ ข้อมูลเดิมยังอยู่"],
  unsupported: ['Stored data uses an unsupported version. The original data is intact.', "ยังไม่รองรับข้อมูลเวอร์ชันนี้ ข้อมูลเดิมยังอยู่"],
  exportRaw: ['Download stored data', "ดาวน์โหลดข้อมูลเดิม"], reload: ['Reload', 'โหลดหน้าใหม่'], saved: ['Saved', 'บันทึกแล้ว'],
  offline: ['Offline. You can continue using this open page.', "ไม่มีอินเทอร์เน็ต แต่ยังใช้หน้าที่เปิดอยู่ได้"],
  appError: ['Neptally could not complete this action.', "ทำรายการนี้ไม่สำเร็จ"],
  backup: ['Backup and privacy', 'สำรองข้อมูลและความเป็นส่วนตัว'], privacy: ['Data stays in this browser and is not encrypted. Clearing browser data can erase records. Backups may contain personal information.', "ข้อมูลเก็บอยู่ในเบราว์เซอร์นี้โดยไม่ได้เข้ารหัส การล้างข้อมูลเบราว์เซอร์อาจทำให้รายการหาย ไฟล์สำรองอาจมีข้อมูลส่วนตัว"],
  guide: ['How to use', "วิธีใช้งาน"],
  recentDescriptions: ['Recent descriptions', "ค่าใช้จ่ายที่เคยใส่"], recentItems: ['Recent items', "รายการที่เคยใส่"],
  recentSessions: ['Recent session names', "ชื่อกลุ่มที่เคยใช้"], recentContacts: ['Recent contacts', "รายชื่อที่เคยใช้"],
  summaryVisual: ['Visual', "แบบภาพ"], shareTheme: ['Share theme', "ธีมสำหรับแชร์"], shareLanguage: ['Share language', "ภาษาสำหรับแชร์"],
  shareTotalExpenses: ['Total expenses', "ค่าใช้จ่ายทั้งหมด"],
  screenshotHint: ['Take a screenshot of the card to share it. For a long summary, scroll and take more than one screenshot.',
    "แคปหน้าจอสรุปยอดเพื่อส่งให้เพื่อนได้เลย ถ้าสรุปยาว ให้เลื่อนแล้วแคปเพิ่ม"],
  chooseGroup: ['Choose a saved group', "เลือกกลุ่มรายชื่อที่บันทึกไว้"],
  choosePerson: ['Choose a person', 'เลือกรายชื่อ'],
  addSavedPerson: ['Add saved person', "เพิ่มจากรายชื่อที่บันทึกไว้"],
  editExpense: ['Edit expense', 'แก้ไขค่าใช้จ่าย'],
  duplicateExpense: ['Duplicate expense', 'ทำสำเนาค่าใช้จ่าย'],
  manageParticipants: ['Manage participants', "จัดการคนในกลุ่ม"],
  customHint: ['Enter the shares that add up to the total. Leave a share blank to exclude that person.', "ใส่ยอดของแต่ละคนให้รวมกันเท่ากับยอดบิล เว้นช่องไว้สำหรับคนที่ไม่ได้ร่วมหาร"],
  itemNumber: ['Item {number}', 'รายการที่ {number}'],
  acknowledge: ['Acknowledge and save', "เข้าใจแล้ว บันทึกต่อ"],
};

export function t(language, key, values = {}) {
  return (strings[key]?.[language === 'th' ? 1 : 0] ?? key)
    .replace(/\{(\w+)\}/g, (token, name) => Object.hasOwn(values, name) ? String(values[name]) : token);
}

export function formatMinor(minor, currency = '') {
  if (!Number.isSafeInteger(minor)) throw new RangeError('Invalid minor units');
  const value = BigInt(Math.abs(minor));
  const formatted = `${minor < 0 ? '-' : ''}${value / 100n}.${String(value % 100n).padStart(2, '0')}`;
  return currency ? `${formatted} ${currency}` : formatted;
}

export function currencySymbol(currency) {
  return currency === 'CNY' ? '¥' : currency === 'THB' ? '฿' : '';
}

export function formatMoney(minor, currency) {
  const symbol = currencySymbol(currency);
  const formatted = formatMinor(Math.abs(minor)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${minor < 0 ? '−' : ''}${symbol}${formatted}${symbol || !currency ? '' : ` ${currency}`}`;
}

export function localToday(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function formatDate(date, language) {
  const timestamp = Date.parse(`${date}T12:00:00Z`);
  if (!Number.isFinite(timestamp)) return date;
  return new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en', { dateStyle: 'medium', timeZone: 'UTC' }).format(timestamp);
}

// Task-based help content; all examples use whole baht amounts.
export const help = {
  en: {
    descriptions: ['Split one bill', 'Track bills together', 'Choose how to share', 'Review and record payments', 'Send a clear summary', 'Keep your data safe'],
    visuals: [['Dinner · ฿600', 'A paid ฿600', 'B → A ฿200 · C → A ฿200'], ['Trip', 'Lunch · ฿300', 'Taxi · ฿200', 'Total · ฿500'], null, ['B → A · ฿200', 'Pay separately, then record'], ['Trip · ฿600', 'B → A · ฿200', 'C → A · ฿200'], ['Settings → Download JSON', 'Safe storage → Restore']],
    title: 'Help Center', intro: 'New to Neptally?', faq: 'Frequently asked questions', details: 'More details',
    topics: [
      { title: 'Quick Split', icon: 'zap', steps: ['Enter the amount and description.', 'Select the people sharing and who paid.', 'Save and view Settlement.'], action: 'Start splitting', detail: 'Drafts stay out of totals until saved. From Settlement you can convert a bill to a session. Moving requires an open session with matching currency and active people, no drafts on either record, and no repayments on the bill.' },
      { title: 'New Session', icon: 'folder-plus', steps: ['Name the group and select people.', 'Add expenses as they occur.', 'View Settlement when needed.'], action: 'Create a group', detail: 'Resume drafts from Home. Use the expense menu to edit, duplicate or delete. Adding or removing participants affects future selections; historical shares remain intact.' },
      { title: 'Split methods', icon: 'users', steps: ['Equally: divide among selected people.', 'By amount: enter each exact share.', 'By item: select who shares each item.'], examples: ['Equally · ฿600: A = 200, B = 200, C = 200', 'By amount · ฿600: A = 100, B = 200, C = 300', 'By item · ฿600: Pizza 300 (A, B, C); Steak 200 (A); Drinks 100 (B, C).', 'A = 300, B = 150, C = 150'], detail: 'Equal shares round upward to 0.01; the payer receives the difference. If reimbursements exceed the bill, review the warning or use exact amounts.' },
      { title: 'Settlement', icon: 'receipt', steps: ['Review who owes whom.', 'Make the actual payment separately.', 'Record a full or partial repayment.', 'Undo payments recorded incorrectly.'], detail: 'Neptally does not transfer money. An overpayment requires confirmation and may reverse a balance. Reopen a completed session before changing financial records.' },
      { title: 'Share summary', icon: 'arrow-up-right', steps: ['Open Share summary.', 'Choose Simple, Detailed or Visual.', 'Choose the share theme and language.', 'Copy text or take a screenshot.'], detail: 'If copying fails, select and copy the preview manually. Share preferences apply only to the preview.' },
      { title: 'Data & Backup', icon: 'download', steps: ['Download a JSON backup from Settings.', 'Store the file safely.', 'Restore it when changing devices.'], action: 'Open Settings', detail: 'Data stays in this browser and does not sync automatically. Backups contain private data; restoration replaces existing data after confirmation. Clearing browser data can erase records. The loaded app works offline, but opening it offline is not guaranteed. If storage fails, export temporary work before closing or reloading.' },
    ],
    faqs: [
      ['How are Quick Split and New Session different?', 'Quick Split is for one bill. New Session keeps multiple bills together.'],
      ['Why is the split slightly higher?', 'Equal shares round up to 0.01. The payer receives the difference.'],
      ['What if I paid back only part?', 'Record the actual partial payment. The outstanding balance updates.'],
      ['Will my data be lost when I change devices?', 'Export a backup on the original device and restore it on the new one. Records do not sync automatically.'],
      ['Can I correct a mistake?', 'Use the expense menu to edit or delete. Undo incorrectly recorded repayments.'],
    ],
  },
  th: {
    descriptions: ['หารค่าใช้จ่ายหนึ่งบิล', 'เก็บหลายบิลไว้ด้วยกัน', 'เลือกวิธีแบ่งค่าใช้จ่าย', 'ตรวจสอบและบันทึกยอดคืน', 'ส่งสรุปยอดให้เพื่อน', 'เก็บข้อมูลให้ปลอดภัย'],
    visuals: [['มื้อเย็น · ฿600', 'A จ่าย ฿600', 'B → A ฿200 · C → A ฿200'], ['ทริป', 'อาหาร · ฿300', 'แท็กซี่ · ฿200', 'รวม · ฿500'], null, ['B → A · ฿200', 'โอนแยก แล้วบันทึกยอด'], ['ทริป · ฿600', 'B → A · ฿200', 'C → A · ฿200'], ['ตั้งค่า → ดาวน์โหลด JSON', 'เก็บให้ปลอดภัย → กู้คืน']],
    title: 'ศูนย์ช่วยเหลือ', intro: 'เพิ่งเริ่มใช้ Neptally?', faq: 'คำถามที่พบบ่อย', details: 'รายละเอียดเพิ่มเติม',
    topics: [
      { title: 'หารบิล', icon: 'zap', steps: ['ระบุยอดเงินและรายละเอียด', 'เลือกคนที่ร่วมหารและผู้จ่าย', 'บันทึกแล้วดูสรุปยอด'], action: 'เริ่มหารบิล', detail: 'แบบร่างจะไม่รวมในยอดจนกว่าจะบันทึก เปลี่ยนบิลเป็นกลุ่มได้จากหน้าสรุปยอด หากย้ายบิล กลุ่มปลายทางต้องเปิดอยู่ ใช้สกุลเงินและรายชื่อที่ยังอยู่ตรงกัน ทั้งสองรายการต้องไม่มีแบบร่าง และบิลต้องไม่มีรายการชำระ' },
      { title: 'สร้างกลุ่ม', icon: 'folder-plus', steps: ['ตั้งชื่อกลุ่มและเลือกผู้ร่วมรายการ', 'เพิ่มค่าใช้จ่ายเมื่อมีรายการใหม่', 'ดูสรุปยอดเมื่อต้องการ'], action: 'สร้างกลุ่ม', detail: 'กลับมาทำแบบร่างต่อได้จากหน้าหลัก ใช้เมนูค่าใช้จ่ายเพื่อแก้ไข ทำสำเนา หรือลบ การเพิ่มหรือนำคนออกมีผลต่อรายการใหม่ ส่วนแบ่งเดิมยังคงอยู่' },
      { title: 'วิธีหาร', icon: 'users', steps: ['แบ่งเท่ากันระหว่างคนที่เลือก', 'กำหนดยอดของแต่ละคนเอง', 'แยกตามรายการและเลือกคนที่ร่วมหาร'], examples: ['แบ่งเท่ากัน · ฿600: A = 200, B = 200, C = 200', 'กำหนดยอดเอง · ฿600: A = 100, B = 200, C = 300', 'แยกตามรายการ · ฿600: พิซซ่า 300 (A, B, C); สเต๊ก 200 (A); เครื่องดื่ม 100 (B, C)', 'A = 300, B = 150, C = 150'], detail: 'ส่วนแบ่งเท่ากันปัดขึ้นถึง 0.01 และให้ส่วนต่างแก่ผู้จ่าย หากยอดรับคืนเกินค่าบิล ให้ตรวจสอบคำเตือนหรือกำหนดยอดเอง' },
      { title: 'สรุปยอด', icon: 'receipt', steps: ['ตรวจสอบว่าใครต้องจ่ายให้ใคร', 'โอนเงินจริงแยกต่างหาก', 'บันทึกการจ่ายคืนเต็มจำนวนหรือบางส่วน', 'เลิกทำรายการชำระที่บันทึกผิด'], detail: 'Neptally ไม่ได้โอนเงินให้ การชำระเกินต้องยืนยันและอาจทำให้ยอดกลับด้าน เปิดกลุ่มที่ปิดแล้วอีกครั้งก่อนแก้ไขข้อมูลการเงิน' },
      { title: 'แชร์ยอด', icon: 'arrow-up-right', steps: ['เปิดแชร์สรุป', 'เลือกแบบย่อ แบบละเอียด หรือแบบภาพ', 'เลือกธีมและภาษาสำหรับแชร์', 'คัดลอกข้อความหรือจับภาพหน้าจอ'], detail: 'หากคัดลอกอัตโนมัติไม่ได้ ให้เลือกข้อความแล้วคัดลอกเอง ธีมและภาษานี้มีผลเฉพาะตัวอย่าง' },
      { title: 'สำรองข้อมูล', icon: 'download', steps: ['ดาวน์โหลดไฟล์สำรอง JSON จากตั้งค่า', 'เก็บไฟล์ไว้ในที่ปลอดภัย', 'กู้คืนไฟล์เมื่อเปลี่ยนเครื่อง'], action: 'ไปที่ตั้งค่า', detail: 'ข้อมูลอยู่ในเบราว์เซอร์นี้และไม่ซิงก์อัตโนมัติ ไฟล์สำรองมีข้อมูลส่วนตัว การกู้คืนจะแทนที่ข้อมูลปัจจุบันหลังยืนยัน การล้างข้อมูลเบราว์เซอร์อาจลบข้อมูล เมื่อเปิดเว็บแล้วใช้งานออฟไลน์ได้ แต่ไม่รับประกันว่าจะเปิดใหม่ออฟไลน์ได้ หากพื้นที่จัดเก็บมีปัญหา ให้ส่งออกงานชั่วคราวก่อนปิดหรือโหลดใหม่' },
    ],
    faqs: [
      ['หารบิลกับสร้างกลุ่มต่างกันยังไง?', 'หารบิลใช้กับบิลเดียว สร้างกลุ่มใช้เก็บหลายบิลด้วยกัน'],
      ['ทำไมยอดหารถึงเกินมานิดหน่อย?', 'ส่วนแบ่งเท่ากันปัดขึ้นถึง 0.01 และผู้จ่ายได้รับส่วนต่าง'],
      ['จ่ายคืนไปบางส่วนแล้ว ทำยังไง?', 'บันทึกยอดที่จ่ายคืนจริง ยอดค้างจะปรับตาม'],
      ['เปลี่ยนเครื่องแล้วข้อมูลจะหายไหม?', 'ส่งออกไฟล์สำรองจากเครื่องเดิม แล้วกู้คืนในเครื่องใหม่ ข้อมูลไม่ซิงก์อัตโนมัติ'],
      ['ถ้าบันทึกผิด แก้ไขได้ไหม?', 'ใช้เมนูค่าใช้จ่ายเพื่อแก้ไขหรือลบ และเลิกทำรายการชำระที่บันทึกผิด'],
    ],
  },
};
