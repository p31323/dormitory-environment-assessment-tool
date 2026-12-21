/** A4 寬度 210mm 在 96 dpi 下的像素；報告預覽固定用這個寬度排版，所以畫面上看到的就是 PDF 的樣子。 */
export const PAPER_WIDTH_PX = 794;

const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
/** 第一頁直接使用紙張本身的上留白 */
const FIRST_PAGE_TOP_MM = 0;
const PAGE_TOP_MM = 14;
const PAGE_BOTTOM_MM = 14;
/** 標題下方至少要跟著這麼多內容，否則整個標題移到下一頁 */
const KEEP_WITH_NEXT_PX = 110;
/** iOS Safari 的 canvas 上限約 1,670 萬像素，留一點餘裕 */
const MAX_CANVAS_PIXELS = 15_000_000;

export interface Span {
  top: number;
  bottom: number;
}

/**
 * 找出每一頁的切點（CSS 像素），讓表格列、段落、照片不會被從中間切開。
 * - blocks：不可切開的區塊（data-pdf-block）
 * - keepWithNext：標題（data-pdf-keep-next），不能孤零零留在頁尾
 * - forcedBreaks：一定要從新頁開始的位置（data-pdf-break-before）
 */
export const computePageCuts = (
  total: number,
  capacityFor: (pageIndex: number) => number,
  blocks: Span[],
  keepWithNext: Span[],
  forcedBreaks: number[]
): number[] => {
  const EPS = 0.5;
  const cuts = [0];
  let start = 0;
  let page = 0;

  while (total - start > EPS && page < 500) {
    const capacity = capacityFor(page);
    let cut = Math.min(start + capacity, total);

    const forced = forcedBreaks.filter((y) => y > start + EPS && y < cut - EPS).sort((a, b) => a - b)[0];
    if (forced !== undefined) {
      cut = forced;
    } else if (cut < total) {
      let moved = true;
      while (moved) {
        moved = false;
        for (const block of blocks) {
          const fits = block.bottom - block.top <= capacity;
          if (fits && block.top > start + EPS && block.top < cut - EPS && block.bottom > cut + EPS) {
            cut = block.top;
            moved = true;
          }
        }
        for (const heading of keepWithNext) {
          if (heading.top > start + EPS && heading.bottom <= cut + EPS && cut - heading.bottom < KEEP_WITH_NEXT_PX) {
            cut = heading.top;
            moved = true;
          }
        }
      }
      // 真的避不開（例如單一區塊比一整頁還高）就直接切
      if (cut - start < 40) cut = Math.min(start + capacity, total);
    }

    cuts.push(cut);
    start = cut;
    page += 1;
  }
  return cuts;
};

/**
 * 把畫面上的報告（#full-report-container）轉成 A4 PDF。
 * html2canvas 與 jsPDF 在這裡才載入，平常開網頁不用下載。
 */
export const createReportPdf = async (paper: HTMLElement, footerLabel: string): Promise<Blob> => {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  if (document.fonts?.ready) await document.fonts.ready;

  const liveHeight = paper.offsetHeight;
  const scale = Math.max(1, Math.min(2, Math.sqrt(MAX_CANVAS_PIXELS / (PAPER_WIDTH_PX * Math.max(liveHeight, 1)))));
  const layout = { total: 0, blocks: [] as Span[], keep: [] as Span[], forced: [] as number[] };

  const canvas = await html2canvas(paper, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    scrollX: 0,
    scrollY: 0,
    windowWidth: 1280,
    onclone: (doc, element) => {
      // 把報告搬到複製文件的最上方：不受預覽縮放與頁面捲動位置影響
      const holder = doc.createElement('div');
      holder.style.cssText = `position:absolute;left:0;top:0;width:${PAPER_WIDTH_PX}px;background:#ffffff;`;
      doc.body.appendChild(holder);
      holder.appendChild(element);
      const root = doc.getElementById('root');
      if (root) root.style.display = 'none';
      element.style.boxShadow = 'none';

      const base = element.getBoundingClientRect();
      const span = (node: Element): Span => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top - base.top, bottom: rect.bottom - base.top };
      };
      layout.total = base.height;
      layout.blocks = Array.from(element.querySelectorAll('[data-pdf-block]')).map(span);
      layout.keep = Array.from(element.querySelectorAll('[data-pdf-keep-next]')).map(span);
      layout.forced = Array.from(element.querySelectorAll('[data-pdf-break-before]')).map((node) => span(node).top);
    },
  });

  const pxPerMm = PAPER_WIDTH_PX / PAGE_WIDTH_MM;
  const capacityFor = (pageIndex: number) =>
    (PAGE_HEIGHT_MM - (pageIndex === 0 ? FIRST_PAGE_TOP_MM : PAGE_TOP_MM) - PAGE_BOTTOM_MM) * pxPerMm;
  const total = layout.total || liveHeight;
  const cuts = computePageCuts(total, capacityFor, layout.blocks, layout.keep, layout.forced);
  const ratio = canvas.width / PAPER_WIDTH_PX;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageCount = cuts.length - 1;

  for (let index = 0; index < pageCount; index += 1) {
    const sourceY = Math.round(cuts[index] * ratio);
    const sourceHeight = Math.min(canvas.height - sourceY, Math.round((cuts[index + 1] - cuts[index]) * ratio));
    if (sourceHeight <= 0) continue;

    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sourceHeight;
    const context = slice.getContext('2d');
    if (!context) throw new Error('Canvas is not available');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, slice.width, slice.height);
    context.drawImage(canvas, 0, sourceY, canvas.width, sourceHeight, 0, 0, canvas.width, sourceHeight);

    if (index > 0) pdf.addPage();
    const top = index === 0 ? FIRST_PAGE_TOP_MM : PAGE_TOP_MM;
    pdf.addImage(slice.toDataURL('image/jpeg', 0.9), 'JPEG', 0, top, PAGE_WIDTH_MM, sourceHeight / ratio / pxPerMm, undefined, 'FAST');

    // 頁尾：報告編號與頁碼（jsPDF 內建字型只支援英數字）
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(107, 119, 133);
    pdf.text(footerLabel, 14.8, PAGE_HEIGHT_MM - 7);
    pdf.text(`${index + 1} / ${pageCount}`, PAGE_WIDTH_MM - 14.8, PAGE_HEIGHT_MM - 7, { align: 'right' });
  }

  return pdf.output('blob');
};
