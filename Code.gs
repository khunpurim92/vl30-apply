/**
 * ระบบรับใบสมัคร M.B.A. for Visionary Leaders รุ่นที่ 30
 * วางโค้ดนี้ใน Google Sheet > ส่วนขยาย > Apps Script
 *
 * แก้ค่าใน CONFIG ด้านล่าง แล้วรันฟังก์ชัน setup() หนึ่งครั้ง
 */
const CONFIG = {
  SHEET_NAME: 'ใบสมัคร',
  STAFF_EMAILS: 'purim.s@rumail.ru.ac.th, visionary_leaders@hotmail.co.th', // อีเมลเจ้าหน้าที่ที่จะได้รับแจ้งเตือน (คั่นด้วย ,)
  PREFIX: 'VL30-',                    // รูปแบบเลขที่ใบสมัคร เช่น VL30-0001
  PROJECT_FOLDER_NAME: 'ระบบรับสมัคร VL30', // โฟลเดอร์หลัก: เก็บชีตนี้และไฟล์ผู้สมัครทั้งหมด (แชร์โฟลเดอร์นี้ให้เจ้าหน้าที่ที่เดียว)
  FOLDER_NAME: 'ไฟล์ผู้สมัคร VL30',     // โฟลเดอร์ย่อยที่เก็บไฟล์ของผู้สมัครแต่ละคน
  ATTACH_PDF: true                    // แนบสรุปใบสมัครเป็น PDF ไปกับอีเมลแจ้งเตือน
};

// [ชื่อฟิลด์ในฟอร์ม, หัวคอลัมน์ใน Sheet]
const FIELDS = [
  ['major','กลุ่มวิชา'],
  ['title_th','คำนำหน้า'],['title_th_other','คำนำหน้า (อื่น ๆ)'],['fname_th','ชื่อ'],['lname_th','นามสกุล'],['nickname','ชื่อเล่น'],
  ['title_en','TITLE'],['fname_en','FIRST NAME'],['lname_en','LAST NAME'],['id_card','เลขประจำตัวประชาชน'],
  ['dob','วันเกิด'],['birth_province','จังหวัดที่เกิด'],['age','อายุ'],
  ['addr_no','เลขที่'],['addr_village','หมู่บ้าน'],['addr_soi','ซอย'],['addr_road','ถนน'],['addr_subdistrict','แขวง/ตำบล'],
  ['addr_district','เขต/อำเภอ'],['addr_province','จังหวัด'],['addr_postcode','รหัสไปรษณีย์'],
  ['phone','โทรศัพท์'],['email','E-mail'],['line_id','LINE ID'],
  ['work_status','สถานะการทำงาน'],['work_years','อายุงาน (ปี)'],['work_position','ตำแหน่ง'],['work_salary','เงินเดือน'],
  ['work_name','ที่ทำงาน'],['work_no','ที่ทำงาน-เลขที่'],['work_road','ที่ทำงาน-ถนน'],['work_subdistrict','ที่ทำงาน-แขวง/ตำบล'],
  ['work_district','ที่ทำงาน-เขต/อำเภอ'],['work_province','ที่ทำงาน-จังหวัด'],['work_postcode','ที่ทำงาน-รหัสไปรษณีย์'],['work_phone','ที่ทำงาน-โทรศัพท์'],
  ['contact_addr','ที่อยู่ติดต่อสะดวก'],['contact_addr_other','ที่อยู่ติดต่อ (อื่น ๆ)'],
  ['edu1_inst','การศึกษา1-สถานศึกษา'],['edu1_from','การศึกษา1-จาก'],['edu1_to','การศึกษา1-ถึง'],['edu1_degree','การศึกษา1-วุฒิ/สาขา'],['edu1_gpa','การศึกษา1-เกรด'],
  ['edu2_inst','การศึกษา2-สถานศึกษา'],['edu2_from','การศึกษา2-จาก'],['edu2_to','การศึกษา2-ถึง'],['edu2_degree','การศึกษา2-วุฒิ/สาขา'],['edu2_gpa','การศึกษา2-เกรด'],
  ['edu3_inst','การศึกษา3-สถานศึกษา'],['edu3_from','การศึกษา3-จาก'],['edu3_to','การศึกษา3-ถึง'],['edu3_degree','การศึกษา3-วุฒิ/สาขา'],['edu3_gpa','การศึกษา3-เกรด'],
  ['ba_major','ป.ตรี วิชาเอก'],['ba_minor','ป.ตรี วิชาโท'],['ba_honors','เกียรตินิยม'],['ba_honors_rank','อันดับเกียรตินิยม'],['ba_gpa','ป.ตรี GPA'],
  ['ref1','บุคคลอ้างอิง 1'],['ref2','บุคคลอ้างอิง 2'],
  ['motive1','มูลเหตุจูงใจ 1'],['motive2','มูลเหตุจูงใจ 2'],['motive3','มูลเหตุจูงใจ 3'],
  ['source','ทราบข่าวจาก'],['docs','เอกสารที่นำส่ง/จะนำส่ง'],
  ['consent_pdpa','ยินยอม PDPA'],['certify','รับรองข้อมูล']
];
// [ชื่อช่องอัปโหลดในฟอร์ม, ชื่อไฟล์/หัวคอลัมน์]
const FILE_SLOTS = [
  ['photo','รูปถ่าย'],
  ['doc_degree','สำเนาปริญญาบัตร'],
  ['doc_transcript','ใบแสดงผลการศึกษา'],
  ['doc_id','สำเนาบัตรประชาชน']
];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_FILE_BYTES = 6 * 1024 * 1024;
const EXTRA_HEADERS = ['สถานะ', 'หมายเหตุเจ้าหน้าที่']; // คอลัมน์ให้เจ้าหน้าที่ใช้ติดตามงาน
const H_NO = 'เลขที่ใบสมัคร', H_TIME = 'วันเวลาที่สมัคร', H_FOLDER = 'โฟลเดอร์ไฟล์แนบ', H_APP_PDF = 'ใบสมัคร (PDF)';
const H_STATUS = 'สถานะ', H_NOTE = 'หมายเหตุเจ้าหน้าที่';

