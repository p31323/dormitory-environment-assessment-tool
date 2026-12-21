import React, { useContext, useEffect, useRef, useState } from 'react';
import { FaCheckCircle, FaCloudUploadAlt, FaCopy, FaExternalLinkAlt, FaGoogle, FaLockOpen, FaQuestionCircle, FaRedo } from 'react-icons/fa';
import { LanguageContext } from '../contexts/LanguageContext';
import {
  describeUploadError,
  isDismissed,
  relayEnabled,
  requestDriveToken,
  uploadFileToDrive,
  uploadViaRelay,
  UploadMethod,
} from '../utils/googleDrive';
import Bi from './Bi';
import { Spinner } from './ui';

interface GoogleDriveUploadProps {
  getPdfBlob: () => Promise<Blob | null>;
  getExcelBlob: () => Promise<Blob | null>;
  baseFileName: string;
}

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

const MIME = {
  pdf: 'application/pdf',
  excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const;

const GoogleDriveUpload: React.FC<GoogleDriveUploadProps> = ({ getPdfBlob, getExcelBlob, baseFileName }) => {
  const { tr } = useContext(LanguageContext);
  const useRelay = relayEnabled();
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [format, setFormat] = useState<'pdf' | 'excel'>('pdf');
  const [lastMethod, setLastMethod] = useState<UploadMethod>(useRelay ? 'relay' : 'google');
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const guideRef = useRef<HTMLDivElement>(null);
  const origin = window.location.origin;

  useEffect(() => {
    if (!showGuide) return;
    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (guideRef.current && !guideRef.current.contains(event.target as Node)) setShowGuide(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowGuide(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showGuide]);

  const upload = async (method: UploadMethod) => {
    if (status === 'uploading') return;
    setStatus('uploading');
    setLastMethod(method);
    setUploadedName(null);
    setFileUrl(null);
    setErrorDetail(null);
    const fileName = `${baseFileName}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    try {
      if (method === 'google') {
        // 先取得授權（必須在點擊當下跳出登入視窗），再產生檔案
        const token = await requestDriveToken();
        const blob = format === 'pdf' ? await getPdfBlob() : await getExcelBlob();
        if (!blob) throw { error: 'BLOB_GEN_FAILED' };
        const file = await uploadFileToDrive(token, blob, fileName, MIME[format]);
        setUploadedName(file.name);
        setFileUrl(file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`);
      } else {
        const blob = format === 'pdf' ? await getPdfBlob() : await getExcelBlob();
        if (!blob) throw { error: 'BLOB_GEN_FAILED' };
        const file = await uploadViaRelay(blob, fileName, MIME[format]);
        setUploadedName(file.name);
      }
      setStatus('success');
    } catch (error) {
      if (isDismissed(error)) {
        setStatus('idle');
        return;
      }
      console.error('Upload error:', error);
      setErrorDetail(describeUploadError(error, origin));
      setStatus('error');
    }
  };

  const copyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 剪貼簿不可用時忽略 */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex items-stretch">
        <label htmlFor="drive-format" className="sr-only">
          {tr('chooseFormat')}
        </label>
        <select
          id="drive-format"
          value={format}
          onChange={(event) => setFormat(event.target.value as 'pdf' | 'excel')}
          disabled={status === 'uploading'}
          className="field w-auto rounded-r-none py-2 pl-3 text-sm font-semibold"
        >
          <option value="pdf">PDF</option>
          <option value="excel">Excel</option>
        </select>
        <button
          type="button"
          onClick={() => upload(status === 'error' ? lastMethod : useRelay ? 'relay' : 'google')}
          disabled={status === 'uploading'}
          className="btn btn-secondary -ml-px rounded-l-none"
        >
          {status === 'uploading' ? (
            <>
              <Spinner />
              {tr('uploading')}
            </>
          ) : status === 'error' ? (
            <>
              <FaRedo aria-hidden className="h-3.5 w-3.5" />
              {tr('retryUpload')}
            </>
          ) : (
            <>
              <FaCloudUploadAlt aria-hidden className="h-4 w-4" />
              <Bi k="uploadToDrive" inline />
            </>
          )}
        </button>
      </div>

      {status === 'success' && fileUrl && (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-pass-deep underline-offset-4 hover:underline">
          <FaCheckCircle aria-hidden className="h-4 w-4" />
          {tr('uploadSuccess')}
          <span className="sr-only">: </span>
          <span className="inline-flex items-center gap-1 font-medium">
            {tr('openUploadedFile')}
            <FaExternalLinkAlt aria-hidden className="h-3 w-3" />
          </span>
        </a>
      )}
      {status === 'success' && !fileUrl && (
        <p role="status" className="inline-flex flex-wrap items-center gap-x-1.5 text-sm font-semibold text-pass-deep">
          <FaCheckCircle aria-hidden className="h-4 w-4" />
          {tr('uploadedToFolder')}
          {uploadedName && <span className="font-normal text-ink-soft">（{uploadedName}）</span>}
        </p>
      )}
      {status === 'error' && (
        <span className="inline-flex flex-wrap items-center gap-x-2 text-sm font-medium text-fail-deep">
          {tr('uploadError')}
          {useRelay && lastMethod === 'relay' && (
            <button type="button" onClick={() => upload('google')} className="btn btn-quiet btn-sm text-ink">
              <FaGoogle aria-hidden className="h-3.5 w-3.5" />
              {tr('useGoogleAccount')}
            </button>
          )}
        </span>
      )}

      <div ref={guideRef} className="relative">
        <button type="button" onClick={() => setShowGuide((value) => !value)} aria-expanded={showGuide} className="btn btn-quiet btn-sm">
          <FaQuestionCircle aria-hidden className="h-3.5 w-3.5" />
          {tr('driveSetupGuide')}
        </button>

        {showGuide && (
          <div className="dialog-in absolute left-0 top-full z-40 mt-2 max-h-[70vh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-rule bg-white p-5 text-sm leading-relaxed shadow-lift sm:left-auto sm:right-0">
            <h4 className="font-semibold">雲端上傳設定（管理者用）</h4>
            <p className="mt-1 text-ink-soft">
              目前上傳方式：
              <span className="font-semibold text-ink">{useRelay ? '中繼上傳（檢查人員不用登入）' : 'Google 帳號登入（尚未設定中繼網址）'}</span>
            </p>

            {errorDetail && <p className="mt-3 rounded-md border border-fail/30 bg-fail-tint px-3 py-2 text-fail-deep">{errorDetail}</p>}

            {!useRelay && (
              <p className="mt-3 rounded-md border border-mark-deep/30 bg-mark-tint/70 p-3 text-ink-soft">
                想讓檢查人員不用登入：照「免登入雲端上傳設定教學」部署 Apps Script，再把網址設成 Vercel 環境變數 VITE_UPLOAD_ENDPOINT 並重新部署。
              </p>
            )}

            <h5 className="mt-5 font-semibold text-ink">{useRelay ? '備用方式：Google 帳號登入上傳' : 'Google 帳號登入上傳'}</h5>
            <div className="mt-2 rounded-md border border-mark-deep/30 bg-mark-tint/70 p-3">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <FaLockOpen aria-hidden className="h-3.5 w-3.5 text-mark-deep" />
                解除 403 存取限制
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-soft">
                <li>前往 Google Cloud Console 的「OAuth 同意畫面」。</li>
                <li>在「發布狀態」下按「發布應用程式」。</li>
                <li>狀態從「測試中」變成「正式版」後，任何帳號都能登入。</li>
              </ol>
              <p className="mt-2 text-xs text-ink-soft">登入的帳號必須是「外國人宿舍巡檢資料夾」的編輯者，才能上傳。</p>
            </div>

            <div className="mt-3 rounded-md border border-rule p-3">
              <p className="font-semibold text-ink">已授權的 JavaScript 來源</p>
              <p className="mt-1 text-xs text-ink-soft">Google Cloud Console 的 OAuth 用戶端必須加入這個網址（部署到 Vercel 後也要加入 Vercel 網址）：</p>
              <div className="mt-2 flex items-center gap-2 rounded border border-rule bg-desk px-2 py-1.5">
                <code className="min-w-0 flex-1 break-all text-xs text-ink">{origin}</code>
                <button type="button" onClick={copyOrigin} className={`btn btn-sm shrink-0 ${copied ? 'btn-primary' : 'btn-secondary'}`} aria-label="複製網址">
                  {copied ? <FaCheckCircle aria-hidden className="h-3.5 w-3.5" /> : <FaCopy aria-hidden className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GoogleDriveUpload;
