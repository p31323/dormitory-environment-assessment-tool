import React from 'react';
import { translations, Translation } from '../constants/translations';
import { LanguageCode } from '../types';

export type Replacements = Record<string, string | number>;

/** 雙語文字：main 是選定的語言，sub 是中文（選繁體中文時為 null） */
export interface BilingualText {
  main: string;
  sub: string | null;
}

export const applyReplacements = (text: string, replacements?: Replacements): string => {
  if (!replacements) return text;
  return Object.keys(replacements).reduce(
    (result, placeholder) => result.replace(new RegExp(`\\{${placeholder}\\}`, 'g'), String(replacements[placeholder])),
    text
  );
};

/** 取單一語言的文字；缺字時依序退回英文、中文、key 本身 */
export const translate = (lang: LanguageCode, key: keyof Translation, replacements?: Replacements): string => {
  const text = translations[lang]?.[key] ?? translations.en[key] ?? translations['zh-TW'][key] ?? String(key);
  return applyReplacements(text, replacements);
};

export const createTranslator = (language: LanguageCode) => {
  /** 只要一種語言（預設為目前選的語言） */
  const tr = (key: keyof Translation, replacements?: Replacements, lang: LanguageCode = language): string =>
    translate(lang, key, replacements);

  /** 分開的雙語文字，給上下兩行的標籤使用 */
  const tb = (key: keyof Translation, replacements?: Replacements): BilingualText => {
    const main = translate(language, key, replacements);
    if (language === 'zh-TW') return { main, sub: null };
    const zh = translate('zh-TW', key, replacements);
    return { main, sub: zh === main ? null : zh };
  };

  /** 「選定語言 (中文)」的單行格式，用於 Excel 與純文字 */
  const t = (key: keyof Translation, replacements?: Replacements): string => {
    const { main, sub } = tb(key, replacements);
    return sub ? `${main} (${sub})` : main;
  };

  return { t, tr, tb };
};

export type Translator = ReturnType<typeof createTranslator>;

export interface LanguageContextValue extends Translator {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
}

export const LanguageContext = React.createContext<LanguageContextValue>({
  language: 'zh-TW',
  setLanguage: () => {},
  ...createTranslator('zh-TW'),
});