function headers_() {
  return [H_NO, H_TIME]
    .concat(FIELDS.map(f => f[1]))
    .concat([H_FOLDER, H_APP_PDF])
    .concat(FILE_SLOTS.map(f => f[1]))
    .concat(EXTRA_HEADERS);
}

/** รันครั้งแรก และทุกครั้งที่วางโค้ดชุดใหม่: สร้าง/ตรวจหัวตาราง จัดโฟลเดอร์ และขอสิทธิ์ */
function setup() {
  getSheet_();
  const project = getProjectFolder_();
  getRootFolder_();
  MailApp.getRemainingDailyQuota();
  Logger.log('พร้อมใช้งาน แชร์โฟลเดอร์นี้ให้เจ้าหน้าที่: ' + project.getUrl());
}

function doGet() {
  return ContentService.createTextOutput('VL30 application endpoint is running.');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    if (d.action === 'attachPdf') return json_(attachPdf_(d));

    const files = Array.isArray(d.files) ? d.files : [];
    delete d.files;
    if (d.website) return json_({ ok: false, error: 'rejected' }); // กันบอต
    if (!d.fname_th || !d.lname_th || !d.phone || !d.email) return json_({ ok: false, error: 'ข้อมูลไม่ครบ' });

    // จองเลขที่ใบสมัครและบันทึกข้อมูลก่อน (ล็อกกันเลขซ้ำ)
    lock.waitLock(30000); locked = true;
    const sh = getSheet_();
    const appNo = CONFIG.PREFIX + String(sh.getLastRow()).padStart(4, '0'); // แถวที่ 1 เป็นหัวตาราง
    const rec = {}; rec[H_NO] = appNo; rec[H_TIME] = new Date(); rec[H_STATUS] = 'ใหม่';
    FIELDS.forEach(f => { rec[f[1]] = clean_(d[f[0]]); });
    const rowNo = appendRecord_(sh, rec);
    SpreadsheetApp.flush();
    lock.releaseLock(); locked = false;

    // โฟลเดอร์ของผู้สมัคร (สร้างทุกคน เพื่อเก็บใบสมัคร PDF และไฟล์แนบ)
    let saved = { folderUrl: '', links: {}, errors: [] };
    let folder = null;
    try {
      folder = getRootFolder_().createFolder((appNo + ' ' + (d.fname_th || '') + ' ' + (d.lname_th || '')).trim());
      saved = saveFiles_(appNo, folder, files);
      const cells = {}; cells[H_FOLDER] = saved.folderUrl;
      FILE_SLOTS.forEach(s => { cells[s[1]] = saved.links[s[0]] || ''; });
      setCells_(sh, rowNo, cells);
    } catch (err) {
      saved.errors.push(String(err));
      console.error('save files failed: ' + err);
    }
    const filesSaved = Object.keys(saved.links).length;
    if (files.length && filesSaved < files.length) {
      const note = 'ไฟล์แนบบันทึกได้ ' + filesSaved + '/' + files.length + (saved.errors.length ? ' : ' + saved.errors.join(' | ') : '');
      const c = {}; c[H_NOTE] = note.slice(0, 500); setCells_(sh, rowNo, c);
    }

    // รหัสใช้ครั้งเดียวสำหรับส่งใบสมัคร PDF ตามมา (หมดอายุใน 6 ชั่วโมง)
    const token = Utilities.getUuid();
    if (folder) CacheService.getScriptCache().put('pdf_' + appNo, JSON.stringify({ token: token, folderId: folder.getId(), row: rowNo }), 21600);

    try { notify_(appNo, d, sh, saved); } catch (err) { console.error('notify failed: ' + err); }
    return json_({ ok: true, appNo: appNo, token: folder ? token : '', filesReceived: files.length, filesSaved: filesSaved });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (x) {} }
  }
}

