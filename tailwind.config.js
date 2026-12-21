/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './contexts/**/*.{ts,tsx}',
    './constants/**/*.{ts,tsx}',
    './utils/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // 墨色：文字、主要按鈕
        ink: { DEFAULT: '#1C2733', soft: '#4A5866', faint: '#6B7785', hover: '#2B3A4A', press: '#141D26' },
        // 桌面：頁面底色（表單像一張紙放在桌上）
        desk: { DEFAULT: '#ECEFF1', deep: '#DFE4E8' },
        // 格線：分隔線與輸入框外框
        rule: { DEFAULT: '#D6DCE1', strong: '#8794A1' },
        // 只代表「符合」
        pass: { DEFAULT: '#17804A', tint: '#E3F2E9', deep: '#0F5E36' },
        // 只代表「不符合」
        fail: { DEFAULT: '#C63A21', tint: '#FBE9E5', deep: '#952A16' },
        // 螢光筆黃：只代表「需要注意／尚未完成」
        mark: { DEFAULT: '#F5C518', tint: '#FFF5CC', deep: '#7A5B00' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Thai Looped"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        serif: ['"Noto Serif TC"', '"IBM Plex Sans Thai Looped"', 'serif'],
      },
      boxShadow: {
        sheet: '0 1px 0 rgba(28, 39, 51, 0.05), 0 10px 30px -18px rgba(28, 39, 51, 0.28)',
        paper: '0 1px 2px rgba(28, 39, 51, 0.10), 0 20px 44px -22px rgba(28, 39, 51, 0.40)',
        lift: '0 18px 40px -14px rgba(28, 39, 51, 0.38)',
      },
      maxWidth: {
        app: '78rem',
      },
    },
  },
  plugins: [],
};
