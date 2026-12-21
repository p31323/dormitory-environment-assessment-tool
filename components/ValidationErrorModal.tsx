import React, { useContext, useEffect, useRef } from 'react';
import { FaChevronRight, FaExclamation, FaTimes } from 'react-icons/fa';
import { LanguageContext } from '../contexts/LanguageContext';
import { ValidationResult } from '../types';
import Bi from './Bi';

interface ValidationErrorModalProps {
  result: ValidationResult;
  onClose: () => void;
  /** 關閉視窗並捲動到指定欄位 */
  onJump: (target: string) => void;
  /** 沒有必填錯誤時，仍可產生報告 */
  onProceed: () => void;
}

const ValidationErrorModal: React.FC<ValidationErrorModalProps> = ({ result, onClose, onJump, onProceed }) => {
  const { tr } = useContext(LanguageContext);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const hasErrors = result.errors.length > 0;
  const firstTarget = result.errors[0]?.target ?? result.unanswered[0]?.target ?? result.missingActions[0]?.target;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    primaryRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6 print:hidden">
      <div className="scrim-in absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="validation-title"
        className="dialog-in relative flex max-h-[88vh] w-full flex-col rounded-t-xl bg-white shadow-lift sm:max-w-lg sm:rounded-lg"
      >
        <div className="flex items-start gap-3 border-b border-rule px-5 py-4">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mark-tint text-mark-deep">
            <FaExclamation aria-hidden className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="validation-title" className="text-lg font-semibold leading-snug">
              <Bi k={hasErrors ? 'validationErrorTitle' : 'validationWarningTitle'} subClassName="!text-sm" />
            </h2>
            {!hasErrors && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{tr('validationWarningIntro')}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={tr('closeButton')} className="btn btn-quiet btn-icon -mr-2 -mt-1.5 shrink-0">
            <FaTimes aria-hidden className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4">
          {hasErrors && (
            <ul className="divide-y divide-rule rounded-md border border-mark-deep/30 bg-mark-tint/60">
              {result.errors.map((issue) => (
                <li key={issue.target}>
                  <button
                    type="button"
                    onClick={() => onJump(issue.target)}
                    className="flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium hover:bg-mark-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
                  >
                    <span className="min-w-0 flex-1">{issue.label}</span>
                    <span className="text-xs font-semibold text-mark-deep">{tr('required')}</span>
                    <FaChevronRight aria-hidden className="h-3 w-3 text-ink-faint" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {result.unanswered.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold">{tr('unansweredItems', { count: result.unanswered.length })}</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {result.unanswered.map((issue) => (
                  <li key={issue.target}>
                    <button
                      type="button"
                      onClick={() => onJump(issue.target)}
                      title={issue.label}
                      className="min-h-[36px] min-w-[44px] rounded-[5px] border border-mark-deep/40 bg-mark-tint px-2.5 text-sm font-semibold tabular-nums text-mark-deep transition-colors hover:border-mark-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      {issue.code}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.missingActions.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold">{tr('missingActionItems', { count: result.missingActions.length })}</h3>
              <ul className="mt-2 divide-y divide-rule rounded-md border border-rule">
                {result.missingActions.map((issue) => (
                  <li key={issue.target}>
                    <button
                      type="button"
                      onClick={() => onJump(issue.target)}
                      className="flex w-full items-start gap-3 px-3 py-2.5 text-left text-sm hover:bg-desk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
                    >
                      <span className="w-6 shrink-0 font-semibold tabular-nums text-fail-deep">{issue.code}</span>
                      <span className="min-w-0 flex-1 leading-snug">{issue.label}</span>
                      <FaChevronRight aria-hidden className="mt-1 h-3 w-3 shrink-0 text-ink-faint" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-rule px-5 pt-4 sm:flex-row sm:justify-end" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {!hasErrors && (
            <button type="button" onClick={onProceed} className="btn btn-secondary">
              <Bi k="generateAnyway" inline />
            </button>
          )}
          <button ref={primaryRef} type="button" onClick={() => (firstTarget ? onJump(firstTarget) : onClose())} className="btn btn-primary">
            <Bi k="goBackToFix" inline className="on-color" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ValidationErrorModal;
