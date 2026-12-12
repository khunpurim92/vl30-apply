/**
 * ระบบรับใบสมัคร M.B.A. for Visionary Leaders รุ่นที่ 30
 * วางโค้ดนี้ใน Google Sheet > ส่วนขยาย > Apps Script
 *
 * แก้ค่าใน CONFIG ด้านล่าง แล้วรันฟังก์ชัน setup() หนึ่งครั้ง
 */
const CONFIG = {
  SHEET_NAME: 'ใบสมัคร',
  STAFF_EMAILS: 'staff1@example.com, staff2@example.com', // อีเมลเจ้าหน้าที่ที่จะได้รับแจ้งเตือน (คั่นด้วย ,)
  PREFIX: 'VL30-',                    // รูปแบบเลขที่ใบสมัคร เช่น VL30-0001
  FOLDER_NAME: 'ไฟล์ผู้สมัคร VL30',     // โฟลเดอร์ใน Drive ที่เก็บรูปและเอกสาร (สร้างให้อัตโนมัติ)
  ATTACH_PDF: true                    // แนบสรุปใบสมัครเป็น PDF ไปกับอีเมลแจ้งเตือน
};

// [ชื่อฟิลด์ในฟอร์ม, หัวคอลัมน์ใน Sheet]
const FIELDS = [
  ['major','กลุ่มวิชา'],
  ['title_th','คำนำหน้า'],['title_th_other','คำนำหน้า (อื่น ๆ)'],['fname_th','ชื่อ'],['lname_th','นามสกุล'],['nickname','ชื่อเล่น'],
  ['title_en','TITLE'],['fname_en','FIRST NAME'],['lname_en','LAST NAME'],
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

function headers_() {
  return ['เลขที่ใบสมัคร', 'วันเวลาที่สมัคร']
    .concat(FIELDS.map(f => f[1]))
    .concat(['โฟลเดอร์ไฟล์แนบ'])
    .concat(FILE_SLOTS.map(f => f[1]))
    .concat(EXTRA_HEADERS);
}
const FILE_COL = FIELDS.length + 3; // คอลัมน์แรกของส่วนไฟล์ (นับจาก 1)

/** รันครั้งแรกครั้งเดียว: สร้างชีต หัวตาราง โฟลเดอร์ และขอสิทธิ์ */
function setup() {
  getSheet_();
  const folder = getRootFolder_();
  MailApp.getRemainingDailyQuota();
  Logger.log('พร้อมใช้งาน โฟลเดอร์ไฟล์: ' + folder.getUrl());
}

function doGet() {
  return ContentService.createTextOutput('VL30 application endpoint is running.');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    const files = Array.isArray(d.files) ? d.files : [];
    delete d.files;
    if (d.website) return json_({ ok: false, error: 'rejected' }); // กันบอต
    if (!d.fname_th || !d.lname_th || !d.phone || !d.email) return json_({ ok: false, error: 'ข้อมูลไม่ครบ' });

    // จองเลขที่ใบสมัครและบันทึกข้อมูลก่อน (ล็อกกันเลขซ้ำ)
    lock.waitLock(30000); locked = true;
    const sh = getSheet_();
    const appNo = CONFIG.PREFIX + String(sh.getLastRow()).padStart(4, '0'); // แถวที่ 1 เป็นหัวตาราง
    const row = [appNo, new Date()]
      .concat(FIELDS.map(f => clean_(d[f[0]])))
      .concat(['', ...FILE_SLOTS.map(() => '')])
      .concat(['ใหม่', '']);
    sh.appendRow(row);
    const rowNo = sh.getLastRow();
    SpreadsheetApp.flush();
    lock.releaseLock(); locked = false;

    // บันทึกไฟล์แนบลง Drive แล้วใส่ลิงก์ในแถวเดียวกัน
    let saved = { folderUrl: '', links: {}, errors: [] };
    try {
      saved = saveFiles_(appNo, d, files);
      if (saved.folderUrl) {
        sh.getRange(rowNo, FILE_COL, 1, FILE_SLOTS.length + 1)
          .setValues([[saved.folderUrl].concat(FILE_SLOTS.map(s => saved.links[s[0]] || ''))]);
      }
    } catch (err) {
      saved.errors.push(String(err));
      console.error('save files failed: ' + err);
    }
    const filesSaved = Object.keys(saved.links).length;
    if (files.length && filesSaved < files.length) {
      const note = 'ไฟล์แนบบันทึกได้ ' + filesSaved + '/' + files.length + (saved.errors.length ? ' : ' + saved.errors.join(' | ') : '');
      sh.getRange(rowNo, FILE_COL + FILE_SLOTS.length + 2).setValue(note.slice(0, 500)); // คอลัมน์ "หมายเหตุเจ้าหน้าที่"
    }

    try { notify_(appNo, d, sh, saved); } catch (err) { console.error('notify failed: ' + err); }
    return json_({ ok: true, appNo: appNo, filesReceived: files.length, filesSaved: filesSaved });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (x) {} }
  }
}

/* ---------- ส่วนช่วย ---------- */
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sh.getLastRow() <= 1) { // ยังไม่มีผู้สมัคร: เขียน/อัปเดตหัวตาราง
    const h = headers_();
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#1f2f5c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setFrozenColumns(2);
  }
  return sh;
}

function getRootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ROOT_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const folder = DriveApp.createFolder(CONFIG.FOLDER_NAME);
  props.setProperty('ROOT_FOLDER_ID', folder.getId());
  return folder;
}

function saveFiles_(appNo, d, files) {
  const out = { folderUrl: '', links: {}, errors: [] };
  const valid = files.filter(f => f && f.data && ALLOWED_TYPES.indexOf(f.mimeType) > -1 && FILE_SLOTS.some(s => s[0] === f.key));
  if (files.length && !valid.length) out.errors.push('ไฟล์ไม่อยู่ในรูปแบบที่รองรับ');
  if (!valid.length) return out;
  const name = (appNo + ' ' + (d.fname_th || '') + ' ' + (d.lname_th || '')).trim();
  const folder = getRootFolder_().createFolder(name);
  valid.forEach(f => {
    const slot = FILE_SLOTS.find(s => s[0] === f.key);
    const bytes = Utilities.base64Decode(f.data);
    if (bytes.length > MAX_FILE_BYTES) { out.errors.push(slot[1] + ' ใหญ่เกินกำหนด'); return; }
    const ext = f.mimeType === 'application/pdf' ? 'pdf' : (f.mimeType === 'image/png' ? 'png' : 'jpg');
    const file = folder.createFile(Utilities.newBlob(bytes, f.mimeType, appNo + '_' + slot[1] + '.' + ext));
    out.links[f.key] = file.getUrl();
  });
  out.folderUrl = folder.getUrl();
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
    ? `<p style="margin:10px 0 2px"><b>ไฟล์แนบ</b> (<a href="${saved.folderUrl}">เปิดโฟลเดอร์</a>)</p><ul style="margin:0 0 12px">${fileList}</ul>`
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
