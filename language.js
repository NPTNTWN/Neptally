const strings = {
  profileSection: ['Profile', 'โปรไฟล์'], preferences: ['Preferences', 'การตั้งค่าทั่วไป'],
  appearance: ['Appearance', 'รูปแบบการแสดงผล'], dataBackup: ['Data & Backup', 'ข้อมูลและการสำรอง'],
  exportBackup: ['Export backup', 'ส่งออกข้อมูลสำรอง'], privacyStorage: ['Privacy & storage', 'ความเป็นส่วนตัวและการจัดเก็บ'],
  support: ['Support', 'ความช่วยเหลือ'], version: ['Version', 'เวอร์ชัน'],
  profileSaved: ['Profile saved.', 'บันทึกโปรไฟล์แล้ว'], currencySaved: ['Default currency saved.', 'บันทึกสกุลเงินเริ่มต้นแล้ว'],
  sessionCreated: ['Session created.', 'สร้างรายการค่าใช้จ่ายแล้ว'],
  expenseSaved: ['Expense saved.', 'บันทึกค่าใช้จ่ายแล้ว'],
  expenseMoved: ['Expense moved.', 'ย้ายค่าใช้จ่ายแล้ว'],
  paymentRecorded: ['Payment recorded.', 'บันทึกการชำระแล้ว'],
  sessionCompleted: ['Session completed.', 'ปิดรายการค่าใช้จ่ายแล้ว'],
  personAdded: ['Person added.', 'เพิ่มรายชื่อแล้ว'], personSaved: ['Person updated.', 'แก้ไขรายชื่อแล้ว'],
  backupStarted: ['Backup download started.', 'เริ่มดาวน์โหลดข้อมูลสำรองแล้ว'], backupRestored: ['Backup restored.', 'กู้คืนข้อมูลสำรองแล้ว'],
  exportFailed: ['Could not export the backup.', 'ส่งออกข้อมูลสำรองไม่ได้'],
  settingNotSaved: ['This setting could not be saved to browser storage.', 'บันทึกการตั้งค่านี้ในเบราว์เซอร์ไม่ได้'],
  home: ['Home', 'หน้าหลัก'], people: ['People', 'รายชื่อ'], history: ['History', 'ประวัติ'], settings: ['Settings', 'ตั้งค่า'],
  add: ['Add', 'เพิ่ม'], moreOptions: ['More options', 'ตัวเลือกอื่น ๆ'],
  undoLastPayment: ['Undo last repayment', 'ยกเลิกการชำระล่าสุด'],
  overview: ['Overview', 'ภาพรวม'],
  quick: ['Quick Split', 'หารบิล'], newSession: ['New Session', 'สร้างกลุ่มค่าใช้จ่าย'],
  intro: ['Shared expenses, simplified.', 'จัดการค่าใช้จ่ายร่วมกันได้ง่ายขึ้น'],
  quickHint: ['Split a single bill or purchase.', 'แบ่งค่าใช้จ่ายจากบิลเดียวหรือการซื้อหนึ่งครั้ง'],
  sessionHint: ['Track multiple shared expenses.', 'บันทึกค่าใช้จ่ายร่วมกันหลายรายการ'],
  peopleHint: ['Save people you split expenses with.', 'บันทึกรายชื่อคนที่คุณแบ่งค่าใช้จ่ายด้วย'],
  peopleCount: ['{count} people', '{count} คน'], onePerson: ['1 person', '1 คน'],
  expenseCount: ['{count} expenses', '{count} รายการ'], oneExpense: ['1 expense', '1 รายการ'],
  unsettled: ['Unsettled', 'ยังชำระไม่ครบ'], moreActions: ['More actions', 'ตัวเลือกเพิ่มเติม'],
  activeSessions: ['Active sessions', 'รายการค่าใช้จ่ายที่เปิดอยู่'], savedPeople: ['Saved people', 'รายชื่อที่บันทึก'], drafts: ['Drafts', 'ฉบับร่าง'],
  emptySessions: ['No active sessions yet.', 'ยังไม่มีรายการค่าใช้จ่ายที่เปิดอยู่'], emptyPeople: ['No saved people yet.', 'ยังไม่มีรายชื่อที่บันทึก'],
  homeNoSessions: ['Start with Quick Split or create a session.', 'เริ่มหารบิลหรือสร้างรายการค่าใช้จ่ายได้เลย'],
  homeNoActive: ['No active expense sessions.', 'ไม่มีรายการค่าใช้จ่ายที่เปิดอยู่'],
  homeNoPeople: ['Add people as you split expenses.', 'เพิ่มรายชื่อได้เมื่อเริ่มแบ่งค่าใช้จ่าย'],
  emptyHistory: ['No sessions to show.', 'ไม่มีกลุ่มให้แสดง'], emptyExpenses: ['No expenses yet.', 'ยังไม่มีค่าใช้จ่าย'],
  emptyHistoryActive: ['No active sessions.', 'ไม่มีรายการค่าใช้จ่ายที่เปิดอยู่'], emptyHistoryCompleted: ['No completed sessions.', 'ไม่มีรายการค่าใช้จ่ายที่ปิดแล้ว'],
  emptyExpensesOpen: ['No expenses yet. Add one to get started.', 'ยังไม่มีค่าใช้จ่าย เพิ่มรายการแรกได้เลย'],
  skip: ['Skip to content', 'ข้ามไปที่เนื้อหา'], mainNav: ['Main navigation', 'เมนูหลัก'], back: ['Back', 'ย้อนกลับ'],
  dark: ['Dark', 'มืด'], light: ['Light', 'สว่าง'], theme: ['Theme', 'ธีม'], language: ['Language', 'ภาษา'],
  defaultCurrency: ['Default currency', 'สกุลเงินเริ่มต้น'], currency: ['Currency', 'สกุลเงิน'],
  self: ['You', 'คุณ'], profile: ['Your name', 'ชื่อของคุณ'], apply: ['Apply', 'นำไปใช้'],
  all: ['All', 'ทั้งหมด'], active: ['Active', 'เปิดอยู่'], completed: ['Completed', 'ปิดแล้ว'], settled: ['Settled', 'ชำระครบ'],
  date: ['Date', 'วันที่'], sessionName: ['Session name', 'ชื่อกลุ่ม'], description: ['Description', 'รายละเอียด'], expense: ['Expense', 'ค่าใช้จ่าย'],
  optionalSessionName: ['Session name (optional)', 'ชื่อกลุ่ม (ไม่บังคับ)'],
  expenses: ['Expenses', 'ค่าใช้จ่าย'], amount: ['Amount', 'จำนวนเงิน'], payer: ['Paid by', 'จ่ายโดย'],
  participants: ['Participants', 'ผู้ร่วมรายการ'], addPerson: ['Add person', 'เพิ่มรายชื่อ'], newPerson: ['New person', 'ชื่อใหม่'],
  joining: ['Who’s joining?', 'ใครร่วมรายการบ้าง'], selectedCount: ['Selected: {count}', 'เลือกแล้ว {count} คน'],
  setupDetails: ['Session details', 'รายละเอียดค่าใช้จ่าย'],
  expenseDetails: ['Expense details', 'รายละเอียดค่าใช้จ่าย'],
  groups: ['Saved groups', 'กลุ่มรายชื่อที่บันทึก'], groupName: ['Group name', 'ชื่อกลุ่มรายชื่อ'], saveGroup: ['Save group', 'บันทึกกลุ่มรายชื่อ'],
  groupSkipped: ['Archived people skipped: {count}', 'ข้ามรายชื่อที่ซ่อน {count} คน'], archive: ['Archive', 'ซ่อน'], restore: ['Restore', 'คืนค่า'],
  archived: ['Archived', 'ซ่อนอยู่'], inactive: ['Inactive', 'ไม่ได้เข้าร่วม'], deactivate: ['Deactivate', 'นำออกจากกลุ่ม'], reactivate: ['Reactivate', 'เพิ่มกลับเข้ากลุ่ม'],
  continue: ['Continue', 'ถัดไป'], createSession: ['Create session', 'สร้างกลุ่ม'], save: ['Save', 'บันทึก'], saveAnother: ['Save & add another', 'บันทึกและเพิ่มรายการต่อ'],
  saveAndSettle: ['Save & view settlement', 'บันทึกและดูสรุปยอดชำระ'],
  addExpense: ['Add expense', 'เพิ่มค่าใช้จ่าย'], edit: ['Edit', 'แก้ไข'], duplicate: ['Duplicate', 'ทำสำเนา'], delete: ['Delete', 'ลบ'], rename: ['Rename', 'เปลี่ยนชื่อ'],
  total: ['Total', 'ยอดรวม'], equal: ['Equally', 'แบ่งเท่ากัน'], custom: ['By amount', 'กำหนดยอดเอง'], itemized: ['By item', 'แยกตามรายการ'],
  method: ['How to split?', 'แบ่งอย่างไร'], selectAll: ['Select all', 'เลือกทั้งหมด'], selectNone: ['Select none', 'ไม่เลือกใคร'],
  shareParticipants: ['Who shares this bill?', 'ใครร่วมแบ่งบิลนี้'],
  clearSelection: ['Clear', 'ล้างการเลือก'], itemsTotal: ['Items total', 'ยอดรวมรายการ'],
  repeatedExpenseHint: ['Payer and date carried over. You can change either.', 'ใช้ผู้จ่ายและวันที่จากรายการก่อนหน้า แก้ไขได้ทั้งสองช่อง'],
  addItem: ['Add item', 'เพิ่มรายการ'], removeItem: ['Remove item', 'ลบรายการ'], itemName: ['Item name', 'ชื่อรายการ'],
  cancel: ['Cancel', 'ยกเลิก'], confirm: ['Confirm', 'ยืนยัน'], undo: ['Undo', 'เลิกทำ'], close: ['Close', 'ปิด'],
  removeExpense: ['Delete expense?', 'ลบค่าใช้จ่ายหรือไม่'], deletedExpense: ['Expense deleted.', 'ลบค่าใช้จ่ายแล้ว'],
  deleteEditDraft: ['This also discards the edit draft for this expense.', 'การลบนี้จะทิ้งฉบับร่างที่แก้ไขค่าใช้จ่ายนี้ด้วย'],
  deleteSession: ['Delete session?', 'ลบกลุ่มหรือไม่'], deleteSessionBody: ['This removes the session, expenses, repayments, and drafts.', 'การดำเนินการนี้จะลบกลุ่ม ค่าใช้จ่าย การชำระ และฉบับร่าง'],
  resume: ['Resume draft', 'ทำฉบับร่างต่อ'], discard: ['Discard draft', 'ทิ้งฉบับร่าง'], draftOpen: ['A draft is already open.', 'มีฉบับร่างอยู่แล้ว'],
  discardQuestion: ['Discard this draft?', 'ทิ้งฉบับร่างนี้หรือไม่'],
  reviewInactive: ['Review any inactive participants before saving this copy.', 'ตรวจสอบผู้ที่ไม่ได้เข้าร่วมก่อนบันทึกสำเนา'],
  removeDraftRefs: ['Remove from the current draft?', 'นำออกจากฉบับร่างนี้หรือไม่'],
  convertTitle: ['Convert to session', 'เปลี่ยนเป็นกลุ่มค่าใช้จ่าย'], convert: ['Convert', 'เปลี่ยนเป็นกลุ่ม'],
  convertBody: ['Keep this expense and add more to the same session.', 'เก็บค่าใช้จ่ายเดิมและเพิ่มรายการในกลุ่มเดียวกัน'],
  moveToSession: ['Move to existing session', 'ย้ายไปยังกลุ่มที่มีอยู่'],
  moveExpense: ['Move expense', 'ย้ายค่าใช้จ่าย'], moveSeparate: ['Move as a separate expense', 'ย้ายเป็นค่าใช้จ่ายแยกต่างหาก'],
  destinationSession: ['Destination session', 'กลุ่มปลายทาง'], chooseSession: ['Choose a session', 'เลือกกลุ่ม'],
  moveBody: ['The bill will leave Quick Split and appear in the selected session.', 'บิลจะถูกย้ายจากหารบิลไปยังกลุ่มที่เลือก'],
  noMoveDestination: ['No compatible move. Both records must be open, use the same currency and active participants, and have no unfinished drafts. The Quick Split must have no recorded payments.', 'ย้ายไม่ได้ ทั้งสองรายการต้องเปิดอยู่ ใช้สกุลเงินและผู้ร่วมรายการชุดเดียวกัน และไม่มีฉบับร่างค้างอยู่ บิลที่ย้ายต้องไม่มีการชำระที่บันทึก'],
  moveNeedsStorage: ['Moving requires working browser storage. Reload or export your work before trying again.', 'การย้ายต้องใช้พื้นที่จัดเก็บของเบราว์เซอร์ ให้โหลดหน้าใหม่หรือส่งออกข้อมูลก่อนลองอีกครั้ง'],
  viewExpenseDetails: ['View expense details', 'ดูรายละเอียดค่าใช้จ่าย'],
  possibleDuplicate: ['Possible duplicate expense', 'อาจเป็นค่าใช้จ่ายซ้ำ'], intentionalDuplicate: ['Save a copy of this expense?', 'บันทึกสำเนาค่าใช้จ่ายนี้หรือไม่'],
  duplicateBody: ['Continue only if this is a separate bill.', 'ดำเนินการต่อเฉพาะเมื่อเป็นบิลคนละใบ'],
  reviewExpense: ['Review matching expense', 'ตรวจสอบค่าใช้จ่ายที่ตรงกัน'], saveSeparate: ['Save as a separate expense', 'บันทึกเป็นค่าใช้จ่ายแยกต่างหาก'],
  invalidAmount: ['Enter a valid amount greater than zero.', 'กรอกจำนวนเงินที่ถูกต้องและมากกว่าศูนย์'],
  choosePayer: ['Choose who paid.', 'เลือกผู้ที่จ่ายเงิน'], chooseBeneficiary: ['Choose at least one person to share the bill.', 'เลือกผู้ร่วมแบ่งบิลอย่างน้อยหนึ่งคน'],
  invalidShares: ['Enter valid shares that add up to the bill total.', 'กรอกส่วนแบ่งที่ถูกต้องและรวมกันเท่ากับยอดบิล'],
  invalidItems: ['Enter at least one item. Each item needs a valid amount and someone to share it. Check the total too.', 'เพิ่มอย่างน้อยหนึ่งรายการ แต่ละรายการต้องมีจำนวนเงินที่ถูกต้องและผู้ร่วมแบ่ง โปรดตรวจสอบยอดรวมด้วย'],
  recordPartial: ['Record partial payment', 'บันทึกการชำระบางส่วน'],
  surplusTitle: ['Confirm rounding credit', 'ยืนยันส่วนต่างจากการปัดเศษ'],
  surplusBody: ['Rounding would reimburse the payer more than the original expense. Review the credit or use exact amounts.', 'การปัดเศษทำให้ผู้จ่ายได้รับคืนมากกว่ายอดเดิม ตรวจสอบส่วนต่างหรือกำหนดยอดเอง'],
  exact: ['Use exact amounts', 'กำหนดยอดแบบตรงจำนวน'], credit: ['Rounding credit', 'ส่วนต่างจากการปัดเศษ'],
  settle: ['Settle', 'สรุปยอดชำระ'], settlement: ['Settlement', 'สรุปยอดชำระ'],
  transfers: ['Who pays whom?', 'ใครจ่ายให้ใคร'], repayments: ['Recorded payments', 'การชำระที่บันทึก'],
  backToSession: ['Back to session', 'กลับไปที่กลุ่มค่าใช้จ่าย'], balanceDetails: ['Balance details', 'รายละเอียดของยอด'],
  toReceive: ['To receive', 'ต้องรับ'], toPay: ['To pay', 'ต้องจ่าย'], totalSpent: ['Total spent', 'จ่ายทั้งหมด'],
  noTransfers: ['No outstanding transfers.', 'ไม่มียอดที่ต้องโอน'], noRepayments: ['No repayments recorded.', 'ยังไม่มีการชำระที่บันทึก'],
  allSettled: ['All settled. No payments are outstanding.', 'ชำระครบแล้ว ไม่มีเงินค้างชำระ'],
  outstandingTotal: ['Outstanding total', 'ยอดที่ยังต้องชำระ'],
  ledger: ['Individual balances', 'ยอดของแต่ละคน'], paid: ['Paid', 'ยอดจ่ายเดิม'], share: ['Own share', 'ส่วนที่รับผิดชอบ'], net: ['Balance', 'ยอดสุทธิ'],
  sent: ['Payments made', 'ยอดชำระที่ส่ง'], received: ['Payments received', 'ยอดชำระที่ได้รับ'],
  recordPayment: ['Record repayment', 'บันทึกการชำระ'], from: ['From', 'จาก'], to: ['To', 'ถึง'], undoPayment: ['Undo repayment', 'เลิกบันทึกการชำระ'],
  recordSuggested: ['Mark as paid', 'บันทึกว่าชำระแล้ว'],
  overpayment: ['Overpayment. This amount exceeds the balance for this transfer. Confirm only if the transfer happened.', 'ยอดโอนสูงกว่ายอดค้างของรายการนี้ ยืนยันเมื่อโอนเงินจริงแล้วเท่านั้น'],
  overpaymentConfirm: ['Press Confirm again to record this overpayment.', 'กดยืนยันอีกครั้งเพื่อบันทึกยอดชำระที่เกิน'],
  copy: ['Copy summary', 'คัดลอกสรุป'], copied: ['Summary copied.', 'คัดลอกสรุปแล้ว'], selectSummary: ['Select and copy this summary.', 'เลือกและคัดลอกข้อความสรุปนี้'],
  shareSummary: ['Share summary', 'แชร์สรุป'], summaryFormat: ['Format', 'รูปแบบ'], summaryPreview: ['Preview', 'ตัวอย่าง'],
  summarySimple: ['Simple', 'แบบย่อ'], summaryDetailed: ['Detailed', 'แบบละเอียด'],
  effectiveShares: ['Individual shares after rounding', 'ส่วนแบ่งของแต่ละคนหลังคิดส่วนต่างจากการปัดเศษ'],
  roundingNote: ['Equal shares are rounded up. The payer receives the rounding credit.', 'ส่วนแบ่งเท่ากันปัดขึ้นและส่วนต่างเป็นของผู้จ่าย'],
  complete: ['Complete session', 'ปิดกลุ่ม'], reopen: ['Reopen', 'เปิดอีกครั้ง'], completionRule: ['Complete after saving an expense, settling all balances and finishing drafts.', 'ปิดกลุ่มได้เมื่อมีค่าใช้จ่าย ชำระครบ และทำฉบับร่างเสร็จแล้ว'],
  completeNeedsExpense: ['Add an expense before completing.', 'เพิ่มค่าใช้จ่ายก่อนปิดรายการ'], completeNeedsSettlement: ['Settle outstanding balances before completing.', 'ชำระยอดค้างก่อนปิดรายการ'], completeNeedsDraft: ['Finish or discard the draft before completing.', 'บันทึกหรือทิ้งฉบับร่างก่อนปิดรายการ'],
  individualShares: ['Individual shares', 'ส่วนแบ่งของแต่ละคน'],
  modifySession: ['Edit session', 'แก้ไขกลุ่ม'], choosePeople: ['Choose at least two participants.', 'เลือกผู้ร่วมรายการอย่างน้อยสองคน'],
  keepPerson: ['Keep at least one active participant.', 'ต้องมีผู้ร่วมรายการที่ยังอยู่ในกลุ่มอย่างน้อยหนึ่งคน'],
  invalid: ['Check the amounts and required fields. Use up to two decimal places and select participants.', 'ตรวจสอบยอดและข้อมูลที่จำเป็น ใช้ทศนิยมไม่เกินสองตำแหน่งและเลือกผู้ร่วมรายการ'],
  requiredName: ['Enter a name.', 'กรอกชื่อ'], noGroups: ['No saved groups yet.', 'ยังไม่มีกลุ่มรายชื่อ'],
  export: ['Export JSON', 'ส่งออก JSON'], restoreBackup: ['Restore backup', 'กู้คืนข้อมูลสำรอง'], restoreTitle: ['Replace current data?', 'แทนที่ข้อมูลปัจจุบันหรือไม่'],
  restoreBody: ['This backup includes {people} people, {groups} groups, {sessions} sessions, {expenses} expenses, {payments} repayments, and {drafts} drafts.', 'ไฟล์นี้มีรายชื่อ {people} ชื่อ กลุ่มรายชื่อ {groups} กลุ่ม กลุ่มค่าใช้จ่าย {sessions} กลุ่ม ค่าใช้จ่าย {expenses} รายการ การชำระ {payments} รายการ และฉบับร่าง {drafts} ฉบับ'],
  invalidBackup: ['This backup could not be restored. Current data is unchanged.', 'กู้คืนไฟล์นี้ไม่ได้ ข้อมูลปัจจุบันยังอยู่เหมือนเดิม'],
  temporary: ['Temporary mode. Changes are not saved in this browser. Export JSON before closing or reloading.', 'โหมดชั่วคราว การเปลี่ยนแปลงยังไม่ได้บันทึกในเบราว์เซอร์ ส่งออก JSON ก่อนปิดหรือโหลดหน้าใหม่'],
  stale: ['Another tab changed the data. Export any unsaved work, then reload to review the latest records.', 'แท็บอื่นเปลี่ยนข้อมูล ส่งออกงานที่ยังไม่ได้บันทึก แล้วโหลดหน้าใหม่เพื่อตรวจสอบข้อมูลล่าสุด'],
  corrupt: ['Stored data could not be read. The original data is intact.', 'อ่านข้อมูลที่จัดเก็บไม่ได้ ข้อมูลเดิมยังอยู่'],
  unsupported: ['Stored data uses an unsupported version. The original data is intact.', 'ข้อมูลที่จัดเก็บใช้เวอร์ชันที่ไม่รองรับ ข้อมูลเดิมยังอยู่'],
  exportRaw: ['Download stored data', 'ดาวน์โหลดข้อมูลเดิม'], reload: ['Reload', 'โหลดหน้าใหม่'], saved: ['Saved', 'บันทึกแล้ว'],
  offline: ['Offline. You can continue using this open page.', 'ออฟไลน์ คุณยังใช้หน้าที่เปิดอยู่นี้ได้'],
  appError: ['Neptally could not complete this action.', 'Neptally ทำรายการนี้ไม่สำเร็จ'],
  backup: ['Backup and privacy', 'สำรองข้อมูลและความเป็นส่วนตัว'], privacy: ['Data stays in this browser and is not encrypted. Clearing browser data can erase records. Backups may contain personal information.', 'ข้อมูลอยู่ในเบราว์เซอร์นี้โดยไม่เข้ารหัส การล้างข้อมูลเบราว์เซอร์อาจลบประวัติ ไฟล์สำรองอาจมีข้อมูลส่วนตัว'],
  guide: ['How to use', 'คู่มือการใช้งาน'],
  recentDescriptions: ['Recent descriptions', 'รายละเอียดล่าสุด'], recentItems: ['Recent items', 'รายการล่าสุด'],
  recentSessions: ['Recent session names', 'ชื่อกลุ่มล่าสุด'], recentContacts: ['Recent contacts', 'รายชื่อล่าสุด'],
  summaryVisual: ['Visual', 'แบบภาพ'], shareTheme: ['Share theme', 'ธีมสำหรับแชร์'], shareLanguage: ['Share language', 'ภาษาสำหรับแชร์'],
  shareTotalExpenses: ['Total expenses', 'ค่าใช้จ่ายรวม'],
  screenshotHint: ['Take a screenshot of the card to share it. For a long summary, scroll and take more than one screenshot.',
    'จับภาพหน้าจอของการ์ดเพื่อแชร์ หากสรุปยาว ให้เลื่อนและจับภาพหลายครั้ง'],
  chooseGroup: ['Choose a saved group', 'เลือกกลุ่มรายชื่อที่บันทึก'],
  choosePerson: ['Choose a person', 'เลือกรายชื่อ'],
  addSavedPerson: ['Add saved person', 'เพิ่มรายชื่อที่บันทึก'],
  editExpense: ['Edit expense', 'แก้ไขค่าใช้จ่าย'],
  duplicateExpense: ['Duplicate expense', 'ทำสำเนาค่าใช้จ่าย'],
  manageParticipants: ['Manage participants', 'จัดการผู้ร่วมรายการ'],
  customHint: ['Enter the shares that add up to the total. Leave a share blank to exclude that person.', 'กำหนดส่วนแบ่งให้รวมกันเท่ากับยอดรวม เว้นว่างสำหรับผู้ที่ไม่ร่วมจ่าย'],
  itemNumber: ['Item {number}', 'รายการที่ {number}'],
  acknowledge: ['Acknowledge and save', 'รับทราบและบันทึก'],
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
