import React, { useContext } from 'react';
import { FaGlobeAsia } from 'react-icons/fa';
import { supportedLanguages } from '../constants/translations';
import { LanguageContext } from '../contexts/LanguageContext';
import { LanguageCode } from '../types';

const LanguageSelector: React.FC = () => {
  const { language, setLanguage, tr } = useContext(LanguageContext);

  return (
    <label className="relative block">
      <span className="sr-only">{tr('language')}</span>
      <FaGlobeAsia aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as LanguageCode)}
        className="field w-auto max-w-[9.5rem] cursor-pointer truncate py-2 pl-9 text-[15px] font-medium sm:max-w-[13.5rem]"
      >
        {supportedLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.code === 'zh-TW' ? lang.name : `${lang.name}（${lang.zhName}）`}
          </option>
        ))}
      </select>
    </label>
  );
};

export default LanguageSelector;
