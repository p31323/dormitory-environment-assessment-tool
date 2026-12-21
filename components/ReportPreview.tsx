import React, { useContext } from 'react';
import { checklistData } from '../constants/checklistData';
import { BilingualText, LanguageContext, Replacements } from '../contexts/LanguageContext';
import { ChecklistStatus, GeneratedReport } from '../types';
import { categoryLetter, conclusionLines, summarize, Verdict, verdictOf } from '../utils/report';
import { BiText } from './Bi';

/*
 * 報告本體，以 A4 寬度（794px）排版。
 * data-pdf-block：產生 PDF 時不可從中間切開的區塊
 * data-pdf-keep-next：標題，不可單獨留在頁尾
 * data-pdf-break-before：從新的一頁開始
 */

interface ReportPreviewProps {
  report: GeneratedReport;
}

const STAMP_STYLE: Record<Verdict, string> = {
  pass: 'border-pass text-pass-deep',
  fail: 'border-fail text-fail-deep',
  incomplete: 'border-ink-soft text-ink-soft',
};

const STAMP_KEY: Record<Verdict, string> = {
  pass: 'stampPass',
  fail: 'stampFail',
  incomplete: 'stampIncomplete',
};

/** 結論章：雙框，像蓋在報告上的檢查章 */
const Stamp: React.FC<{ verdict: Verdict; headingFont: string }> = ({ verdict, headingFont }) => {
  const { tb } = useContext(LanguageContext);
  const text = tb(STAMP_KEY[verdict]);
  return (
    <div className={`flex w-[9.5rem] shrink-0 rounded-[3px] border-[3px] p-[3px] ${STAMP_STYLE[verdict]}`}>
      <div className="flex flex-1 flex-col items-center justify-center rounded-[1px] border border-current px-2 py-2 text-center">
        <span className={`${headingFont} text-[19px] font-bold leading-tight`}>{text.main}</span>
        {text.sub && (
          <span className="mt-0.5 text-[11.5px] font-medium" lang="zh-Hant-TW">
            {text.sub}
          </span>
        )}
      </div>
    </div>
  );
};

const StatusLabel: React.FC<{ status: ChecklistStatus }> = ({ status }) => {
  const { tb } = useContext(LanguageContext);
  const text = tb(status === 'Y' ? 'yes' : status === 'N' ? 'no' : 'statusUnchecked');
  const swatch = status === 'Y' ? 'bg-pass' : status === 'N' ? 'bg-fail' : 'border border-ink-soft bg-white';
  const tone = status === 'Y' ? 'text-pass-deep' : status === 'N' ? 'text-fail-deep' : 'text-ink-soft';
  return (
    <span className={`flex items-start justify-end gap-1.5 text-right font-semibold leading-snug ${tone}`}>
      <span aria-hidden="true" className={`mt-[5px] h-2.5 w-2.5 shrink-0 rounded-[2px] ${swatch}`} />
      <BiText main={text.main} sub={text.sub} className="items-end" subClassName="!text-[11px]" />
    </span>
  );
};

const HeaderCell: React.FC<{ k?: string; className?: string; children?: React.ReactNode }> = ({ k, className = '', children }) => {
  const { tb } = useContext(LanguageContext);
  const text = k ? tb(k) : null;
  return (
    <th scope="col" className={`py-2 pr-3 text-left font-semibold ${className}`}>
      {text ? <BiText main={text.main} sub={text.sub} subClassName="!text-[10.5px]" /> : children}
    </th>
  );
};

/** 段落：非中文時，下方附上中文 */
const BiParagraph: React.FC<{ k: string; values?: Replacements; className?: string; keepWithNext?: boolean }> = ({
  k,
  values,
  className = '',
  keepWithNext,
}) => {
  const { language, tr } = useContext(LanguageContext);
  return (
    <div data-pdf-block="" data-pdf-keep-next={keepWithNext ? '' : undefined} className={className}>
      <p>{tr(k, values)}</p>
      {language !== 'zh-TW' && (
        <p className="mt-1 text-[12.5px] text-ink-soft" lang="zh-Hant-TW">
          {tr(k, values, 'zh-TW')}
        </p>
      )}
    </div>
  );
};

interface ReportSectionProps {
  no: number;
  title: BilingualText;
  headingFont: string;
  subLang: string;
  breakBefore?: boolean;
  children: React.ReactNode;
}

