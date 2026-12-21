import { checklistData } from '../constants/checklistData';
import type { Translator } from '../contexts/LanguageContext';
import { ChecklistStatus, GeneratedReport } from '../types';
import { conclusionLines, summarize } from './report';

/** 產生 Excel 報告；xlsx 套件在這裡才載入 */
export const createReportWorkbook = async (report: GeneratedReport, { t }: Pick<Translator, 't'>): Promise<Blob> => {
  const XLSX = await import('xlsx');
  const { reportInfo: info, checklistAnswers: answers } = report;
  const summary = summarize(answers);
  const statusText = (status: ChecklistStatus | undefined) =>
    status === 'Y' ? t('yes') : status === 'N' ? t('no') : t('statusUnchecked');

  const workbook = XLSX.utils.book_new();

  const summaryRows: (string | number)[][] = [
    [t('reportTemplateTitle')],
    [],
    [t('reportNo'), info.reportNo ?? ''],
    [t('checkDate'), info.checkDate],
    [t('inspector'), info.inspector],
    [t('dormitoryName'), info.dormitoryName],
    [t('dormitoryManagement'), info.dormitoryManagement],
    [],
    [t('summaryTotal'), summary.total],
    [t('yes'), summary.compliant],
    [t('no'), summary.nonCompliant],
    [t('statusUnchecked'), summary.unchecked],
    [],
    [t('conclusionSectionTitle')],
    ...conclusionLines(summary, t).map((line) => [line]),
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 36 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

  const checklistRows: string[][] = [[t('item'), t('category'), t('status'), t('remarks')]];
  checklistData.forEach((category) => {
    category.items.forEach((item) => {
      const answer = answers[item.id];
      checklistRows.push([`${item.id}: ${t(item.id)}`, t(category.key), statusText(answer?.status), answer?.remarks ?? '']);
    });
  });
  const checklistSheet = XLSX.utils.aoa_to_sheet(checklistRows);
  checklistSheet['!cols'] = [{ wch: 72 }, { wch: 30 }, { wch: 24 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(workbook, checklistSheet, 'Full Checklist');

  const actionRows: string[][] = [[t('item'), t('findingItem'), t('correctiveAction'), t('targetDate'), t('actionStatus')]];
  if (summary.nonCompliantIds.length > 0) {
    summary.nonCompliantIds.forEach((id) => {
      const answer = answers[id];
      actionRows.push([id, t(id), answer?.correctiveAction ?? '', answer?.targetDate ?? '', t('statusPending')]);
    });
  } else {
    actionRows.push([t('noFindingsItem'), 'N/A', 'N/A', 'N/A', 'N/A']);
  }
  const actionSheet = XLSX.utils.aoa_to_sheet(actionRows);
  actionSheet['!cols'] = [{ wch: 8 }, { wch: 64 }, { wch: 52 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(workbook, actionSheet, 'Action Plan');

  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
