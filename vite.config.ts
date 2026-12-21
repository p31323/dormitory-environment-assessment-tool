import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    // jsPDF、html2canvas、xlsx 只在按下載時才載入（各自獨立的檔案），本身體積較大，提高警告門檻避免誤報。
    chunkSizeWarningLimit: 1200,
  },
});
