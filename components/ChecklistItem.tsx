import React, { useContext, useEffect, useRef, useState } from 'react';
import { FaCheck, FaPlus, FaTimes } from 'react-icons/fa';
import { ChecklistItemData } from '../constants/checklistData';
import { LanguageContext } from '../contexts/LanguageContext';
import { ChecklistItemAnswer, ChecklistStatus } from '../types';
import Bi from './Bi';

export type AnswerField = 'status' | 'remarks' | 'correctiveAction' | 'targetDate';

interface ChecklistItemProps {
  itemData: ChecklistItemData;
  answer: ChecklistItemAnswer | undefined;
  onAnswerChange: (itemId: string, field: AnswerField, value: string) => void;
  invalidStatus: boolean;
  invalidAction: boolean;
  invalidDate: boolean;
}

interface StatusOptionProps {
  itemId: string;
  value: 'Y' | 'N';
  current: ChecklistStatus;
  onSelect: (value: 'Y' | 'N') => void;
}

/** 符合／不符合按鈕（實際上是隱藏的單選鈕，鍵盤可用方向鍵切換） */
const StatusOption: React.FC<StatusOptionProps> = ({ itemId, value, current, onSelect }) => {
  const checked = current === value;
  const isYes = value === 'Y';
  const muted = current !== null && !checked;
  const tone = checked
    ? isYes
      ? 'border-pass bg-pass text-white'
      : 'border-fail bg-fail text-white'
    : `border-rule-strong bg-white hover:border-ink ${muted ? 'text-ink-soft' : 'text-ink'}`;
  const Icon = isYes ? FaCheck : FaTimes;

  return (
    <label className="block cursor-pointer">
      <input type="radio" name={`status-${itemId}`} value={value} checked={checked} onChange={() => onSelect(value)} className="peer sr-only" />
      <span
        className={`flex min-h-[48px] items-center justify-center gap-2 rounded-md border px-2 py-1.5 text-center text-sm font-semibold leading-tight transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-mark ${tone}`}
      >
        <Icon aria-hidden className={`h-3.5 w-3.5 shrink-0 ${checked ? '' : isYes ? 'text-pass' : 'text-fail'}`} />
        <Bi k={isYes ? 'yes' : 'no'} className={checked ? 'on-color' : ''} />
      </span>
    </label>
  );
};

const ChecklistItem: React.FC<ChecklistItemProps> = ({ itemData, answer, onAnswerChange, invalidStatus, invalidAction, invalidDate }) => {
  const { tr, tb } = useContext(LanguageContext);
  const [remarksOpen, setRemarksOpen] = useState(false);
  const remarksRef = useRef<HTMLTextAreaElement>(null);
  const focusRemarksNext = useRef(false);

  useEffect(() => {
    if (remarksOpen && focusRemarksNext.current) {
      focusRemarksNext.current = false;
      remarksRef.current?.focus();
    }
  }, [remarksOpen]);

  if (!answer) return null;

  const { id } = itemData;
  const status = answer.status;
  const question = tb(id);
  const questionId = `question-${id}`;
  const showRemarks = remarksOpen || Boolean(answer.remarks);
  const marker = status === 'Y' ? 'bg-pass' : status === 'N' ? 'bg-fail' : invalidStatus ? 'bg-mark-deep' : 'bg-transparent';
  const select = (value: 'Y' | 'N') => onAnswerChange(id, 'status', value);

  // 「新增備註」：桌機放在題目下方（列比較矮），手機放在按鈕下方（先作答再補充）
  const remarksToggle = (visibility: string) => (
    <button
      type="button"
      onClick={() => {
        focusRemarksNext.current = true;
        setRemarksOpen(true);
      }}
      className={`mt-2 min-h-[32px] items-center gap-1.5 rounded px-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink ${visibility}`}
    >
      <FaPlus aria-hidden className="h-2.5 w-2.5" />
      {tr('addRemarks')}
    </button>
  );

  return (
    <div id={`item-${id}`} className={`relative scroll-mt-28 border-b border-rule py-4 pl-4 pr-1 last:border-b-0 sm:pl-5 ${invalidStatus ? 'bg-mark-tint/60' : ''}`}>
      {/* 左側細線：綠＝符合、紅＝不符合、黃＝未檢查但已要求填寫 */}
      <span aria-hidden="true" className={`absolute bottom-3 left-0 top-3 w-[3px] rounded-full ${marker}`} />

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-6">
        <div className="min-w-0 flex-1">
          <p id={questionId} className="flex gap-3">
            <span className="w-7 shrink-0 pt-px text-sm font-semibold tabular-nums text-ink-soft">{id}</span>
            <span className="min-w-0 text-[15px] leading-relaxed text-ink md:text-base">
              {question.main}
              {question.sub && (
                <span className="mt-0.5 block text-sm leading-snug text-ink-soft" lang="zh-Hant-TW">
                  {question.sub}
                </span>
              )}
            </span>
          </p>
          {invalidStatus && (
            <p className="ml-10 mt-2">
              <span className="chip chip-mark">{tr('statusUnchecked')}</span>
            </p>
          )}
          {!showRemarks && <div className="ml-[2.125rem]">{remarksToggle('hidden md:inline-flex')}</div>}
        </div>

        <div role="radiogroup" aria-labelledby={questionId} className="grid shrink-0 grid-cols-2 gap-2 pl-10 md:w-[16.5rem] md:pl-0">
          <StatusOption itemId={id} value="Y" current={status} onSelect={select} />
          <StatusOption itemId={id} value="N" current={status} onSelect={select} />
        </div>
      </div>

      <div className="pl-10">
        {showRemarks ? (
          <div className="mt-3">
            <label htmlFor={`remarks-${id}`} className="sr-only">
              {tr('remarks')}
            </label>
            <textarea
              ref={remarksRef}
              id={`remarks-${id}`}
              rows={2}
              value={answer.remarks}
              onChange={(event) => onAnswerChange(id, 'remarks', event.target.value)}
              placeholder={tr('remarksPlaceholder')}
              className="field"
            />
          </div>
        ) : (
          remarksToggle('inline-flex md:hidden')
        )}

        {status === 'N' && (
          <div className="mt-4 grid gap-4 rounded-r-md border-l-[3px] border-fail bg-fail-tint/50 py-3 pl-4 pr-3 sm:grid-cols-[minmax(0,1fr)_12.5rem]">
            <div>
              <label htmlFor={`action-${id}`} className="label">
                <Bi k="correctiveAction" inline />
              </label>
              <textarea
                id={`action-${id}`}
                rows={3}
                value={answer.correctiveAction}
                onChange={(event) => onAnswerChange(id, 'correctiveAction', event.target.value)}
                placeholder={tr('correctiveActionPlaceholder')}
                aria-invalid={invalidAction || undefined}
                className="field"
              />
            </div>
            <div>
              <label htmlFor={`date-${id}`} className="label">
                <Bi k="targetDate" inline />
              </label>
              <input
                type="date"
                id={`date-${id}`}
                value={answer.targetDate}
                onChange={(event) => onAnswerChange(id, 'targetDate', event.target.value)}
                aria-invalid={invalidDate || undefined}
                className="field tabular-nums"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(ChecklistItem);
