/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_UPLOAD_ENDPOINT?: string;
  readonly VITE_UPLOAD_KEY?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_DRIVE_FOLDER_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