/** รับใบสมัคร PDF ที่หน้าเว็บสร้าง แล้วเก็บในโฟลเดอร์ของผู้สมัคร */
function attachPdf_(d) {
  const cache = CacheService.getScriptCache();
  const raw = cache.get('pdf_' + d.appNo);
  if (!raw) return { ok: false, error: 'หมดเวลาหรือไม่พบใบสมัคร' };
  const info = JSON.parse(raw);
  if (!d.token || d.token !== info.token) return { ok: false, error: 'รหัสไม่ถูกต้อง' };
  if (!d.data) return { ok: false, error: 'ไม่มีไฟล์' };
  const bytes = Utilities.base64Decode(d.data);
  if (bytes.length > MAX_FILE_BYTES * 2) return { ok: false, error: 'ไฟล์ใหญ่เกินกำหนด' };
  const folder = DriveApp.getFolderById(info.folderId);
  const name = d.appNo + '_ใบสมัคร.pdf';
  const old = folder.getFilesByName(name);
  while (old.hasNext()) old.next().setTrashed(true); // ส่งซ้ำ: แทนที่ไฟล์เดิม
  const file = folder.createFile(Utilities.newBlob(bytes, 'application/pdf', name));
  const c = {}; c[H_APP_PDF] = file.getUrl();
  setCells_(getSheet_(), info.row, c);
  return { ok: true };
}

/* ---------- ส่วนช่วย ---------- */
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(CONFIG.SHEET_NAME);
  const want = headers_();
  let changed = false;
  if (sh.getLastRow() < 1 || sh.getLastColumn() < 1) {
    sh.getRange(1, 1, 1, want.length).setValues([want]); changed = true;
  } else {
    // มีข้อมูลอยู่แล้ว: ไม่ย้ายคอลัมน์เดิม แต่เพิ่มคอลัมน์ที่ยังไม่มีต่อท้าย
    const have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const missing = want.filter(h => have.indexOf(h) < 0);
    if (missing.length) { sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]); changed = true; }
  }
  if (changed) {
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#1f2f5c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setFrozenColumns(2);
  }
  return sh;
}

