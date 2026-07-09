import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";

/** 4×6" thermal label, landscape (matches source template orientation). */
export const LABEL_W = 6 * 72; // 432 pt
export const LABEL_H = 4 * 72; // 288 pt

export const BLACK = rgb(0, 0, 0);
export const WHITE = rgb(1, 1, 1);

export interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
}

export async function newDoc(): Promise<{ doc: PDFDocument; page: PDFPage; fonts: Fonts }> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([LABEL_W, LABEL_H]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  return { doc, page, fonts: { regular, bold } };
}

/**
 * Draw the AVID APPAREL logo mark — black rectangle with white text stacked
 * "AVID" over "APPAREL". Not the real vector logo; a passable substitute.
 */
export function drawAvidLogo(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  page.drawRectangle({ x, y, width: w, height: h, color: BLACK });
  const avidSize = h * 0.55;
  const apparelSize = h * 0.18;
  const avidText = "AVID";
  const apparelText = "APPAREL";
  const avidWidth = fonts.bold.widthOfTextAtSize(avidText, avidSize);
  const apparelWidth = fonts.bold.widthOfTextAtSize(apparelText, apparelSize);
  page.drawText(avidText, {
    x: x + (w - avidWidth) / 2,
    y: y + h * 0.35,
    size: avidSize,
    font: fonts.bold,
    color: WHITE,
  });
  page.drawText(apparelText, {
    x: x + (w - apparelWidth) / 2,
    y: y + h * 0.12,
    size: apparelSize,
    font: fonts.bold,
    color: WHITE,
  });
}

export function drawLabeledBox(
  page: PDFPage,
  fonts: Fonts,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    value: string;
    labelSize?: number;
    valueSize?: number;
    labelBold?: boolean;
    borderWidth?: number;
  },
) {
  const {
    x,
    y,
    w,
    h,
    label,
    value,
    labelSize = 9,
    valueSize = 14,
    labelBold = true,
    borderWidth = 1.5,
  } = opts;
  const labelFont = labelBold ? fonts.bold : fonts.regular;
  page.drawRectangle({ x, y, width: w, height: h, borderColor: BLACK, borderWidth });
  if (label) {
    page.drawText(label, {
      x: x + 6,
      y: y + h - labelSize - 4,
      size: labelSize,
      font: labelFont,
      color: BLACK,
    });
  }
  if (value) {
    const valueWidth = fonts.bold.widthOfTextAtSize(value, valueSize);
    const maxWidth = w - 12;
    let size = valueSize;
    if (valueWidth > maxWidth) size = (valueSize * maxWidth) / valueWidth;
    page.drawText(value, {
      x: x + 6,
      y: y + 6,
      size,
      font: fonts.bold,
      color: BLACK,
    });
  }
}

export function drawCenteredText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  cx: number,
  cy: number,
  size: number,
  color = BLACK,
) {
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: cx - w / 2, y: cy - size / 2, size, font, color });
}
