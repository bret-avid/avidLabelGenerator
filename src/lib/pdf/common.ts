import fs from "fs";
import path from "path";
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from "pdf-lib";

/** 4×6" thermal label, landscape (matches source template orientation). */
export const LABEL_W = 6 * 72; // 432 pt
export const LABEL_H = 4 * 72; // 288 pt

export const BLACK = rgb(0, 0, 0);
export const WHITE = rgb(1, 1, 1);

// Read once at module load so Next.js file-tracing bundles the asset for Vercel.
const LOGO_PATH = path.join(process.cwd(), "src/assets/avid-logo.png");
const LOGO_BYTES: Buffer = fs.readFileSync(LOGO_PATH);

export interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
}

export interface DocCtx {
  doc: PDFDocument;
  page: PDFPage;
  fonts: Fonts;
  logo: PDFImage;
}

export async function newDoc(): Promise<DocCtx> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([LABEL_W, LABEL_H]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await doc.embedPng(LOGO_BYTES);
  return { doc, page, fonts: { regular, bold }, logo };
}

/**
 * Draw the AVID wordmark scaled to fit inside the given box while preserving
 * aspect ratio. Centered within the slot.
 */
export function drawAvidLogo(
  page: PDFPage,
  logo: PDFImage,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const aspect = logo.width / logo.height;
  let drawW = w;
  let drawH = w / aspect;
  if (drawH > h) {
    drawH = h;
    drawW = h * aspect;
  }
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  page.drawImage(logo, { x: dx, y: dy, width: drawW, height: drawH });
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
