export type LanguageCode = 'zh-TW' | 'en' | 'vi' | 'id' | 'th' | 'ms';

export interface ReportInfo {
  reportNo?: string;
  checkDate: string;
  inspector: string;
  dormitoryName: string;
  dormitoryManagement: string;
}

export type ChecklistStatus = 'Y' | 'N' | null;

export interface ChecklistItemAnswer {
  status: ChecklistStatus;
  remarks: string;
  correctiveAction: string;
  targetDate: string;
  actionStatus: string;
}

export type ChecklistAnswers = Record<string, ChecklistItemAnswer>;

export type ValidationErrors = Record<string, boolean>;

export interface GeneratedReport {
  reportInfo: ReportInfo;
  checklistAnswers: ChecklistAnswers;
  photos: string[];
}

/** 產生報告前的檢查結果；target 是要捲動過去的元素 id */
export interface ValidationIssue {
  target: string;
  label: string;
  code?: string;
}

export interface ValidationResult {
  /** 必填欄位沒填，不能產生報告 */
  errors: ValidationIssue[];
  /** 還沒勾選的檢查項目（可以先產生報告） */
  unanswered: ValidationIssue[];
  /** 選了「不符合」但沒填改善措施或日期（可以先產生報告） */
  missingActions: ValidationIssue[];
}

export interface BackupData {
  reportInfo: ReportInfo;
  checklistAnswers: ChecklistAnswers;
  photos: string[];
}
