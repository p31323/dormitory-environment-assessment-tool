import React, { useContext } from 'react';
import { LanguageContext, Replacements } from '../contexts/LanguageContext';

interface BiTextProps {
  main: string;
  sub?: string | null;
  /** 同一行顯示（標籤、按鈕）；預設上下兩行 */
  inline?: boolean;
  className?: string;
  subClassName?: string;
  subLang?: string;
}

/** 雙語文字：選定的語言在前，中文（或報告中的英文）在後、字較小 */
export const BiText: React.FC<BiTextProps> = ({ main, sub, inline = false, className = '', subClassName = '', subLang = 'zh-Hant-TW' }) => (
  <span className={[inline ? 'bi-inline' : 'bi', className].filter(Boolean).join(' ')}>
    <span className="bi-main">{main}</span>
    {sub ? (
      <span className={['bi-sub', subClassName].filter(Boolean).join(' ')} lang={subLang}>
        {sub}
      </span>
    ) : null}
  </span>
);

interface BiProps extends Omit<BiTextProps, 'main' | 'sub'> {
  /** 翻譯 key */
  k: string;
  values?: Replacements;
}

/** 依翻譯 key 顯示雙語文字；選繁體中文時只顯示中文 */
const Bi: React.FC<BiProps> = ({ k, values, ...rest }) => {
  const { tb } = useContext(LanguageContext);
  const { main, sub } = tb(k, values);
  return <BiText main={main} sub={sub} {...rest} />;
};

export default Bi;
