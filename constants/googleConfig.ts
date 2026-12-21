// Google 雲端硬碟上傳設定。
// 部署到 Vercel 時，可以在 Project Settings → Environment Variables 設定
// VITE_GOOGLE_CLIENT_ID 與 VITE_DRIVE_FOLDER_ID 來覆蓋下面的預設值。
export const GOOGLE_CLIENT_ID: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || '211134551544-ebes70u90l205o19p7eemcecr2mvk2u7.apps.googleusercontent.com';

export const DRIVE_FOLDER_ID: string = import.meta.env.VITE_DRIVE_FOLDER_ID || '11_Bdd1tKHTAR-CJ79o-0ShE5VLB3objg';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
