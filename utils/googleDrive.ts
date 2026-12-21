import { DRIVE_FOLDER_ID, DRIVE_SCOPE, GOOGLE_CLIENT_ID, UPLOAD_ENDPOINT, UPLOAD_KEY } from '../constants/googleConfig';

export interface UploadError {
  error: string;
  status?: number;
  message?: string;
  details?: unknown;
}

export interface UploadedFile {
  id: string;
  name: string;
  webViewLink?: string;
}

export type UploadMethod = 'relay' | 'google';

/** 是否已設定免登入的中繼網址 */
export const relayEnabled = (): boolean => Boolean(UPLOAD_ENDPOINT);

export const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/* ------------------------------------------------------------------
   方式一：免登入，送到 Google Apps Script 中繼程式
   ------------------------------------------------------------------ */
export const uploadViaRelay = async (blob: Blob, fileName: string, mimeType: string): Promise<UploadedFile> => {
  if (!UPLOAD_ENDPOINT) throw { error: 'RELAY_NOT_CONFIGURED' } satisfies UploadError;
  const data = await blobToBase64(blob);

  let response: Response;
  try {
    response = await fetch(UPLOAD_ENDPOINT, {
      method: 'POST',
      // 用 text/plain 送出：瀏覽器不會先發「預檢請求」，Apps Script 不支援預檢
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key: UPLOAD_KEY, fileName, mimeType, data }),
    });
  } catch {
    throw { error: 'RELAY_NETWORK' } satisfies UploadError;
  }
  if (!response.ok) throw { error: 'RELAY_HTTP', status: response.status } satisfies UploadError;

  let result: any;
  try {
    result = await response.json();
  } catch {
    throw { error: 'RELAY_BAD_RESPONSE' } satisfies UploadError;
  }
  if (!result?.ok) throw { error: result?.error || 'RELAY_FAILED', message: result?.message } satisfies UploadError;
  return { id: String(result.id ?? ''), name: String(result.name ?? fileName) };
};

/* ------------------------------------------------------------------
   方式二（備用）：用 Google 帳號登入後上傳
   ------------------------------------------------------------------ */

/**
 * 跳出 Google 登入視窗並取得存取權杖。
 * 必須在按鈕點擊的當下呼叫（在任何 await 之前），否則瀏覽器會擋掉彈出視窗。
 */
export const requestDriveToken = (): Promise<string> =>
  new Promise((resolve, reject) => {
    const oauth2 = (window as any).google?.accounts?.oauth2;
    if (!oauth2) {
      reject({ error: 'SDK_NOT_LOADED' } satisfies UploadError);
      return;
    }
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (response: any) => {
        if (response?.error) reject({ error: response.error, details: response } satisfies UploadError);
        else resolve(response.access_token as string);
      },
      // 使用者關掉登入視窗、或視窗被擋時會走這裡；沒有這段的話按鈕會一直停在「上傳中」
      error_callback: (error: any) => reject({ error: error?.type || 'popup_error', details: error } satisfies UploadError),
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });

/** 使用者自己關掉登入視窗：不用顯示錯誤 */
export const isDismissed = (error: unknown): boolean => (error as UploadError)?.error === 'popup_closed';

export const uploadFileToDrive = async (token: string, blob: Blob, name: string, mimeType: string): Promise<UploadedFile> => {
  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;
  const metadata = { name, parents: [DRIVE_FOLDER_ID], mimeType };

  const body =
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\n` +
    'Content-Transfer-Encoding: base64\r\n\r\n' +
    (await blobToBase64(blob)) +
    closeDelimiter;

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`,
    },
    body,
  });

  if (!response.ok) {
    let details: unknown = null;
    try {
      details = await response.json();
    } catch {
      /* 回應不是 JSON */
    }
    throw { error: 'API_RESPONSE_ERROR', status: response.status, details } satisfies UploadError;
  }
  return response.json();
};

/** 給管理者看的錯誤說明（中文），顯示在「雲端設定說明」面板 */
export const describeUploadError = (error: unknown, origin: string): string => {
  const { error: code, status, message } = (error ?? {}) as UploadError;
  switch (code) {
    // 中繼程式
    case 'RELAY_NETWORK':
      return '連不到中繼網址。請先確認網路連線，再用無痕視窗打開中繼網址（Apps Script「管理部署作業」裡的網頁應用程式網址）：出現 Google 登入畫面，代表部署的「誰可以存取」不是「所有人」；打不開，代表網址有誤或部署已封存。';
    case 'RELAY_HTTP':
      return `中繼網址回應錯誤（${status ?? '?'}）。請確認用的是「部署」後拿到、結尾為 /exec 的網址。`;
    case 'RELAY_BAD_RESPONSE':
      return '中繼網址沒有回傳預期的結果。最常見的原因：部署時「誰可以存取」沒有選「所有人」，或複製到結尾為 /dev 的測試網址。';
    case 'BAD_KEY':
      return '通關碼不符：Apps Script 裡的 UPLOAD_KEY 必須和網站的通關碼一模一樣。改過程式後，記得在「管理部署作業」更新成新版本。';
    case 'BAD_TYPE':
      return '中繼程式拒收這個檔案（只收 PDF、Excel 和 JSON 備份檔）。';
    case 'TOO_LARGE':
      return '檔案超過中繼程式的大小上限（Apps Script 的 MAX_FILE_MB）。';
    case 'RATE_LIMIT':
      return '10 分鐘內上傳太多次，請稍後再試。上限可以在 Apps Script 的 MAX_UPLOADS_PER_10_MIN 調整。';
    case 'BAD_REQUEST':
      return '中繼程式收到的資料不完整，請重新整理網頁後再試一次。';
    case 'SERVER_ERROR':
      return `中繼程式執行時發生錯誤：${message ?? '未知'}。最常見的原因是 FOLDER_ID 填錯，或部署的帳號沒有這個資料夾的編輯權限。`;
    // Google 帳號登入上傳
    case 'access_denied':
      return '權限被拒（403）：應用程式目前處於「測試模式」，只有測試名單內的 Email 可以登入。請到 Google Cloud Console 的「OAuth 同意畫面」按「發布應用程式」。';
    case 'invalid_request':
      return `授權要求無效（400）：請確認 Google Cloud Console 的「已授權的 JavaScript 來源」包含：${origin}`;
    case 'SDK_NOT_LOADED':
      return 'Google 登入元件尚未載入，請確認網路連線後重新整理頁面。';
    case 'popup_failed_to_open':
      return '瀏覽器擋住了 Google 登入視窗。請允許這個網站開啟彈出式視窗後再試一次。';
    case 'BLOB_GEN_FAILED':
      return '檔案產生失敗。請先試試直接下載，確認報告能正常產生。';
    case 'API_RESPONSE_ERROR':
      return `Google 雲端硬碟回應錯誤（${status ?? '?'}）。請確認已啟用 Google Drive API，且登入的帳號對目標資料夾有編輯權限。`;
    default:
      return `上傳失敗（代碼：${code || 'unknown'}）。`;
  }
};
