// 雲端上傳設定。
// 部署到 Vercel 時，可以在 Project Settings → Environment Variables 設定下列變數來覆蓋預設值，
// 設定後需要重新部署（Redeploy）才會生效。

/**
 * 免登入上傳：Google Apps Script 中繼程式的網址（結尾是 /exec）。
 * 「上傳至雲端」與「備份到雲端硬碟」都會走中繼，檢查人員不用登入 Google；
 * 中繼失敗時，畫面上可以改用 Google 帳號登入上傳。
 *
 * 預設值是 2026/12/21 部署的「宿舍報告上傳中繼」（第 1 版）。
 * 之後如果按了「新增部署作業」、網址變了，在 Vercel 設定環境變數 VITE_UPLOAD_ENDPOINT
 * 就會改用新網址，不用改程式。
 */
const DEFAULT_UPLOAD_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbyVRsFMvVJFrhlH2do_y4FjCnDXYP33EiAzu63zlloowO_IGrvXiKMYQhizcgddnu6VpA/exec';

export const UPLOAD_ENDPOINT: string = (import.meta.env.VITE_UPLOAD_ENDPOINT || '').trim() || DEFAULT_UPLOAD_ENDPOINT;

/**
 * 通關碼：必須和 Apps Script 程式（apps-script/Code.gs）裡的 UPLOAD_KEY 一模一樣。
 * Vercel 環境變數（選用）：VITE_UPLOAD_KEY
 */
export const UPLOAD_KEY: string = import.meta.env.VITE_UPLOAD_KEY || 'dorm-x9mLZlQwPJgo1Ak8VQM5';

/** 備用方式（Google 帳號登入上傳）使用的 OAuth 用戶端 ID。Vercel 環境變數：VITE_GOOGLE_CLIENT_ID */
export const GOOGLE_CLIENT_ID: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || '211134551544-ebes70u90l205o19p7eemcecr2mvk2u7.apps.googleusercontent.com';

/** 備用方式上傳的目標資料夾（「外國人宿舍巡檢資料夾」）。Vercel 環境變數：VITE_DRIVE_FOLDER_ID */
export const DRIVE_FOLDER_ID: string = import.meta.env.VITE_DRIVE_FOLDER_ID || '11_Bdd1tKHTAR-CJ79o-0ShE5VLB3objg';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
