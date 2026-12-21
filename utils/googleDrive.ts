import { DRIVE_FOLDER_ID, DRIVE_SCOPE, GOOGLE_CLIENT_ID } from '../constants/googleConfig';

export interface DriveError {
  error: string;
  status?: number;
  details?: unknown;
}

export interface DriveFile {
  id: string;
  name: string;
  webViewLink?: string;
}

/**
 * 跳出 Google 登入視窗並取得存取權杖。
 * 必須在按鈕點擊的當下呼叫（在任何 await 之前），否則瀏覽器會擋掉彈出視窗。
 */
export const requestDriveToken = (): Promise<string> =>
  new Promise((resolve, reject) => {
    const oauth2 = (window as any).google?.accounts?.oauth2;
    if (!oauth2) {
      reject({ error: 'SDK_NOT_LOADED' } satisfies DriveError);
      return;
    }
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (response: any) => {
        if (response?.error) reject({ error: response.error, details: response } satisfies DriveError);
        else resolve(response.access_token as string);
      },
      // 使用者關掉登入視窗、或視窗被擋時會走這裡；沒有這段的話按鈕會一直停在「上傳中」
      error_callback: (error: any) => reject({ error: error?.type || 'popup_error', details: error } satisfies DriveError),
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });

/** 使用者自己關掉登入視窗：不用顯示錯誤 */
export const isDismissed = (error: unknown): boolean => (error as DriveError)?.error === 'popup_closed';

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const uploadFileToDrive = async (token: string, blob: Blob, name: string, mimeType: string): Promise<DriveFile> => {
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
    throw { error: 'API_RESPONSE_ERROR', status: response.status, details } satisfies DriveError;
  }
  return response.json();
};

/** 給管理者看的錯誤說明（中文），顯示在「雲端設定說明」面板 */
export const describeDriveError = (error: unknown, origin: string): string => {
  const { error: code, status } = (error ?? {}) as DriveError;
  switch (code) {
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
      return `Google Drive 回應錯誤（${status ?? '?'}）。請確認已啟用 Google Drive API，且登入的帳號對目標資料夾有寫入權限。`;
    default:
      return `上傳失敗（代碼：${code || 'unknown'}）。`;
  }
};
