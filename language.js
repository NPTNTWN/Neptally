const strings = {
  profileSection: ['Profile', 'โปรไฟล์'], preferences: ['Preferences', "ตั้งค่าทั่วไป"],
  appearance: ['Appearance', "รูปแบบหน้าจอ"], dataBackup: ['Data & Backup', "ข้อมูลและไฟล์สำรอง"],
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

// Keep these bilingual paragraphs synchronized with docs/USER-GUIDE.md.
export const guide = {
  en: [
    ["Quick Split","Split one bill or purchase in one form. Enter the amount, choose people and a payer, and decide who shares it. Save and see who owes whom. In Settlement, open More options and choose Convert to session to keep the bill and any repayments in a new multi-expense session. Choose Move to existing session for an open session with the same currency and people. A move requires no unfinished drafts or Quick Split repayments. Review the totals and confirm before moving."],
    ["New Session","Track multiple expenses for a trip, dinner or event. Name the session, choose people, add expenses as they occur, and settle whenever needed. Use Save & add another to start a blank expense with the previous date and eligible payer. You can change both."],
    ["How to split","Equally divides between selected people; By amount lets you enter exact individual shares; By item lets you choose who shares each dish or purchase. Use Select all or Clear on each item, and check the running total. Equal shares round upward to the nearest 0.01, with the small surplus credited to the payer. If this reimburses more than the original cost, review the warning or use exact custom amounts."],
    ["Correct mistakes","Open the three-dot menu beside an expense to edit, duplicate or delete it. Recorded payments stay in the session and balances update. Review a possible duplicate before saving or moving it, then continue only for a separate bill. Use Undo immediately after deleting an expense."],
    ["People and drafts","On People, tap Add to open the contact form. Reuse saved names or an optional saved group. You can also add someone within the expense. Uncheck a person to exclude them from one bill. Removing someone from the active roster changes future selections. Archived people remain in historical records. Resume drafts from Home. Draft amounts stay out of the totals until you save."],
    ["Settlement","Open Settle from the session to see who pays whom and the total still to pay. Open More options for individual balances, recorded payments, and manual repayment. Balance details shows what everyone paid and how shares and rounding were applied. Choose Share summary to preview Simple or Detailed text, or use Visual for a screenshot. The share theme and language apply only to the preview. If automatic copying is unavailable, select and copy the preview manually. After the actual transfer, use Mark as paid for the full amount, Record partial payment on a suggested transfer, or Record repayment to choose the people yourself. Confirm any payment that exceeds the amount owed. Neptally does not move money. Undo any payment recorded by mistake. Complete a session once everyone has paid and drafts are finished. Reopen it from History before changing financial records."],
    ["Settings and backup","Switch light/dark mode and EN/TH. Choose CNY or THB for new sessions. One currency per session; no conversion. Data stays in this browser, not in a shared cloud account. Export a JSON backup regularly. If storage is unavailable, you can keep working temporarily. Export your work as JSON before closing or reloading, since those changes have not been saved. Restore replaces the current data after confirmation; keep a backup first. Clearing browser data or changing devices can lose access to records. A backup contains personal data; share carefully. The loaded app can work without a network, but opening it offline is not guaranteed in V1."],
  ],
  th: [
    ["หารบิล (Quick Split)","แบ่งค่าใช้จ่ายสำหรับบิลหรือการซื้อหนึ่งครั้งในหน้าเดียว ระบุยอดเงิน เลือกผู้ร่วมรายการ ผู้จ่าย และคนที่ร่วมแบ่ง บันทึกเพื่อดูว่าใครต้องจ่ายให้ใคร จากหน้าสรุปยอด เปิดตัวเลือกอื่น ๆ แล้วเลือกเปลี่ยนเป็นกลุ่มเพื่อเก็บบิลและรายการชำระเดิมแล้วเพิ่มค่าใช้จ่ายได้ หรือเลือกย้ายไปยังกลุ่มที่มีอยู่ เมื่อกลุ่มเปิดอยู่และใช้สกุลเงินกับรายชื่อชุดเดียวกัน การย้ายต้องไม่มีฉบับร่างค้างหรือรายการชำระในบิล ตรวจสอบยอดก่อนยืนยัน"],
    ["สร้างกลุ่มค่าใช้จ่าย (New Session)","ใช้บันทึกค่าใช้จ่ายหลายรายการ เช่น ทริป มื้ออาหาร หรือกิจกรรม ตั้งชื่อกลุ่ม เลือกผู้ร่วมรายการ แล้วเพิ่มค่าใช้จ่ายได้เรื่อย ๆ กดบันทึกและเพิ่มรายการต่อเพื่อเริ่มรายการใหม่ โดยใช้วันที่เดิมและผู้จ่ายเดิมที่ยังอยู่ในกลุ่ม แก้ไขได้ทั้งสองช่อง"],
    ["วิธีแบ่ง","แบ่งเท่ากันระหว่างคนที่เลือก / กำหนดยอดของแต่ละคนเอง / แยกตามรายการอาหารหรือสินค้า ใช้เลือกทั้งหมดหรือล้างการเลือกในแต่ละรายการ และตรวจสอบยอดรวมรายการ การแบ่งเท่ากันจะปัดขึ้นถึงหน่วย 0.01 และให้ส่วนต่างแก่ผู้ที่จ่ายก่อน หากยอดรับคืนสูงกว่าค่าใช้จ่ายจริง ให้ตรวจสอบคำเตือนหรือกำหนดยอดเอง"],
    ["แก้ไขข้อผิดพลาด","เปิดเมนูสามจุดข้างค่าใช้จ่ายเพื่อแก้ไข ทำสำเนา หรือลบ ระบบจะคำนวณยอดค้างใหม่โดยเก็บรายการชำระเดิมไว้ หากพบค่าใช้จ่ายที่อาจซ้ำ ให้ตรวจสอบก่อนบันทึกหรือย้ายและยืนยันเฉพาะบิลคนละใบ กดเลิกทำได้ทันทีหลังลบค่าใช้จ่าย"],
    ["รายชื่อและฉบับร่าง","ในหน้ารายชื่อ กดเพิ่มเพื่อเปิดฟอร์มเพิ่มรายชื่อ เลือกชื่อหรือกลุ่มรายชื่อที่เคยบันทึก หรือเพิ่มคนใหม่ในหน้าค่าใช้จ่าย ยกเลิกการเลือกคนที่ไม่ร่วมบิลนั้น การนำคนออกจากกลุ่มมีผลต่อค่าใช้จ่ายใหม่ ไม่กระทบรายการเดิม รายชื่อที่ซ่อนยังอยู่ในประวัติการเงิน กลับหน้าหลักเพื่อทำฉบับร่างต่อได้ ฉบับร่างจะยังไม่รวมในยอดจนกว่าจะบันทึก"],
    ["สรุปยอดชำระ","เปิดสรุปยอดชำระจากหน้ากลุ่มเพื่อดูว่าใครต้องโอนให้ใครและยอดค้างรวม เปิดตัวเลือกอื่น ๆ เพื่อดูยอดของแต่ละคน รายการชำระที่บันทึก หรือบันทึกการชำระเอง เปิดรายละเอียดของยอดเพื่อดูยอดที่จ่าย ส่วนแบ่ง และส่วนต่างจากการปัดเศษ เลือกแชร์สรุปเพื่อดูตัวอย่างแบบย่อหรือแบบละเอียด หรือเลือกแบบภาพเพื่อจับภาพหน้าจอ ธีมและภาษาสำหรับแชร์มีผลกับตัวอย่างเท่านั้น หากคัดลอกอัตโนมัติไม่ได้ ให้เลือกข้อความตัวอย่างแล้วคัดลอกเอง หลังโอนเงินจริงแล้ว ให้กดบันทึกว่าชำระแล้วสำหรับยอดเต็ม หรือเลือกบันทึกการชำระบางส่วนจากรายการโอนที่แนะนำ หากต้องการเลือกผู้โอนและผู้รับเอง ให้กดบันทึกการชำระ ยืนยันอีกครั้งเมื่อยอดสูงกว่ายอดค้าง เว็บไซต์ไม่ได้โอนเงินให้ ยกเลิกรายการชำระที่บันทึกผิดได้ ปิดกลุ่มเมื่อชำระครบและไม่มีฉบับร่าง หากต้องการแก้ไขข้อมูลการเงิน ให้เปิดกลุ่มอีกครั้งจากหน้าประวัติ"],
    ["การตั้งค่าและสำรองข้อมูล","สลับธีมสว่าง/มืดและภาษา EN/TH เลือก CNY หรือ THB สำหรับรายการใหม่ แต่ละกลุ่มใช้สกุลเงินเดียว ไม่มีการแปลงสกุลเงิน ข้อมูลอยู่ในเบราว์เซอร์นี้ ไม่ได้ซิงก์ผ่านคลาวด์ ควรส่งออกไฟล์ JSON สำรองเป็นระยะ หากใช้พื้นที่จัดเก็บไม่ได้ คุณยังทำงานต่อได้ชั่วคราว ให้ส่งออกเป็น JSON ก่อนปิดหรือโหลดหน้าใหม่ เพราะการเปลี่ยนแปลงยังไม่ได้บันทึก การกู้คืนจะแทนที่ข้อมูลปัจจุบันหลังยืนยัน ควรสำรองก่อน การล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่องอาจทำให้เข้าถึงข้อมูลเดิมไม่ได้ ไฟล์สำรองมีข้อมูลส่วนตัว ควรระวังการส่งต่อ เมื่อเปิดเว็บไซต์ไว้แล้วสามารถใช้งานโดยไม่มีอินเทอร์เน็ตได้ แต่ยังไม่รับประกันว่าจะเปิดใหม่แบบออฟไลน์ได้ใน V1"],
  ],
};