function headerIndex_(sh) {
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const idx = {}; h.forEach((name, i) => { if (name) idx[name] = i; });
  return { list: h, idx: idx };
}

// เพิ่มแถวโดยจับคู่ตามชื่อหัวคอลัมน์ (ไม่พังถ้าลำดับคอลัมน์ในชีตต่างจากโค้ด)
function appendRecord_(sh, rec) {
  const h = headerIndex_(sh);
  sh.appendRow(h.list.map(name => (name in rec) ? rec[name] : ''));
  return sh.getLastRow();
}

function setCells_(sh, rowNo, values) {
  const h = headerIndex_(sh);
  Object.keys(values).forEach(name => {
    if (name in h.idx) sh.getRange(rowNo, h.idx[name] + 1).setValue(values[name]);
  });
}

// โฟลเดอร์หลัก: ย้ายชีตนี้เข้าไปอยู่ข้างใน
function getProjectFolder_() {
  const props = PropertiesService.getScriptProperties();
  let folder = null;
  const id = props.getProperty('PROJECT_FOLDER_ID');
  if (id) { try { folder = DriveApp.getFolderById(id); } catch (e) {} }
  if (!folder) {
    folder = DriveApp.createFolder(CONFIG.PROJECT_FOLDER_NAME);
    props.setProperty('PROJECT_FOLDER_ID', folder.getId());
  }
  try {
    const file = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId());
    const parents = file.getParents();
    if (!parents.hasNext() || parents.next().getId() !== folder.getId()) file.moveTo(folder);
  } catch (e) { console.error('move sheet: ' + e); }
  return folder;
}

// โฟลเดอร์ไฟล์ผู้สมัคร: อยู่ในโฟลเดอร์หลัก (ถ้าเคยสร้างไว้ที่อื่น จะย้ายเข้ามาให้)
function getRootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const project = getProjectFolder_();
  let folder = null;
  const id = props.getProperty('ROOT_FOLDER_ID');
  if (id) { try { folder = DriveApp.getFolderById(id); } catch (e) {} }
  if (!folder) {
    folder = project.createFolder(CONFIG.FOLDER_NAME);
    props.setProperty('ROOT_FOLDER_ID', folder.getId());
  } else {
    const parents = folder.getParents();
    if (!parents.hasNext() || parents.next().getId() !== project.getId()) {
      try { folder.moveTo(project); } catch (e) { console.error('move folder: ' + e); }
    }
  }
  return folder;
}

function saveFiles_(appNo, folder, files) {
  const out = { folderUrl: folder.getUrl(), links: {}, errors: [] };
  const valid = files.filter(f => f && f.data && ALLOWED_TYPES.indexOf(f.mimeType) > -1 && FILE_SLOTS.some(s => s[0] === f.key));
  if (files.length && !valid.length) out.errors.push('ไฟล์ไม่อยู่ในรูปแบบที่รองรับ');
  valid.forEach(f => {
    const slot = FILE_SLOTS.find(s => s[0] === f.key);
    const bytes = Utilities.base64Decode(f.data);
    if (bytes.length > MAX_FILE_BYTES) { out.errors.push(slot[1] + ' ใหญ่เกินกำหนด'); return; }
    const ext = f.mimeType === 'application/pdf' ? 'pdf' : (f.mimeType === 'image/png' ? 'png' : 'jpg');
    const file = folder.createFile(Utilities.newBlob(bytes, f.mimeType, appNo + '_' + slot[1] + '.' + ext));
    out.links[f.key] = file.getUrl();
  });
  return out;
}

