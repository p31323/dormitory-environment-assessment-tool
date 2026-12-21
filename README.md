# 外籍移工宿舍環境評估工具

宿舍消防、用電、瓦斯與衛生的現場檢查工具。逐項勾選後產生 A4 評估報告，可下載 PDF、Excel、直接列印，或上傳到 Google 雲端硬碟。介面支援繁體中文、英文、越南文、印尼文、泰文、馬來文；非中文模式會同時顯示中文。

## 本機執行

需要 Node.js 18 以上。

```bash
npm install
npm run dev
```

開啟 http://localhost:3000 。

## 部署到 Vercel

專案已經是標準的 Vite 專案，`vercel.json` 也設定好了，不需要另外調整。

**方法一：用 GitHub（建議）**

1. 把這個資料夾推到一個 GitHub repository。
2. 在 vercel.com 按 **Add New → Project**，選擇該 repository。
3. Framework Preset 會自動判斷為 **Vite**（Build Command：`npm run build`，Output Directory：`dist`），直接按 **Deploy**。
4. 之後每次推送到 GitHub，Vercel 會自動重新部署。

**方法二：用指令直接上傳**

```bash
npx vercel        # 第一次會要求登入並建立專案
npx vercel --prod # 部署正式版
```

### 部署後一定要做：Google 雲端上傳的網址授權

「上傳至雲端」和「備份到雲端硬碟」使用 Google 登入。部署後網址會變成 `https://你的專案.vercel.app`，必須把這個網址加入 Google Cloud Console，否則會出現 400 錯誤：

1. Google Cloud Console → **API 和服務 → 憑證** → 點選目前使用的 OAuth 2.0 用戶端。
2. 在 **已授權的 JavaScript 來源** 加入 Vercel 網址（若有自訂網域也一起加入）。
3. 儲存後約需數分鐘生效。

網頁上的「雲端設定說明」會顯示目前網址，可以直接複製。

### 選用：用環境變數設定 Google 用戶端與資料夾

預設值寫在 `constants/googleConfig.ts`。如果想在 Vercel 上更換，可在 **Project Settings → Environment Variables** 設定：

| 變數 | 用途 |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 用戶端 ID |
| `VITE_DRIVE_FOLDER_ID` | 上傳的目標雲端硬碟資料夾 ID |

設定後需要重新部署才會生效。

## 資料儲存

- 填寫內容自動存在這台裝置的瀏覽器（localStorage），換裝置或清除瀏覽器資料前，請用頁首「資料 → 匯出備份檔」備份。
- 照片上傳時會自動縮小（最長邊 1600 像素），每張約 100–400 KB，避免塞爆瀏覽器儲存空間。
- 沒有後端伺服器，資料不會傳到 Vercel。

## 關於 `npm install` 出現的警告

npm 上的 `xlsx` 套件停在 0.18.5，`npm audit` 會顯示 1 個 high 等級警告。那些問題只發生在「讀取」來路不明的 Excel 檔，本工具只「產生」Excel，不受影響。若想改用官方最新版，可執行：

```bash
npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

## 檔案結構

```
App.tsx                     版面、自動儲存、產生報告流程、下載
index.html / index.tsx      進入點（字型、Google 登入元件）
index.css                   設計規範：顏色用途、按鈕、欄位、列印設定
tailwind.config.js          色彩與字型設定
components/
  ui.tsx                    步驟方格、表單段落、標誌
  Bi.tsx                    雙語文字（選定語言＋中文）
  ProgressPanel.tsx         進度格（桌機左側）與手機底部列
  ReportInfoForm.tsx        報告基本資訊
  Checklist.tsx / ChecklistItem.tsx   檢查項目
  ImageUpload.tsx           現場照片（含壓縮、拖放）
  DataManagement.tsx        匯出／匯入／雲端備份／清空
  ValidationErrorModal.tsx  產生報告前的缺漏提醒
  ReportPreview.tsx         A4 報告本體
  ScaledPaper.tsx           報告預覽縮放
  GoogleDriveUpload.tsx     上傳至雲端
constants/
  translations.ts           六種語言的所有文字
  checklistData.ts          檢查項目清單
  googleConfig.ts           Google 用戶端與資料夾設定
contexts/LanguageContext.ts 語言切換與翻譯函式
utils/                      PDF、Excel、照片壓縮、Google 雲端、共用計算
```

設計規範（顏色、字型、版面原則）請見 `DESIGN.md`。
