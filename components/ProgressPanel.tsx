import React, { useContext } from 'react';
import { FaArrowDown, FaCheck } from 'react-icons/fa';
import { checklistData } from '../constants/checklistData';
import { LanguageContext } from '../contexts/LanguageContext';
import { ChecklistAnswers } from '../types';
import { categoryLetter, summarize } from '../utils/report';
import Bi from './Bi';
import { CheckGlyph, CrossGlyph } from './ui';

export interface ProgressProps {
  answers: ChecklistAnswers;
  infoComplete: boolean;
  photoCount: number;
  hasReport: boolean;
  onGenerate: () => void;
  onJump: (target: string) => void;
  onNextUnchecked: () => void;
}

/** 檢查進度格：每一格是一個檢查項目，點了會跳到該項目 */
const TallyGrid: React.FC<{ answers: ChecklistAnswers; onJump: (target: string) => void }> = ({ answers, onJump }) => {
  const { tr } = useContext(LanguageContext);
  return (
    <div className="space-y-1.5">
      {checklistData.map((category) => (
        <div key={category.key} className="flex items-start gap-2">
          <span className="w-4 pt-0.5 text-xs font-semibold leading-5 text-ink-soft" title={tr(category.key)}>
            {categoryLetter(category)}
          </span>
          <ul className="flex flex-wrap gap-1" aria-label={tr(category.key)}>
            {category.items.map((item) => {
              const status = answers[item.id]?.status ?? null;
              const statusLabel = status === 'Y' ? tr('yes') : status === 'N' ? tr('no') : tr('statusUnchecked');
              const tone =
                status === 'Y'
                  ? 'border-pass bg-pass text-white'
                  : status === 'N'
                    ? 'border-fail bg-fail text-white'
                    : 'border-rule-strong bg-white hover:border-ink';
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onJump(`item-${item.id}`)}
                    title={`${item.id} ${statusLabel}\n${tr(item.id)}`}
                    aria-label={`${item.id} ${statusLabel}`}
                    className={`grid h-5 w-5 place-items-center rounded-[4px] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 ${tone}`}
                  >
                    {status === 'Y' && <CheckGlyph />}
                    {status === 'N' && <CrossGlyph />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
};

/** 手機底部的細長進度條；「不符合」的格子比較高，不只靠顏色辨識 */
const TallyStrip: React.FC<{ answers: ChecklistAnswers }> = ({ answers }) => (
  <div className="flex h-3.5 items-end gap-1.5" aria-hidden="true">
    {checklistData.map((category) => (
      <div key={category.key} className="flex h-full items-end gap-[2px]" style={{ flexGrow: category.items.length, flexBasis: 0 }}>
        {category.items.map((item) => {
          const status = answers[item.id]?.status;
          const tone = status === 'Y' ? 'h-2 bg-pass' : status === 'N' ? 'h-3.5 bg-fail' : 'h-2 bg-rule';
          return <span key={item.id} className={`block flex-1 rounded-[1.5px] ${tone}`} />;
        })}
      </div>
    ))}
  </div>
);

/** 桌機左側的進度面板 */
export const ProgressRail: React.FC<ProgressProps> = ({ answers, infoComplete, photoCount, hasReport, onGenerate, onJump, onNextUnchecked }) => {
  const { tr } = useContext(LanguageContext);
  const summary = summarize(answers);

  return (
    <div className="sheet p-5">
      <h2 className="text-sm font-semibold">
        <Bi k="progressTitle" />
      </h2>
      <p className="mt-3 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-[28px] font-semibold leading-none">{summary.answered}</span>
        <span className="text-ink-soft">/ {summary.total}</span>
      </p>

      <div className="mt-4">
        <TallyGrid answers={answers} onJump={onJump} />
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-pass" /> {tr('yes')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-fail" /> {tr('no')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-rule-strong bg-white" /> {tr('statusUnchecked')}
        </li>
      </ul>

      <dl className="mt-5 space-y-2 border-t border-rule pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt>{tr('no')}</dt>
          <dd className={summary.nonCompliant ? 'chip chip-fail text-sm' : 'tabular-nums text-ink-soft'}>{summary.nonCompliant}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt>{tr('statusUnchecked')}</dt>
          <dd className="tabular-nums text-ink-soft">{summary.unchecked}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt>{tr('photosTitle')}</dt>
          <dd className="tabular-nums text-ink-soft">{photoCount} / 6</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt>{tr('reportInfoTitle')}</dt>
          <dd>
            {infoComplete ? (
              <FaCheck className="h-3.5 w-3.5 text-pass" aria-label={tr('infoComplete')} />
            ) : (
              <span className="chip chip-mark">{tr('required')}</span>
            )}
          </dd>
        </div>
      </dl>

      {summary.unchecked > 0 && (
        <button type="button" onClick={onNextUnchecked} className="btn btn-quiet btn-sm mt-4 w-full justify-start">
          <FaArrowDown aria-hidden className="h-3 w-3" />
          {tr('nextUnchecked')}
        </button>
      )}

      <button type="button" onClick={onGenerate} className="btn btn-primary btn-lg mt-4 w-full">
        <Bi k={hasReport ? 'regenerateReportButton' : 'generateReportButton'} className="on-color" />
      </button>
      {hasReport && (
        <a href="#report-section" className="mt-3 block rounded text-center text-sm font-medium text-ink underline-offset-4 hover:underline">
          {tr('viewReport')}
        </a>
      )}
    </div>
  );
};

/** 手機底部固定列：進度條、計數、下一題、產生報告 */
export const MobileProgressBar: React.FC<ProgressProps> = ({ answers, hasReport, onGenerate, onNextUnchecked }) => {
  const { tr } = useContext(LanguageContext);
  const summary = summarize(answers);
  const secondLine = summary.nonCompliant
    ? tr('findingsCount', { count: summary.nonCompliant })
    : summary.unchecked
      ? tr('remainingCount', { count: summary.unchecked })
      : tr('allChecked');

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-white/95 shadow-[0_-10px_28px_-18px_rgba(28,39,51,0.45)] backdrop-blur lg:hidden print:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto max-w-app px-4 pt-2.5">
        <TallyStrip answers={answers} />
      </div>
      <div className="mx-auto flex max-w-app items-center gap-2 px-4 pb-3 pt-2">
        <div className="min-w-0 flex-1 text-[13px] leading-tight tabular-nums">
          <p className="font-semibold text-ink">{tr('checkedCount', { done: summary.answered, total: summary.total })}</p>
          <p className={`mt-0.5 truncate ${summary.nonCompliant ? 'font-medium text-fail-deep' : 'text-ink-soft'}`}>{secondLine}</p>
        </div>
        {summary.unchecked > 0 && (
          <button type="button" onClick={onNextUnchecked} className="btn btn-secondary btn-icon shrink-0" aria-label={tr('nextUnchecked')} title={tr('nextUnchecked')}>
            <FaArrowDown aria-hidden className="h-3.5 w-3.5" />
          </button>
        )}
        <button type="button" onClick={onGenerate} className="btn btn-primary shrink-0 px-4">
          <Bi k={hasReport ? 'regenerateReportButton' : 'generateSectionTitle'} className="on-color text-sm" />
        </button>
      </div>
    </div>
  );
};
