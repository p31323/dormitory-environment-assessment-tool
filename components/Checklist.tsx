import React, { useCallback, useContext } from 'react';
import { checklistData } from '../constants/checklistData';
import { LanguageContext } from '../contexts/LanguageContext';
import { ChecklistAnswers, ValidationErrors } from '../types';
import { categoryLetter } from '../utils/report';
import Bi from './Bi';
import ChecklistItem, { AnswerField } from './ChecklistItem';

interface ChecklistProps {
  checklistAnswers: ChecklistAnswers;
  setChecklistAnswers: React.Dispatch<React.SetStateAction<ChecklistAnswers>>;
  validationErrors: ValidationErrors;
}

const Checklist: React.FC<ChecklistProps> = ({ checklistAnswers, setChecklistAnswers, validationErrors }) => {
  const { tr } = useContext(LanguageContext);

  const handleAnswerChange = useCallback(
    (itemId: string, field: AnswerField, value: string) => {
      setChecklistAnswers((prev) => ({
        ...prev,
        [itemId]: { ...prev[itemId], [field]: value },
      }));
    },
    [setChecklistAnswers]
  );

  return (
    <div className="space-y-8">
      {checklistData.map((category) => {
        const answered = category.items.filter((item) => checklistAnswers[item.id]?.status).length;
        const failures = category.items.filter((item) => checklistAnswers[item.id]?.status === 'N').length;

        return (
          <div key={category.key} id={`category-${category.key}`}>
            {/* 捲動時類別標題固定在畫面上方 */}
            <div className="sticky top-0 z-10 -mx-4 flex items-center gap-3 border-b-2 border-ink bg-white px-4 py-2.5 sm:mx-0 sm:px-0">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[5px] bg-ink text-sm font-semibold text-white">
                {categoryLetter(category)}
              </span>
              <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug">
                <Bi k={category.key} inline />
              </h3>
              {failures > 0 && <span className="chip chip-fail shrink-0">{tr('findingsCount', { count: failures })}</span>}
              <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                {answered}/{category.items.length}
              </span>
            </div>

            <div>
              {category.items.map((item) => (
                <ChecklistItem
                  key={item.id}
                  itemData={item}
                  answer={checklistAnswers[item.id]}
                  onAnswerChange={handleAnswerChange}
                  invalidStatus={Boolean(validationErrors[item.id])}
                  invalidAction={Boolean(validationErrors[`${item.id}-correctiveAction`])}
                  invalidDate={Boolean(validationErrors[`${item.id}-targetDate`])}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Checklist;
