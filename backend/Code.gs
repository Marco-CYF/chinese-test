/**
 * 116 會考國文總複習 — 後台接收程式(Google Apps Script)
 * 安裝方式見 README.md「三、開通後台」。資料寫入本試算表的「answers」工作表。
 *
 * 指令碼屬性(專案設定 → 指令碼屬性):
 *   ADMIN_KEY  必填。老師查看後台用的密鑰,請設 16 字以上、不要告訴學生。
 *   JOIN_CODE  選填。班級代碼;設定後,學生端要填相同代碼才收得進來(防外人亂灌資料)。
 */
const SHEET = 'answers';
const HEAD = ['伺服器時間','作答時間','學生ID','班級','座號','姓名','版本','模式','單元','題號','答對','選項','毫秒','場次'];

function setup() { // 第一次請手動執行一次:建立工作表與標題列
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  sh.getRange('B:B').setNumberFormat('@'); // 作答時間以純文字保存
}

function doGet() { return out({ ok: true, msg: 'kuowen116 backend is running' }); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'submit') return out(submit(d));
    if (d.action === 'report') return out(report(d));
    return out({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function prop(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
// 截斷長度,並去掉開頭的 = + - @,避免被試算表當成公式
function clean(v, max) { return String(v == null ? '' : v).replace(/^[=+\-@\s]+/, '').slice(0, max); }

function submit(d) {
  const join = prop('JOIN_CODE');
  if (join && String(d.code || '') !== join) return { ok: false, error: 'bad code' };
  const recs = Array.isArray(d.records) ? d.records.slice(0, 200) : [];
  if (!recs.length) return { ok: true, saved: 0 };
  const now = new Date();
  const rows = recs.map(r => [
    now, clean(r.t, 30), clean(r.sid, 20), clean(r.c, 10), clean(r.s, 4), clean(r.n, 20), clean(r.v, 6),
    clean(r.m, 10), clean(r.u, 8), clean(r.q, 12), r.ok ? 1 : 0, Number(r.p) || 0, Math.min(Number(r.ms) || 0, 3600000), clean(r.ss, 20)
  ]);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
    if (!sh) return { ok: false, error: 'run setup() first' };
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEAD.length).setValues(rows);
  } finally { lock.releaseLock(); }
  return { ok: true, saved: rows.length };
}

function report(d) {
  const key = prop('ADMIN_KEY');
  if (!key) return { ok: false, error: 'ADMIN_KEY not set' };
  if (String(d.key || '') !== key) { Utilities.sleep(1500); return { ok: false, error: 'bad key' }; }
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sh || sh.getLastRow() < 2) return { ok: true, rows: [] };
  const since = String(d.since || '');
  const vals = sh.getRange(2, 2, sh.getLastRow() - 1, HEAD.length - 1).getDisplayValues();
  const rows = since ? vals.filter(r => r[0] >= since) : vals;
  return { ok: true, rows: rows }; // 欄位:作答時間,學生ID,班級,座號,姓名,版本,模式,單元,題號,答對,選項,毫秒,場次
}
