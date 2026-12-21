import React, { useLayoutEffect, useRef, useState } from 'react';
import { PAPER_WIDTH_PX } from '../utils/pdf';

/**
 * 以真實 A4 寬度（794px）排版報告，螢幕較窄時等比例縮小顯示。
 * 這樣手機、平板、電腦看到的版面都和 PDF 一模一樣。
 */
const ScaledPaper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const measureRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [paperHeight, setPaperHeight] = useState(0);

  useLayoutEffect(() => {
    const measure = measureRef.current;
    const paper = paperRef.current;
    if (!measure || !paper) return;

    const update = () => {
      setScale(Math.min(1, measure.clientWidth / PAPER_WIDTH_PX));
      setPaperHeight(paper.offsetHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(measure);
    observer.observe(paper);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={measureRef} className="w-full">
      <div
        className="paper-frame mx-auto overflow-hidden bg-white shadow-paper"
        style={{ width: PAPER_WIDTH_PX * scale, height: paperHeight ? paperHeight * scale : undefined }}
      >
        <div
          ref={paperRef}
          id="report-paper-scaler"
          className="paper-scaler origin-top-left"
          style={{ width: PAPER_WIDTH_PX, transform: scale < 1 ? `scale(${scale})` : undefined }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default ScaledPaper;
