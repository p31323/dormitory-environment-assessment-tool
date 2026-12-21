import { checklistData, ChecklistCategory } from '../constants/checklistData';
import { ChecklistAnswers, ChecklistItemAnswer } from '../types';

/** 所有檢查項目（依類別順序攤平） */
export const allItems = checklistData.flatMap((category) => category.items);

export const TOTAL_ITEMS = allItems.length;

/** 類別代號（A、B、C…）取自第一個項目的編號 */
export const categoryLetter = (category: ChecklistCategory): string => category.items[0]?.id.charAt(0) ?? '';

export const createInitialAnswer = (): ChecklistItemAnswer => ({
  status: null,
  remarks: '',
  correctiveAction: '',
  targetDate: '',
  actionStatus: 'pending',
});

export const createInitialAnswers = (): ChecklistAnswers =>
  Object.fromEntries(allItems.map((item) => [item.id, createInitialAnswer()]));

/** 以預設值補齊舊資料或匯入的備份，只保留現有項目 */
export const mergeAnswers = (saved?: Partial<Record<string, Partial<ChecklistItemAnswer>>> | null): ChecklistAnswers => {
  const merged = createInitialAnswers();
  if (!saved || typeof saved !== 'object') return merged;
  for (const id of Object.keys(merged)) {
    const value = saved[id];
    if (value && typeof value === 'object') {
      merged[id] = {
        ...merged[id],
        ...value,
        status: value.status === 'Y' || value.status === 'N' ? value.status : null,
      };
    }
  }
  return merged;
};

export interface ChecklistSummary {
  total: number;
  answered: number;
  compliant: number;
  nonCompliant: number;
  unchecked: number;
  nonCompliantIds: string[];
  uncheckedIds: string[];
}

export const summarize = (answers: ChecklistAnswers): ChecklistSummary => {
  const nonCompliantIds: string[] = [];
  const uncheckedIds: string[] = [];
  let compliant = 0;
  for (const { id } of allItems) {
    const status = answers[id]?.status;
    if (status === 'Y') compliant += 1;
    else if (status === 'N') nonCompliantIds.push(id);
    else uncheckedIds.push(id);
  }
  return {
    total: TOTAL_ITEMS,
    answered: TOTAL_ITEMS - uncheckedIds.length,
    compliant,
    nonCompliant: nonCompliantIds.length,
    unchecked: uncheckedIds.length,
    nonCompliantIds,
    uncheckedIds,
  };
};

export type Verdict = 'pass' | 'fail' | 'incomplete';

export const verdictOf = (summary: ChecklistSummary): Verdict =>
  summary.nonCompliant > 0 ? 'fail' : summary.unchecked > 0 ? 'incomplete' : 'pass';

/** 總結文字（報告與 Excel 共用）；translate 可以是單語或雙語的翻譯函式 */
export const conclusionLines = (
  summary: ChecklistSummary,
  translate: (key: string, replacements?: Record<string, string | number>) => string
): string[] => {
  const lines: string[] = [];
  if (summary.nonCompliant > 0) {
    lines.push(translate('conclusionTextNonCompliant', { count: summary.nonCompliant }));
  } else if (summary.unchecked === 0) {
    lines.push(translate('conclusionTextCompliant'));
  }
  if (summary.unchecked > 0) {
    lines.push(translate('conclusionTextIncomplete', { count: summary.unchecked }));
  }
  return lines;
};

/** 以使用者當地時間取今天的日期（YYYY-MM-DD）。toISOString() 是 UTC，台灣早上 8 點前會變成前一天。 */
export const todayISO = (): string => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

/** 移除 Windows 檔名不允許的字元 */
export const safeFileName = (value: string, fallback = 'dorm'): string =>
  value.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() || fallback;

export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 立刻釋放會讓部分瀏覽器（Safari、Firefox）取消下載
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
};
