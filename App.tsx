import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaCheckCircle, FaExclamationTriangle, FaFileExcel, FaFilePdf, FaPrint, FaRedo } from 'react-icons/fa';
import Bi from './components/Bi';
import Checklist from './components/Checklist';
import DataManagement from './components/DataManagement';
import GoogleDriveUpload from './components/GoogleDriveUpload';
import ImageUpload, { MAX_PHOTOS } from './components/ImageUpload';
import LanguageSelector from './components/LanguageSelector';
import { MobileProgressBar, ProgressProps, ProgressRail } from './components/ProgressPanel';
import ReportInfoForm from './components/ReportInfoForm';
import ReportPreview from './components/ReportPreview';
import ScaledPaper from './components/ScaledPaper';
import { AppMark, FormSection, Spinner } from './components/ui';
import ValidationErrorModal from './components/ValidationErrorModal';
import { createTranslator, LanguageContext, LanguageContextValue } from './contexts/LanguageContext';
import {
  BackupData,
  ChecklistAnswers,
  GeneratedReport,
  LanguageCode,
  ReportInfo,
  ValidationErrors,
  ValidationIssue,
  ValidationResult,
} from './types';
import { createReportWorkbook } from './utils/excel';
import { createReportPdf } from './utils/pdf';
import { allItems, downloadBlob, mergeAnswers, safeFileName, summarize, todayISO } from './utils/report';

const STORAGE_KEY = 'dorm_assessment_data_v2';
const LANGUAGES: LanguageCode[] = ['zh-TW', 'en', 'vi', 'id', 'th', 'ms'];
const NO_ERRORS: ValidationErrors = {};

/** 最近一次產生的報告：內容沒改時沿用同一個時間，報告編號才不會變 */
interface LastReport {
  fingerprint: string;
  /** 產生時間，24 小時制的時分，例如 0912 */
  time: string;
}

interface StoredData {
  reportInfo?: Partial<ReportInfo>;
  checklistAnswers?: ChecklistAnswers;
  photos?: string[];
  language?: LanguageCode;
  lastReport?: LastReport | null;
}

/** 啟動時同步讀取暫存資料（避免先寫入空白資料蓋掉舊資料） */
const readStoredData = (): StoredData | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredData) : null;
  } catch {
    return null;
  }
};

const createInitialInfo = (): ReportInfo => ({
  checkDate: todayISO(),
  inspector: '',
  dormitoryName: '',
  dormitoryManagement: '',
});

const fingerprintOf = (info: ReportInfo, answers: ChecklistAnswers, photos: string[]) =>
  JSON.stringify([info, answers, photos.map((photo) => photo.length)]);

/** 現在時間，24 小時制的時分，例如 0912 */
const currentTime = (): string => {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map((value) => String(value).padStart(2, '0')).join('');
};

/** 宿舍代號：名稱裡「宿舍」後面的數字補成三碼，移工宿舍2(中山路二段) → 002；名稱沒有數字時是 000 */
const dormitoryCode = (dormitoryName: string): string => (dormitoryName.match(/宿舍\s*(\d+)/)?.[1] ?? '').padStart(3, '0');

/** 報告編號：檢查日期-產生時間-DORM-宿舍代號，例如 20261223-0912-DORM-002 */
const createReportNo = ({ checkDate, dormitoryName }: ReportInfo, time: string): string =>
  `${checkDate.replace(/-/g, '')}-${time}-DORM-${dormitoryCode(dormitoryName)}`;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

