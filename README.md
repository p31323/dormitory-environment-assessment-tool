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

### 免登入雲端上傳（建議）

「上傳至雲端」和「備份到雲端硬碟」可以透過 Google Apps Script 中繼程式上傳，檢查人員不用登入 Google：

1. 用資料夾擁有者的帳號，把 `apps-script/Code.gs` 貼到 script.google.com 的新專案。
2. 執行一次 `testSetup` 完成授權，再部署成「網頁應用程式」（執行身分：我；誰可以存取：所有人）。
3. 部署後拿到、結尾為 `/exec` 的網址已經寫進 `constants/googleConfig.ts`（2026/12/21 第 1 版），照平常方式部署網站即可。

每一步的畫面操作請看「宿舍評估工具：免登入雲端上傳設定教學」文件。中繼上傳失敗時，畫面上可以改用 Google 帳號登入上傳。

- 換了網址（按了「新增部署作業」）：把新網址設成 Vercel 環境變數 `VITE_UPLOAD_ENDPOINT` 再 Redeploy，不用改程式。改程式內容請用「管理部署作業」→ 編輯 → 新版本，網址就不會變。
- 暫時關閉收件口：Apps Script「部署」→「管理部署作業」→ 編輯那一筆，把「誰可以存取」改成「只有我」；改回「所有人」就恢復，網址不變。

### 備用方式：Google 帳號登入上傳的網址授權

使用 Google 帳號登入上傳時，部署後的網址（`https://你的專案.vercel.app`）必須加入 Google Cloud Console，否則會出現 400 錯誤：

1. Google Cloud Console → **API 和服務 → 憑證** → 點選目前使用的 OAuth 2.0 用戶端。
2. 在 **已授權的 JavaScript 來源** 加入 Vercel 網址（若有自訂網域也一起加入）。
3. 儲存後約需數分鐘生效。

網頁上的「雲端設定說明」會顯示目前網址，可以直接複製。登入的帳號必須是目標資料夾的編輯者。

### 環境變數

預設值寫在 `constants/googleConfig.ts`。要在 Vercel 上設定或更換，到 **Project Settings → Environment Variables**：

| 變數 | 用途 |
| --- | --- |
| `VITE_UPLOAD_ENDPOINT` | Apps Script 中繼網址（結尾 `/exec`）；不設定時用程式內的預設網址 |
| `VITE_UPLOAD_KEY` | 通關碼，必須和 `apps-script/Code.gs` 的 `UPLOAD_KEY` 相同（不設定時用程式內的預設值） |
| `VITE_GOOGLE_CLIENT_ID` | 備用登入上傳的 Google OAuth 用戶端 ID |
| `VITE_DRIVE_FOLDER_ID` | 備用登入上傳的目標資料夾 ID |

設定後需要重新部署（Redeploy）才會生效。

## 報告編號

格式是「檢查日期-產生時間-DORM-宿舍代號」，例如 `20261223-0912-DORM-002`。

- **產生時間**：按下「產生評估報告」的時間（24 小時制）。內容沒改時再按一次，編號不變；內容改了，按「更新報告」後會換成新的時間。
- **宿舍代號**：取宿舍名稱裡「宿舍」後面的數字，移工宿舍2(中山路二段) 就是 002。新增宿舍時，在 `components/ReportInfoForm.tsx` 的 `dormitoryOptions` 加一筆，名稱照「移工宿舍4(地點)」的寫法，代號就會自動是 004。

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
  googleConfig.ts           雲端上傳設定（中繼網址、通關碼、Google 用戶端與資料夾）
contexts/LanguageContext.ts 語言切換與翻譯函式
utils/                      PDF、Excel、照片壓縮、雲端上傳、共用計算
apps-script/Code.gs         免登入上傳的 Google Apps Script 中繼程式
```

設計規範（顏色、字型、版面原則）請見 `DESIGN.md`。
