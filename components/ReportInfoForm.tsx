import React, { useContext } from 'react';
import { LanguageContext } from '../contexts/LanguageContext';
import { ReportInfo, ValidationErrors } from '../types';
import Bi from './Bi';

interface ReportInfoFormProps {
  reportInfo: ReportInfo;
  setReportInfo: React.Dispatch<React.SetStateAction<ReportInfo>>;
  validationErrors: ValidationErrors;
}

const dormitoryOptions = ['移工宿舍1(臨江路)', '移工宿舍2(中山路二段)', '移工宿舍3(苑裡山柑)'];

const FieldLabel: React.FC<{ htmlFor: string; labelKey: string; required?: boolean }> = ({ htmlFor, labelKey, required }) => {
  const { tr } = useContext(LanguageContext);
  return (
    <label htmlFor={htmlFor} className="label flex flex-wrap items-baseline gap-x-2">
      <Bi k={labelKey} inline />
      {required && <span className="text-xs font-semibold text-mark-deep">{tr('required')}</span>}
    </label>
  );
};

const ReportInfoForm: React.FC<ReportInfoFormProps> = ({ reportInfo, setReportInfo, validationErrors }) => {
  const { tr } = useContext(LanguageContext);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setReportInfo((prev) => ({ ...prev, [name]: value }));
  };

  // 匯入的舊資料若不在選單內，仍要顯示出來
  const options =
    reportInfo.dormitoryName && !dormitoryOptions.includes(reportInfo.dormitoryName)
      ? [...dormitoryOptions, reportInfo.dormitoryName]
      : dormitoryOptions;

  return (
    <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
      <div>
        <FieldLabel htmlFor="checkDate" labelKey="checkDate" />
        <input type="date" id="checkDate" name="checkDate" value={reportInfo.checkDate} onChange={handleChange} className="field tabular-nums" />
      </div>

      <div>
        <FieldLabel htmlFor="inspector" labelKey="inspector" required />
        <input
          type="text"
          id="inspector"
          name="inspector"
          value={reportInfo.inspector}
          onChange={handleChange}
          placeholder={tr('inspectorPlaceholder')}
          autoComplete="name"
          aria-required="true"
          aria-invalid={validationErrors.inspector || undefined}
          className="field"
        />
      </div>

      <div>
        <FieldLabel htmlFor="dormitoryName" labelKey="dormitoryName" required />
        <select
          id="dormitoryName"
          name="dormitoryName"
          value={reportInfo.dormitoryName}
          onChange={handleChange}
          aria-required="true"
          aria-invalid={validationErrors.dormitoryName || undefined}
          className="field"
        >
          <option value="">{tr('selectDormitory')}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div>
        <FieldLabel htmlFor="dormitoryManagement" labelKey="dormitoryManagement" />
        <input
          type="text"
          id="dormitoryManagement"
          name="dormitoryManagement"
          value={reportInfo.dormitoryManagement}
          onChange={handleChange}
          placeholder={tr('managementPlaceholder')}
          className="field"
        />
      </div>
    </div>
  );
};

export default ReportInfoForm;