const ReportSection: React.FC<ReportSectionProps> = ({ no, title, headingFont, subLang, breakBefore, children }) => (
  <section className="mt-9" data-pdf-break-before={breakBefore ? '' : undefined}>
    <h2 data-pdf-block="" data-pdf-keep-next="" className="flex items-baseline gap-3 border-b border-ink pb-2">
      <span className={`${headingFont} text-[17px] font-bold tabular-nums`}>{no}</span>
      <span className={`${headingFont} text-[17px] font-bold`}>{title.main}</span>
      {title.sub && (
        <span className="text-[12px] text-ink-soft" lang={subLang}>
          {title.sub}
        </span>
      )}
    </h2>
    <div className="mt-3">{children}</div>
  </section>
);

const ReportPreview: React.FC<ReportPreviewProps> = ({ report }) => {
  const { language, tr, tb } = useContext(LanguageContext);
  const { reportInfo, checklistAnswers, photos } = report;
  const isZh = language === 'zh-TW';
  const summary = summarize(checklistAnswers);
  const verdict = verdictOf(summary);

  // 中文報告的標題用明體，較接近正式公文；其他語言用無襯線字
  const headingFont = isZh ? 'font-serif' : 'font-sans';
  // 報告與章節標題：中文版附英文，其他語言附中文
  const heading = (key: string): BilingualText => (isZh ? { main: tr(key), sub: tr(key, undefined, 'en') } : tb(key));
  const subLang = isZh ? 'en' : 'zh-Hant-TW';
  const sectionProps = { headingFont, subLang };
  const colon = isZh ? '：' : ': ';

  const categoryOf = (itemId: string) => checklistData.find((category) => category.items.some((item) => item.id === itemId));
  const title = heading('reportTemplateTitle');

  const infoFields = [
    { key: 'checkDate', value: reportInfo.checkDate },
    { key: 'inspector', value: reportInfo.inspector },
    { key: 'dormitoryName', value: reportInfo.dormitoryName },
    { key: 'dormitoryManagement', value: reportInfo.dormitoryManagement },
  ];

  const stats = [
    { key: 'summaryTotal', value: summary.total, tone: 'text-ink' },
    { key: 'yes', value: summary.compliant, tone: 'text-pass-deep' },
    { key: 'no', value: summary.nonCompliant, tone: 'text-fail-deep' },
    { key: 'statusUnchecked', value: summary.unchecked, tone: 'text-ink-soft' },
  ];

  return (
    <article
      id="full-report-container"
      lang={isZh ? 'zh-Hant-TW' : language}
      className="relative bg-white px-14 pb-14 pt-12 text-[13.5px] leading-relaxed text-ink"
    >
      {/* 報告抬頭 */}
      <header data-pdf-block="" className="pb-1">
        <div className="flex items-start justify-between gap-8">
          <div className="min-w-0">
            <h1 className={`${headingFont} text-[25px] font-bold leading-tight`}>{title.main}</h1>
            {title.sub && (
              <p className="mt-1.5 text-[13px] text-ink-soft" lang={subLang}>
                {title.sub}
              </p>
            )}
          </div>
          <dl className="shrink-0 pt-1 text-right">
            <dt className="text-[11.5px] text-ink-soft">
              <BiText main={tb('reportNo').main} sub={tb('reportNo').sub} className="items-end" />
            </dt>
            <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">{reportInfo.reportNo}</dd>
          </dl>
        </div>
        <div aria-hidden="true" className="mt-4 h-[6px] border-b border-t-2 border-ink" />
      </header>

      {/* 基本資訊 */}
      <dl data-pdf-block="" className="grid grid-cols-2 gap-x-10">
        {infoFields.map(({ key, value }) => {
          const label = tb(key);
          return (
            <div key={key} className="flex items-baseline gap-4 border-b border-rule py-2.5">
              <dt className="w-[7.5rem] shrink-0 text-[12.5px] leading-snug text-ink-soft">
                <BiText main={label.main} sub={label.sub} />
              </dt>
              <dd className="min-w-0 font-medium">{value || '—'}</dd>
            </div>
          );
        })}
      </dl>

      {/* 結果摘要 */}
      <section data-pdf-block="" className="mt-7 flex items-stretch gap-6">
        <Stamp verdict={verdict} headingFont={headingFont} />
        <dl className="grid flex-1 grid-cols-4 border-y border-ink">
          {stats.map(({ key, value, tone }, index) => {
            const label = tb(key);
            return (
              <div key={key} className={`flex flex-col justify-center px-4 py-3 ${index > 0 ? 'border-l border-rule' : ''}`}>
                <dt className="text-[12px] leading-snug text-ink-soft">
                  <BiText main={label.main} sub={label.sub} />
                </dt>
                <dd className={`mt-1.5 text-[24px] font-semibold leading-none tabular-nums ${tone}`}>{value}</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <ReportSection no={1} title={heading('overviewSectionTitle')} {...sectionProps}>
        <BiParagraph k="overviewText" />
      </ReportSection>

      {/* 每一題的結果 */}
      <ReportSection no={2} title={heading('resultsSectionTitle')} {...sectionProps}>
        <div className="space-y-5">
          {checklistData.map((category) => {
            const name = tb(category.key);
            return (
              <div key={category.key}>
                <h3 data-pdf-block="" data-pdf-keep-next="" className="flex items-center gap-2.5 bg-desk px-2.5 py-1.5 text-[13px] font-semibold">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[3px] bg-ink text-[11px] font-semibold text-white">
                    {categoryLetter(category)}
                  </span>
                  <BiText main={name.main} sub={name.sub} inline />
                </h3>
                <ol>
                  {category.items.map((item) => {
                    const answer = checklistAnswers[item.id];
                    const question = tb(item.id);
                    return (
                      <li key={item.id} data-pdf-block="" className="grid grid-cols-[2.25rem_minmax(0,1fr)_7.5rem] gap-x-3 border-b border-rule py-2">
                        <span className="font-semibold tabular-nums text-ink-soft">{item.id}</span>
                        <div className="min-w-0">
                          <p className="leading-snug">{question.main}</p>
                          {question.sub && (
                            <p className="mt-0.5 text-[12px] leading-snug text-ink-soft" lang="zh-Hant-TW">
                              {question.sub}
                            </p>
                          )}
                          {answer?.remarks && (
                            <p className="mt-1 text-[12px] leading-snug text-ink-soft">
                              {tr('remarks')}
                              {colon}
                              {answer.remarks}
                            </p>
                          )}
                        </div>
                        <StatusLabel status={answer?.status ?? null} />
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </ReportSection>

      {/* 不符合事項 */}
      <ReportSection no={3} title={heading('findingsSectionTitle')} {...sectionProps}>
        {summary.nonCompliant > 0 ? (
          <>
            <BiParagraph k="findingsIntro" values={{ count: summary.nonCompliant }} className="mb-3" keepWithNext />
            <table className="w-full border-collapse">
              <thead>
                <tr data-pdf-block="" data-pdf-keep-next="" className="border-b-2 border-ink align-bottom text-[12px] text-ink-soft">
                  <HeaderCell className="w-10">No.</HeaderCell>
                  <HeaderCell k="category" className="w-[8rem]" />
                  <HeaderCell k="findingItem" />
                  <HeaderCell k="detailedDescription" className="w-[32%] !pr-0" />
                </tr>
              </thead>
              <tbody>
                {summary.nonCompliantIds.map((id, index) => {
                  const category = categoryOf(id);
                  const name = category ? tb(category.key) : null;
                  const question = tb(id);
                  return (
                    <tr key={id} data-pdf-block="" className="border-b border-rule align-top">
                      <td className="py-2.5 pr-3 tabular-nums text-ink-soft">{String(index + 1).padStart(2, '0')}</td>
                      <td className="py-2.5 pr-3 text-[12.5px] leading-snug">{name && <BiText main={name.main} sub={name.sub} />}</td>
                      <td className="py-2.5 pr-3 leading-snug">
                        <span className="font-semibold text-fail-deep">{id}</span> {question.main}
                        {question.sub && (
                          <span className="mt-0.5 block text-[12px] text-ink-soft" lang="zh-Hant-TW">
                            {question.sub}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 leading-snug">{checklistAnswers[id]?.remarks || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        ) : (
          <p data-pdf-block="" className="rounded-[3px] border border-pass/40 bg-pass-tint px-3 py-2 font-medium text-pass-deep">
            {tr('noFindingsItem')}
          </p>
        )}
      </ReportSection>

      {/* 改善行動計畫 */}
      <ReportSection no={4} title={heading('actionPlanSectionTitle')} {...sectionProps}>
        {summary.nonCompliant > 0 ? (
          <table className="w-full border-collapse">
            <thead>
              <tr data-pdf-block="" data-pdf-keep-next="" className="border-b-2 border-ink align-bottom text-[12px] text-ink-soft">
                <HeaderCell className="w-10">No.</HeaderCell>
                <HeaderCell k="findingItem" />
                <HeaderCell k="correctiveAction" className="w-[33%]" />
                <HeaderCell k="targetDate" className="w-[6.75rem]" />
                <HeaderCell k="actionStatus" className="w-[5.75rem] !pr-0" />
              </tr>
            </thead>
            <tbody>
              {summary.nonCompliantIds.map((id, index) => {
                const answer = checklistAnswers[id];
                const question = tb(id);
                return (
                  <tr key={id} data-pdf-block="" className="border-b border-rule align-top">
                    <td className="py-2.5 pr-3 tabular-nums text-ink-soft">{String(index + 1).padStart(2, '0')}</td>
                    <td className="py-2.5 pr-3 leading-snug">
                      <span className="font-semibold text-fail-deep">{id}</span> {question.main}
                      {question.sub && (
                        <span className="mt-0.5 block text-[12px] text-ink-soft" lang="zh-Hant-TW">
                          {question.sub}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 leading-snug">{answer?.correctiveAction || '—'}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{answer?.targetDate || '—'}</td>
                    <td className="py-2.5">
                      <span className="inline-block rounded-[3px] bg-mark-tint px-1.5 py-0.5 text-[11.5px] font-semibold leading-snug text-mark-deep">
                        {tr('statusPending')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p data-pdf-block="" className="rounded-[3px] border border-pass/40 bg-pass-tint px-3 py-2 font-medium text-pass-deep">
            {tr('noActionItem')}
          </p>
        )}
      </ReportSection>

      {/* 總結與簽名 */}
      <ReportSection no={5} title={heading('conclusionSectionTitle')} {...sectionProps}>
        <div data-pdf-block="" className="space-y-1.5">
          {conclusionLines(summary, (key, values) => tr(key, values)).map((line) => (
            <p key={line} className="text-[14.5px] font-medium leading-relaxed">
              {line}
            </p>
          ))}
          {!isZh &&
            conclusionLines(summary, (key, values) => tr(key, values, 'zh-TW')).map((line) => (
              <p key={line} className="text-[12.5px] text-ink-soft" lang="zh-Hant-TW">
                {line}
              </p>
            ))}
        </div>
        <div data-pdf-block="" className="mt-10 grid grid-cols-2 gap-12">
          {['signatureInspector', 'signatureManagement'].map((key) => {
            const label = tb(key);
            const date = tb('signatureDate');
            return (
              <div key={key}>
                <div className="h-16 border-b border-ink" />
                <div className="mt-2 flex items-start justify-between gap-4 text-[12px] leading-snug text-ink-soft">
                  <BiText main={label.main} sub={label.sub} />
                  <span className="flex w-[45%] shrink-0 items-end gap-2">
                    <BiText main={date.main} sub={date.sub} />
                    <span aria-hidden="true" className="mb-1 h-px flex-1 bg-ink-soft" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </ReportSection>

      {/* 附件：有照片時從新的一頁開始 */}
      <ReportSection no={6} title={heading('attachmentsSectionTitle')} breakBefore={photos.length > 0} {...sectionProps}>
        {photos.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-5">
            {photos.map((photo, index) => (
              <figure key={`${index}-${photo.length}`} data-pdf-block="">
                <div
                  role="img"
                  aria-label={tr('photoLabel', { n: index + 1 })}
                  className="aspect-[4/3] w-full rounded-[3px] border border-rule bg-desk bg-contain bg-center bg-no-repeat"
                  style={{ backgroundImage: `url("${photo}")` }}
                />
                <figcaption className="mt-1.5 text-[12px] text-ink-soft">{tr('photoLabel', { n: index + 1 })}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p data-pdf-block="" className="text-ink-soft">
            {tr('noAttachments')}
          </p>
        )}
      </ReportSection>
    </article>
  );
};

export default ReportPreview;