// ใส่ ' นำหน้า เพื่อให้เก็บเป็นข้อความ (เบอร์โทรขึ้นต้น 0 ไม่หาย และกันสูตรแปลกปลอม)
function clean_(v) {
  if (v === undefined || v === null || v === '') return '';
  return "'" + String(v).slice(0, 2000);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function notify_(appNo, d, sh, saved) {
  const name = (d.title_th === 'อื่น ๆ' ? (d.title_th_other || '') : (d.title_th || '')) + (d.fname_th || '') + ' ' + (d.lname_th || '');
  const rows = FIELDS.filter(f => d[f[0]])
    .map(f => `<tr><td style="padding:4px 8px;border:1px solid #ddd;background:#f6f7fb;white-space:nowrap">${esc_(f[1])}</td><td style="padding:4px 8px;border:1px solid #ddd">${esc_(d[f[0]])}</td></tr>`).join('');
  const sheetUrl = sh.getParent().getUrl() + '#gid=' + sh.getSheetId();

  const fileList = FILE_SLOTS.map(s => `<li>${saved.links[s[0]] ? '✅' : '—'} ${esc_(s[1])}</li>`).join('');
  const filesHtml = saved.folderUrl
    ? `<p style="margin:10px 0 2px"><b>ไฟล์แนบ</b> (<a href="${saved.folderUrl}">เปิดโฟลเดอร์ผู้สมัคร</a> · ใบสมัครฉบับ PDF จะตามเข้าโฟลเดอร์นี้ภายในไม่กี่วินาที)</p><ul style="margin:0 0 12px">${fileList}</ul>`
    : `<p style="margin:10px 0 12px"><b>ไฟล์แนบ:</b> ไม่ได้อัปโหลด</p>`;
  const errHtml = (saved.errors && saved.errors.length)
    ? `<p style="color:#c62828;margin:0 0 12px"><b>⚠ บันทึกไฟล์แนบมีปัญหา:</b> ${esc_(saved.errors.join(' | '))}</p>` : '';

  const html = `<div style="font-family:Tahoma,sans-serif;font-size:14px">
    <h2 style="color:#1f2f5c;margin:0 0 6px">มีผู้สมัครใหม่: ${esc_(appNo)}</h2>
    <p style="margin:0 0 4px"><b>${esc_(name)}</b> — ${esc_(d.major || '')}</p>
    <p style="margin:0 0 4px">โทร ${esc_(d.phone || '')} · อีเมล ${esc_(d.email || '')} · LINE ${esc_(d.line_id || '-')}</p>
    <p style="margin:0"><a href="${sheetUrl}">เปิด Google Sheet รายชื่อผู้สมัคร</a></p>
    ${filesHtml}${errHtml}
    <table style="border-collapse:collapse;font-size:13px">${rows}</table></div>`;

  const opts = { to: CONFIG.STAFF_EMAILS, subject: `[VL30] ผู้สมัครใหม่ ${appNo} ${name}`, htmlBody: html, name: 'ระบบรับสมัคร VL30' };

  if (CONFIG.ATTACH_PDF) {
    try {
      const pdfHtml = `<html><head><meta charset="utf-8"></head><body style="font-family:'Sarabun',Tahoma,sans-serif;font-size:12px">
        <h3 style="text-align:center;margin:0">ใบสมัครคัดเลือกเข้าศึกษา M.B.A. for Visionary Leaders รุ่นที่ 30</h3>
        <p style="text-align:center;margin:2px 0 10px">มหาวิทยาลัยรามคำแหง ภาค 2 ปีการศึกษา 2569 · เลขที่ใบสมัคร ${esc_(appNo)}</p>
        <table style="border-collapse:collapse;width:100%">${rows}</table>
        <p style="margin-top:12px;font-size:11px">ส่งผ่านระบบออนไลน์เมื่อ ${Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm')} น.</p></body></html>`;
      opts.attachments = [Utilities.newBlob(pdfHtml, 'text/html', appNo + '.html').getAs('application/pdf').setName(appNo + '.pdf')];
    } catch (err) {
      console.error('pdf failed: ' + err);
    }
  }
  MailApp.sendEmail(opts);
}
