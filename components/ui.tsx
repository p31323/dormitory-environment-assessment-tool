import React, { useContext } from 'react';
import { FaCheck } from 'react-icons/fa';
import { LanguageContext } from '../contexts/LanguageContext';
import Bi from './Bi';

export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/** 進度格裡的小勾 */
export const CheckGlyph: React.FC<{ className?: string }> = ({ className = 'h-2.5 w-2.5' }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M2.2 6.4 4.8 9 9.8 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 進度格裡的小叉 */
export const CrossGlyph: React.FC<{ className?: string }> = ({ className = 'h-2.5 w-2.5' }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M3 3l6 6M9 3 3 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** 工具標誌：檢查進度格（綠＝符合、紅＝不符合、空格＝未檢查） */
export const AppMark: React.FC<{ className?: string }> = ({ className = 'h-10 w-10' }) => (
  <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="6" fill="#1C2733" />
    {[
      [5, 5, '#3DBA74'],
      [13, 5, '#3DBA74'],
      [21, 5, '#3DBA74'],
      [5, 13, '#3DBA74'],
      [13, 13, '#F0654B'],
      [21, 13, '#3DBA74'],
      [5, 21, '#3DBA74'],
    ].map(([x, y, fill]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1.2" fill={fill as string} />
    ))}
    <rect x="13.75" y="21.75" width="4.5" height="4.5" rx="0.9" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" />
    <rect x="21.75" y="21.75" width="4.5" height="4.5" rx="0.9" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" />
  </svg>
);

/** 步驟方格：完成後填滿並打勾 */
export const StepMark: React.FC<{ step: number; done: boolean; className?: string }> = ({ step, done, className = '' }) => (
  <span
    aria-hidden="true"
    className={`grid h-8 w-8 shrink-0 place-items-center rounded-[5px] border-2 text-sm font-semibold tabular-nums transition-colors ${
      done ? 'border-ink bg-ink text-white' : 'border-ink/70 bg-white text-ink'
    } ${className}`}
  >
    {done ? <FaCheck className="h-3.5 w-3.5" /> : step}
  </span>
);

interface FormSectionProps {
  id: string;
  step: number;
  done: boolean;
  titleKey: string;
  hintKey?: string;
  children: React.ReactNode;
}

/** 表單的一個段落：左側步驟方格、標題、說明，內容對齊標題 */
export const FormSection: React.FC<FormSectionProps> = ({ id, step, done, titleKey, hintKey, children }) => {
  const { tb } = useContext(LanguageContext);
  const hint = hintKey ? tb(hintKey) : null;

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-4 border-t border-rule px-4 py-7 first:border-t-0 sm:px-8 sm:py-9">
      <header className="mb-6 flex items-start gap-3 sm:gap-4">
        <StepMark step={step} done={done} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="text-lg font-semibold leading-snug sm:text-xl">
            <Bi k={titleKey} subClassName="mt-0.5 !text-sm" />
          </h2>
          {hint && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {hint.main}
              {hint.sub && (
                <span className="mt-0.5 block text-[13px] text-ink-faint" lang="zh-Hant-TW">
                  {hint.sub}
                </span>
              )}
            </p>
          )}
        </div>
      </header>
      <div className="sm:pl-12">{children}</div>
    </section>
  );
};
