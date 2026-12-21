import React, { useContext, useEffect, useRef, useState } from 'react';
import { FaCloudUploadAlt, FaDatabase, FaFileDownload, FaFileUpload, FaGoogle, FaTrashAlt } from 'react-icons/fa';
import { LanguageContext } from '../contexts/LanguageContext';
import { BackupData, ChecklistAnswers, ReportInfo } from '../types';
import { isDismissed, relayEnabled, requestDriveToken, uploadFileToDrive, uploadViaRelay, UploadMethod } from '../utils/googleDrive';
import { downloadBlob, safeFileName, todayISO } from '../utils/report';
import Bi from './Bi';
import { Spinner } from './ui';

interface DataManagementProps {
  reportInfo: ReportInfo;
  checklistAnswers: ChecklistAnswers;
  photos: string[];
  onRestore: (data: BackupData) => void;
  onClear: () => void;
}

type Message = { tone: 'ok' | 'error'; text: string } | null;

/** 頁首「資料」選單：匯出／匯入備份、雲端備份、清空 */
const DataManagement: React.FC<DataManagementProps> = ({ reportInfo, checklistAnswers, photos, onRestore, onClear }) => {
  const { tr } = useContext(LanguageContext);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setConfirming(false);
      return;
    }
    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const backupJson = () => JSON.stringify({ reportInfo, checklistAnswers, photos, exportedAt: new Date().toISOString() }, null, 2);
  const backupName = (prefix: string) => `${prefix}-${safeFileName(reportInfo.dormitoryName, 'backup')}-${todayISO()}.json`;

  const handleExport = () => {
    downloadBlob(new Blob([backupJson()], { type: 'application/json' }), backupName('dorm-data'));
    setMessage(null);
  };

  // 有設定中繼網址時免登入；失敗時可以改用 Google 帳號
  const useRelay = relayEnabled();
  const [offerGoogle, setOfferGoogle] = useState(false);

  const handleCloudBackup = async (method: UploadMethod = useRelay ? 'relay' : 'google') => {
    if (cloudBusy) return;
    setCloudBusy(true);
    setMessage(null);
    setOfferGoogle(false);
    try {
      if (method === 'google') {
        // 先跳出登入視窗（必須在點擊當下）
        const token = await requestDriveToken();
        await uploadFileToDrive(token, new Blob([backupJson()], { type: 'application/json' }), backupName('data-backup'), 'application/json');
      } else {
        await uploadViaRelay(new Blob([backupJson()], { type: 'application/json' }), backupName('data-backup'), 'application/json');
      }
      setMessage({ tone: 'ok', text: tr('cloudBackupDone') });
    } catch (error) {
      if (!isDismissed(error)) {
        console.error('Cloud backup error:', error);
        setMessage({ tone: 'error', text: tr('cloudBackupFailed') });
        setOfferGoogle(method === 'relay');
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data?.reportInfo || !data?.checklistAnswers) throw new Error('Invalid format');
        onRestore({
          reportInfo: data.reportInfo,
          checklistAnswers: data.checklistAnswers,
          photos: Array.isArray(data.photos) ? data.photos : [],
        });
        setMessage({ tone: 'ok', text: tr('importDone') });
      } catch {
        setMessage({ tone: 'error', text: tr('importFailed') });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="data-panel"
        className="btn btn-secondary px-3 sm:px-4"
        title={tr('dataTitle')}
      >
        <FaDatabase aria-hidden className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">{tr('dataMenu')}</span>
      </button>

      {open && (
        <div
          id="data-panel"
          role="dialog"
          aria-label={tr('dataTitle')}
          className="dialog-in fixed inset-x-4 top-[4.5rem] z-40 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-lg border border-rule bg-white p-4 shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[23rem]"
        >
          <h2 className="font-semibold">
            <Bi k="dataTitle" />
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{tr('dataHint')}</p>

          <div className="mt-4 grid gap-2">
            <button type="button" onClick={handleExport} className="btn btn-secondary justify-start text-left">
              <FaFileDownload aria-hidden className="h-4 w-4 shrink-0" />
              <Bi k="exportBackup" inline />
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary justify-start text-left">
              <FaFileUpload aria-hidden className="h-4 w-4 shrink-0" />
              <Bi k="importBackup" inline />
            </button>
            <button type="button" onClick={() => handleCloudBackup()} disabled={cloudBusy} className="btn btn-secondary justify-start text-left">
              {cloudBusy ? <Spinner /> : <FaCloudUploadAlt aria-hidden className="h-4 w-4 shrink-0" />}
              {cloudBusy ? tr('uploading') : <Bi k="cloudBackup" inline />}
            </button>
          </div>

          {message && (
            <p role="status" className={`mt-3 text-sm font-medium ${message.tone === 'ok' ? 'text-pass-deep' : 'text-fail-deep'}`}>
              {message.text}
            </p>
          )}
          {offerGoogle && (
            <button type="button" onClick={() => handleCloudBackup('google')} disabled={cloudBusy} className="btn btn-quiet btn-sm mt-1 text-ink">
              <FaGoogle aria-hidden className="h-3.5 w-3.5" />
              {tr('useGoogleAccount')}
            </button>
          )}

          <div className="mt-4 border-t border-rule pt-4">
            {confirming ? (
              <div>
                <p className="text-sm font-medium text-fail-deep">{tr('confirmClearTitle')}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClear();
                      setMessage(null);
                      setOpen(false);
                    }}
                    className="btn btn-danger-solid flex-1"
                  >
                    {tr('confirmClearButton')}
                  </button>
                  <button type="button" onClick={() => setConfirming(false)} className="btn btn-secondary flex-1">
                    {tr('cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="btn btn-danger w-full justify-start text-left">
                <FaTrashAlt aria-hidden className="h-4 w-4 shrink-0" />
                <Bi k="clearAll" inline />
              </button>
            )}
          </div>

          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
        </div>
      )}
    </div>
  );
};

export default DataManagement;
