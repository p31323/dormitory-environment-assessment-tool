/**
 * 外籍移工宿舍環境評估工具：雲端上傳中繼程式（Google Apps Script）
 *
 * 網站會把 PDF、Excel 或資料備份（JSON）送到這個程式，
 * 程式再用「部署這個程式的 Google 帳號」把檔案存進下面指定的資料夾。
 * 檢查人員不需要登入 Google，也看不到資料夾裡的檔案。
 *
 * 只需要修改「設定」這一段，其他部分請不要更動。
 */

// ===================== 設定 =====================

// 存放報告的雲端資料夾 ID（資料夾網址 drive.google.com/drive/folders/ 後面那一串）
const FOLDER_ID = '11_Bdd1tKHTAR-CJ79o-0ShE5VLB3objg';

// 通關碼：必須和網站設定的通關碼一模一樣
const UPLOAD_KEY = 'dorm-x9mLZlQwPJgo1Ak8VQM5';

// 資料備份（JSON 檔）放在這個子資料夾，不存在時會自動建立
const BACKUP_FOLDER_NAME = '資料備份';

// 單一檔案大小上限（MB）
const MAX_FILE_MB = 20;

// 每 10 分鐘最多接收幾個檔案（防止被大量亂傳）
const MAX_UPLOADS_PER_10_MIN = 60;

// ============ 以下請勿修改 ============

const ALLOWED_TYPES = {
  'application/pdf': { ext: 'pdf', looksRight: (bytes) => startsWith(bytes, [0x25, 0x50, 0x44, 0x46]) }, // %PDF
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: 'xlsx',
    looksRight: (bytes) => startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]), // Excel 檔其實是 ZIP
  },
  'application/json': { ext: 'json', looksRight: (bytes) => firstVisibleByte(bytes) === 0x7b }, // {
};

/** 網站上傳檔案時會呼叫這裡 */
function doPost(e) {
  try {
    const request = readRequest(e);
    if (!request) return reply({ ok: false, error: 'BAD_REQUEST' });
    if (request.key !== UPLOAD_KEY) return reply({ ok: false, error: 'BAD_KEY' });

    const type = ALLOWED_TYPES[request.mimeType];
    if (!type) return reply({ ok: false, error: 'BAD_TYPE' });

    const bytes = Utilities.base64Decode(String(request.data || ''));
    if (!bytes.length) return reply({ ok: false, error: 'BAD_REQUEST' });
    if (bytes.length > MAX_FILE_MB * 1024 * 1024) return reply({ ok: false, error: 'TOO_LARGE' });
    if (!type.looksRight(bytes)) return reply({ ok: false, error: 'BAD_TYPE' });
    if (!underRateLimit()) return reply({ ok: false, error: 'RATE_LIMIT' });

    const folder = request.mimeType === 'application/json' ? backupFolder() : DriveApp.getFolderById(FOLDER_ID);
    const name = uniqueName(folder, cleanBaseName(request.fileName), type.ext);
    const file = folder.createFile(Utilities.newBlob(bytes, request.mimeType, name));
    return reply({ ok: true, id: file.getId(), name: file.getName() });
  } catch (error) {
    console.error(error);
    return reply({ ok: false, error: 'SERVER_ERROR', message: String((error && error.message) || error) });
  }
}

/** 用瀏覽器打開部署網址時會看到這個，用來確認程式有正常運作 */
function doGet() {
  return reply({ ok: true, service: 'dorm-report-upload', message: '中繼程式運作中' });
}

/** 設定時手動執行一次：確認資料夾正確、帳號有權限存檔，並完成授權 */
function testSetup() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  console.log('成功：找到資料夾「' + folder.getName() + '」');
  const testFile = folder.createFile('連線測試（可刪除）.txt', '這是設定測試用的檔案，可以刪除。');
  console.log('成功：可以在資料夾裡建立檔案');
  testFile.setTrashed(true);
  console.log('成功：測試檔已移到垃圾桶。設定沒問題，可以進行下一步「部署」。');
}

function readRequest(e) {
  if (!e || !e.postData || !e.postData.contents) return null;
  try {
    const request = JSON.parse(e.postData.contents);
    return request && typeof request === 'object' ? request : null;
  } catch (error) {
    return null;
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function startsWith(bytes, signature) {
  for (let i = 0; i < signature.length; i += 1) {
    if (((bytes[i] + 256) % 256) !== signature[i]) return false;
  }
  return true;
}

function firstVisibleByte(bytes) {
  for (let i = 0; i < bytes.length && i < 64; i += 1) {
    const value = (bytes[i] + 256) % 256;
    if (value !== 0x20 && value !== 0x0a && value !== 0x0d && value !== 0x09 && value !== 0xef && value !== 0xbb && value !== 0xbf) {
      return value;
    }
  }
  return -1;
}

/** 移除檔名中不允許的字元與原本的副檔名 */
function cleanBaseName(name) {
  let base = String(name || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\.[A-Za-z0-9]{1,5}$/, '')
    .trim();
  if (!base) base = 'report-' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyyMMdd-HHmmss');
  return base.length > 120 ? base.slice(0, 120) : base;
}

/** 同名檔案已存在時，自動加上 (2)、(3)… */
function uniqueName(folder, base, ext) {
  let name = base + '.' + ext;
  for (let n = 2; folder.getFilesByName(name).hasNext() && n < 100; n += 1) {
    name = base + ' (' + n + ').' + ext;
  }
  return name;
}

function backupFolder() {
  const parent = DriveApp.getFolderById(FOLDER_ID);
  const found = parent.getFoldersByName(BACKUP_FOLDER_NAME);
  return found.hasNext() ? found.next() : parent.createFolder(BACKUP_FOLDER_NAME);
}

/** 以每 10 分鐘為一格計算上傳次數 */
function underRateLimit() {
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const key = 'uploads-' + Math.floor(Date.now() / 600000);
    const count = Number(cache.get(key) || 0);
    if (count >= MAX_UPLOADS_PER_10_MIN) return false;
    cache.put(key, String(count + 1), 900);
    return true;
  } finally {
    lock.releaseLock();
  }
}