const App: React.FC = () => {
  const [stored] = useState(readStoredData);
  const [language, setLanguage] = useState<LanguageCode>(() =>
    stored?.language && LANGUAGES.includes(stored.language) ? stored.language : 'zh-TW'
  );
  const [reportInfo, setReportInfo] = useState<ReportInfo>(() => ({ ...createInitialInfo(), ...(stored?.reportInfo ?? {}) }));
  const [checklistAnswers, setChecklistAnswers] = useState<ChecklistAnswers>(() => mergeAnswers(stored?.checklistAnswers));
  const [photos, setPhotos] = useState<string[]>(() => (Array.isArray(stored?.photos) ? stored.photos.slice(0, MAX_PHOTOS) : []));

  const [showValidation, setShowValidation] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [generatedReport, setGeneratedReport] = useState<GeneratedReport | null>(null);
  const [lastReport, setLastReport] = useState<LastReport | null>(() => stored?.lastReport ?? null);
  const [storageWarning, setStorageWarning] = useState(false);
  const [busy, setBusy] = useState<'pdf' | 'excel' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const scrollToReport = useRef(false);

  const translator = useMemo(() => createTranslator(language), [language]);
  const { t, tr } = translator;
  const contextValue = useMemo<LanguageContextValue>(() => ({ language, setLanguage, ...translator }), [language, translator]);

  useEffect(() => {
    document.documentElement.lang = language === 'zh-TW' ? 'zh-Hant-TW' : language;
    document.title = translator.tr('title');
  }, [language, translator]);

  /* ---------------- 自動儲存 ---------------- */
  const latest = useRef({ reportInfo, checklistAnswers, photos, language, lastReport });
  latest.current = { reportInfo, checklistAnswers, photos, language, lastReport };

  const persist = useCallback(() => {
    const payload = latest.current;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setStorageWarning(false);
    } catch {
      // 空間不足（通常是照片）：至少把文字內容存起來，並提醒使用者
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payload, photos: [] }));
      } catch {
        /* 瀏覽器不允許儲存 */
      }
      setStorageWarning(payload.photos.length > 0);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(persist, 400);
    return () => window.clearTimeout(timer);
  }, [reportInfo, checklistAnswers, photos, language, lastReport, persist]);

  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', persist);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', persist);
    };
  }, [persist]);

  /* ---------------- 狀態摘要 ---------------- */
  const summary = useMemo(() => summarize(checklistAnswers), [checklistAnswers]);
  const infoComplete = Boolean(reportInfo.inspector.trim() && reportInfo.dormitoryName);
  const actionsComplete = summary.nonCompliantIds.every((id) => {
    const answer = checklistAnswers[id];
    return Boolean(answer?.correctiveAction?.trim() && answer?.targetDate);
  });
  const checklistComplete = summary.unchecked === 0 && actionsComplete;
  const currentFingerprint = useMemo(() => fingerprintOf(reportInfo, checklistAnswers, photos), [reportInfo, checklistAnswers, photos]);
  const reportOutdated = Boolean(generatedReport) && currentFingerprint !== lastReport?.fingerprint;

  /* ---------------- 產生報告前的檢查 ---------------- */
  const computeValidation = useCallback((): ValidationResult => {
    const errors: ValidationIssue[] = [];
    if (!reportInfo.inspector.trim()) errors.push({ target: 'inspector', label: t('inspector') });
    if (!reportInfo.dormitoryName) errors.push({ target: 'dormitoryName', label: t('dormitoryName') });

    const unanswered: ValidationIssue[] = [];
    const missingActions: ValidationIssue[] = [];
    allItems.forEach(({ id }) => {
      const answer = checklistAnswers[id];
      if (!answer?.status) {
        unanswered.push({ target: `item-${id}`, code: id, label: tr(id) });
      } else if (answer.status === 'N') {
        const missingAction = !answer.correctiveAction?.trim();
        if (missingAction || !answer.targetDate) {
          missingActions.push({ target: missingAction ? `action-${id}` : `date-${id}`, code: id, label: tr(id) });
        }
      }
    });
    return { errors, unanswered, missingActions };
  }, [reportInfo, checklistAnswers, t, tr]);

  // 按過「產生報告」之後才標示缺漏；補上後標示立即消失
  const validationErrors = useMemo<ValidationErrors>(() => {
    if (!showValidation) return NO_ERRORS;
    const errors: ValidationErrors = {};
    if (!reportInfo.inspector.trim()) errors.inspector = true;
    if (!reportInfo.dormitoryName) errors.dormitoryName = true;
    allItems.forEach(({ id }) => {
      const answer = checklistAnswers[id];
      if (!answer?.status) errors[id] = true;
      else if (answer.status === 'N') {
        if (!answer.correctiveAction?.trim()) errors[`${id}-correctiveAction`] = true;
        if (!answer.targetDate) errors[`${id}-targetDate`] = true;
      }
    });
    return errors;
  }, [showValidation, reportInfo, checklistAnswers]);

  /* ---------------- 捲動到欄位 ---------------- */
  const jumpTo = useCallback((target: string) => {
    setValidationResult(null);
    const element = document.getElementById(target);
    if (!element) return;
    element.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });

    const row = (element.closest('[id^="item-"]') as HTMLElement | null) ?? element;
    row.classList.remove('flash');
    void row.offsetWidth; // 重新觸發動畫
    row.classList.add('flash');
    window.setTimeout(() => row.classList.remove('flash'), 1600);

    const focusTarget = element.matches('input, select, textarea, button')
      ? element
      : element.querySelector<HTMLElement>('input:checked, input, select, textarea, button');
    window.setTimeout(() => focusTarget?.focus({ preventScroll: true }), 450);
  }, []);

  const handleNextUnchecked = useCallback(() => {
    const next = allItems.find(({ id }) => !checklistAnswers[id]?.status);
    if (next) jumpTo(`item-${next.id}`);
  }, [checklistAnswers, jumpTo]);

  /* ---------------- 產生報告 ---------------- */
  const createReport = useCallback(() => {
    // 內容沒改就沿用原本的時間（例如先傳 PDF 再傳 Excel、重新整理後再產生）；內容改了才換成現在的時間
    const fingerprint = fingerprintOf(reportInfo, checklistAnswers, photos);
    const time = (lastReport?.fingerprint === fingerprint && lastReport.time) || currentTime();
    setGeneratedReport({
      reportInfo: { ...reportInfo, reportNo: createReportNo(reportInfo, time) },
      checklistAnswers: { ...checklistAnswers },
      photos: [...photos],
    });
    setLastReport({ fingerprint, time });
    setValidationResult(null);
    setExportError(null);
    scrollToReport.current = true;
  }, [reportInfo, checklistAnswers, photos, lastReport]);

  const handleGenerateReport = useCallback(() => {
    const result = computeValidation();
    setShowValidation(true);
    if (result.errors.length || result.unanswered.length || result.missingActions.length) {
      setValidationResult(result);
      return;
    }
    createReport();
  }, [computeValidation, createReport]);

  const closeValidation = useCallback(() => setValidationResult(null), []);

  useEffect(() => {
    if (!generatedReport || !scrollToReport.current) return;
    scrollToReport.current = false;
    requestAnimationFrame(() => {
      document.getElementById('report-section')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
  }, [generatedReport]);

  /* ---------------- 匯出 ---------------- */
  const getPdfBlob = useCallback(async (): Promise<Blob | null> => {
    const paper = document.getElementById('full-report-container');
    if (!paper || !generatedReport) return null;
    try {
      return await createReportPdf(paper, generatedReport.reportInfo.reportNo ?? '');
    } catch (error) {
      console.error('PDF generation error:', error);
      return null;
    }
  }, [generatedReport]);

  const getExcelBlob = useCallback(async (): Promise<Blob | null> => {
    if (!generatedReport) return null;
    try {
      return await createReportWorkbook(generatedReport, translator);
    } catch (error) {
      console.error('Excel generation error:', error);
      return null;
    }
  }, [generatedReport, translator]);

  const fileBase = generatedReport
    ? `Report-${safeFileName(generatedReport.reportInfo.dormitoryName)}-${generatedReport.reportInfo.checkDate}`
    : 'Report';

  const handleDownload = async (kind: 'pdf' | 'excel') => {
    if (busy) return;
    setBusy(kind);
    setExportError(null);
    const blob = kind === 'pdf' ? await getPdfBlob() : await getExcelBlob();
    setBusy(null);
    if (blob) downloadBlob(blob, `${fileBase}.${kind === 'pdf' ? 'pdf' : 'xlsx'}`);
    else setExportError(tr(kind === 'pdf' ? 'pdfFailed' : 'excelFailed'));
  };

  /* ---------------- 資料管理 ---------------- */
  const handleRestore = useCallback((data: BackupData) => {
    setReportInfo({ ...createInitialInfo(), ...data.reportInfo });
    setChecklistAnswers(mergeAnswers(data.checklistAnswers));
    setPhotos(data.photos.filter((photo) => typeof photo === 'string').slice(0, MAX_PHOTOS));
    setGeneratedReport(null);
    setShowValidation(false);
  }, []);

  const handleClear = useCallback(() => {
    setReportInfo(createInitialInfo());
    setChecklistAnswers(mergeAnswers(null));
    setPhotos([]);
    setGeneratedReport(null);
    setLastReport(null); // 清除後是新的一次檢查，就算內容剛好一樣也要用新編號
    setShowValidation(false);
  }, []);

  const progressProps: ProgressProps = {
    answers: checklistAnswers,
    infoComplete,
    photoCount: photos.length,
    hasReport: Boolean(generatedReport),
    onGenerate: handleGenerateReport,
    onJump: jumpTo,
    onNextUnchecked: handleNextUnchecked,
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      <div className="min-h-screen pb-44 lg:pb-20 print:pb-0">
        {/* 頁首 */}
        <header className="print:hidden">
          <div className="mx-auto grid max-w-app grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-4 px-4 pb-6 pt-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-6 sm:pb-8 sm:pt-8">
            <AppMark className="h-10 w-10 sm:h-11 sm:w-11" />
            <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
              <h1 className="text-xl font-semibold leading-snug sm:text-2xl">
                <Bi k="title" subClassName="mt-0.5 !text-sm" />
              </h1>
              <p className="mt-1.5 text-sm text-ink-soft">{tr('subtitle')}</p>
            </div>
            <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 sm:col-start-3">
              {!storageWarning && (
                <span className="mr-1 hidden items-center gap-1.5 text-xs text-ink-soft xl:inline-flex">
                  <FaCheckCircle aria-hidden className="h-3.5 w-3.5 text-pass" />
                  {tr('autosaved')}
                </span>
              )}
              <DataManagement
                reportInfo={reportInfo}
                checklistAnswers={checklistAnswers}
                photos={photos}
                onRestore={handleRestore}
                onClear={handleClear}
              />
              <LanguageSelector />
            </div>
          </div>
          {storageWarning && (
            <div className="mx-auto max-w-app px-4 pb-5 sm:px-6">
              <p role="status" className="flex items-start gap-2 rounded-md border border-mark-deep/40 bg-mark-tint px-3 py-2.5 text-sm">
                <FaExclamationTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-mark-deep" />
                {tr('autosaveFailed')}
              </p>
            </div>
          )}
        </header>

        <div className="mx-auto max-w-app px-4 sm:px-6 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start lg:gap-8 print:max-w-none print:px-0">
          <aside className="hidden lg:sticky lg:top-6 lg:block print:hidden" aria-label={tr('progressTitle')}>
            <ProgressRail {...progressProps} />
          </aside>

          <div className="min-w-0">
            <main className="sheet print:hidden">
              <FormSection id="section-info" step={1} done={infoComplete} titleKey="reportInfoTitle">
                <ReportInfoForm reportInfo={reportInfo} setReportInfo={setReportInfo} validationErrors={validationErrors} />
              </FormSection>

              <FormSection id="section-checklist" step={2} done={checklistComplete} titleKey="checklistTitle" hintKey="checklistHint">
                <Checklist checklistAnswers={checklistAnswers} setChecklistAnswers={setChecklistAnswers} validationErrors={validationErrors} />
              </FormSection>

              <FormSection id="section-photos" step={3} done={photos.length > 0} titleKey="photosTitle" hintKey="photosHint">
                <ImageUpload photos={photos} setPhotos={setPhotos} />
              </FormSection>

              <FormSection
                id="section-generate"
                step={4}
                done={Boolean(generatedReport) && !reportOutdated}
                titleKey="generateSectionTitle"
                hintKey="generateHint"
              >
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm tabular-nums md:flex md:flex-wrap">
                    <li className={infoComplete ? 'text-ink' : 'font-medium text-mark-deep'}>
                      {infoComplete ? tr('infoComplete') : tr('infoIncomplete')}
                    </li>
                    <li>{tr('checkedCount', { done: summary.answered, total: summary.total })}</li>
                    <li className={summary.nonCompliant ? 'font-semibold text-fail-deep' : 'text-ink-soft'}>
                      {tr('findingsCount', { count: summary.nonCompliant })}
                    </li>
                    <li className="text-ink-soft">{tr('photosCount', { count: photos.length })}</li>
                  </ul>
                  <button type="button" onClick={handleGenerateReport} className="btn btn-primary btn-lg md:min-w-[15rem]">
                    <Bi k={generatedReport ? 'regenerateReportButton' : 'generateReportButton'} className="on-color" />
                  </button>
                </div>
              </FormSection>
            </main>

            {generatedReport && (
              <section id="report-section" aria-labelledby="report-title" className="mt-10 scroll-mt-4 print:mt-0">
                <div className="flex flex-col gap-4 print:hidden sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 id="report-title" className="text-xl font-semibold leading-snug">
                      <Bi k="reportPreviewTitle" subClassName="!text-sm" />
                    </h2>
                    <p className="mt-1 text-sm tabular-nums text-ink-soft">{generatedReport.reportInfo.reportNo}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => handleDownload('pdf')} disabled={busy !== null} className="btn btn-primary">
                      {busy === 'pdf' ? <Spinner /> : <FaFilePdf aria-hidden className="h-4 w-4" />}
                      {busy === 'pdf' ? tr('preparingFile') : tr('downloadPdf')}
                    </button>
                    <button type="button" onClick={() => handleDownload('excel')} disabled={busy !== null} className="btn btn-secondary">
                      {busy === 'excel' ? <Spinner /> : <FaFileExcel aria-hidden className="h-4 w-4 text-pass" />}
                      {busy === 'excel' ? tr('preparingFile') : tr('downloadExcel')}
                    </button>
                    <button type="button" onClick={() => window.print()} className="btn btn-secondary btn-icon" aria-label={tr('printReport')} title={tr('printReport')}>
                      <FaPrint aria-hidden className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 print:hidden">
                  <GoogleDriveUpload getPdfBlob={getPdfBlob} getExcelBlob={getExcelBlob} baseFileName={fileBase} />
                </div>

                {exportError && (
                  <p role="alert" className="mt-3 text-sm font-medium text-fail-deep print:hidden">
                    {exportError}
                  </p>
                )}

                {reportOutdated && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-mark-deep/40 bg-mark-tint px-4 py-3 text-sm print:hidden">
                    <FaExclamationTriangle aria-hidden className="h-4 w-4 shrink-0 text-mark-deep" />
                    <span className="min-w-0 flex-1">{tr('reportOutdated')}</span>
                    <button type="button" onClick={handleGenerateReport} className="btn btn-secondary btn-sm">
                      <FaRedo aria-hidden className="h-3 w-3" />
                      {tr('regenerateReportButton')}
                    </button>
                  </div>
                )}

                <div className="paper-desk mt-5 rounded-lg bg-desk-deep p-2 sm:p-6">
                  <ScaledPaper>
                    <ReportPreview report={generatedReport} />
                  </ScaledPaper>
                </div>
              </section>
            )}
          </div>
        </div>

        <MobileProgressBar {...progressProps} />

        {validationResult && (
          <ValidationErrorModal result={validationResult} onClose={closeValidation} onJump={jumpTo} onProceed={createReport} />
        )}
      </div>
    </LanguageContext.Provider>
  );
};

export default App;
