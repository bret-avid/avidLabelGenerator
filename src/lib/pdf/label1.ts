import { drawAvidLogo, drawCenteredText, drawLabeledBox, newDoc, LABEL_W, LABEL_H, BLACK, WHITE } from "./common";

export interface Label1Data {
  avidPo: string;
  soNumber: string;
  cusPo: string;
  style: string;
  colour: string;
  size: string;
  qty: string;
  boxNum: string;
  boxTotal: string;
  qc: string;
  date: string;
}

/**
 * Single-size box label. Layout matches Avid Box Label (1).pdf:
 *   Top-left: AVID logo mark
 *   Top-right: header fields (AVID PO/SO#, CUS PO#, STYLE, COLOUR)
 *   Middle: SIZE / QTY row
 *   Bottom black banner: BOX # / OF / QC / DATE
 */
export async function renderLabel1(data: Label1Data): Promise<Uint8Array> {
  const { doc, page, fonts, logo } = await newDoc();

  const M = 12; // outer margin
  const bannerH = 40;
  const contentBottom = M + bannerH + 6;
  const contentTop = LABEL_H - M;

  // === Logo ===
  const logoW = LABEL_W * 0.32;
  const logoH = (contentTop - contentBottom) * 0.55;
  const logoX = M;
  const logoY = contentTop - logoH;
  drawAvidLogo(page, logo, logoX, logoY, logoW, logoH);

  // === Header fields (right of logo) ===
  const headerX = logoX + logoW + 10;
  const headerW = LABEL_W - headerX - M;
  const rowH = (contentTop - contentBottom - 60) / 4;
  const labelColW = 90;
  const valueColW = headerW - labelColW;

  const headers = [
    { label: "AVID PO # / SO#:", value: `${data.avidPo}${data.soNumber ? " / " + data.soNumber : ""}` },
    { label: "CUS. PO# :", value: data.cusPo },
    { label: "STYLE:", value: data.style },
    { label: "COLOUR:", value: data.colour },
  ];

  headers.forEach((h, i) => {
    const y = contentTop - rowH * (i + 1);
    page.drawText(h.label, {
      x: headerX,
      y: y + rowH / 2 - 4,
      size: 10,
      font: fonts.bold,
      color: BLACK,
    });
    // Value line
    page.drawText(h.value || "", {
      x: headerX + labelColW,
      y: y + rowH / 2 - 4,
      size: 12,
      font: fonts.bold,
      color: BLACK,
      maxWidth: valueColW,
    });
    // Underline
    page.drawLine({
      start: { x: headerX + labelColW, y: y + rowH / 2 - 6 },
      end: { x: headerX + headerW, y: y + rowH / 2 - 6 },
      thickness: 0.8,
      color: BLACK,
    });
  });

  // === Middle divider dotted line ===
  const dividerY = contentBottom + 68;
  const dashLen = 3;
  const gap = 3;
  for (let x = M; x < LABEL_W - M; x += dashLen + gap) {
    page.drawRectangle({ x, y: dividerY, width: dashLen, height: 0.8, color: BLACK });
  }

  // === SIZE / QTY row ===
  const rowY = contentBottom + 40;
  const halfW = (LABEL_W - M * 2) / 2;
  const sizeCX = M + halfW / 2;
  const qtyCX = M + halfW + halfW / 2;

  drawCenteredText(page, fonts.bold, data.size || "", sizeCX, rowY + 18, 22);
  drawCenteredText(page, fonts.bold, data.qty || "", qtyCX, rowY + 18, 22);
  drawCenteredText(page, fonts.bold, "SIZE", sizeCX, rowY - 6, 12);
  drawCenteredText(page, fonts.bold, "QTY", qtyCX, rowY - 6, 12);

  // Vertical dotted line between SIZE and QTY
  const dividerX = M + halfW;
  for (let y = contentBottom + 6; y < dividerY; y += dashLen + gap) {
    page.drawRectangle({ x: dividerX, y, width: 0.8, height: dashLen, color: BLACK });
  }

  // === Bottom banner ===
  const banY = M;
  const banW = LABEL_W - M * 2;
  page.drawRectangle({ x: M, y: banY, width: banW, height: bannerH, color: BLACK });

  const boxH = bannerH - 12;
  const boxY = banY + 6;
  const drawWhiteBox = (cx: number, value: string, width: number) => {
    const x = cx - width / 2;
    page.drawRectangle({ x, y: boxY, width, height: boxH, color: WHITE });
    if (!value) return;
    let size = 14;
    const w = fonts.bold.widthOfTextAtSize(value, size);
    const maxW = width - 6;
    if (w > maxW) size = (size * maxW) / w;
    drawCenteredText(page, fonts.bold, value, cx, boxY + boxH / 2, size, BLACK);
  };

  // Layout: [BOX # ▢ OF ▢] .... [QC ▢ DATE ▢]
  // Split banner into two halves; each half has label-box-label-box.
  const halfBan = banW / 2;
  const labelPad = 8;
  const gapLabelBox = 4;
  const smallBoxW = 34;
  const dateBoxW = 62;

  // Left half — BOX #, OF
  const leftStart = M + 12;
  let cursor = leftStart;
  drawCenteredText(page, fonts.bold, "BOX #", cursor + 18, banY + bannerH / 2, 11, WHITE);
  cursor += 36 + gapLabelBox;
  drawWhiteBox(cursor + smallBoxW / 2, data.boxNum, smallBoxW);
  cursor += smallBoxW + labelPad;
  drawCenteredText(page, fonts.bold, "OF", cursor + 10, banY + bannerH / 2, 11, WHITE);
  cursor += 20 + gapLabelBox;
  drawWhiteBox(cursor + smallBoxW / 2, data.boxTotal, smallBoxW);

  // Right half — QC, DATE
  cursor = M + halfBan + 12;
  drawCenteredText(page, fonts.bold, "QC", cursor + 10, banY + bannerH / 2, 11, WHITE);
  cursor += 20 + gapLabelBox;
  drawWhiteBox(cursor + smallBoxW / 2, data.qc, smallBoxW);
  cursor += smallBoxW + labelPad;
  drawCenteredText(page, fonts.bold, "DATE", cursor + 16, banY + bannerH / 2, 11, WHITE);
  cursor += 32 + gapLabelBox;
  drawWhiteBox(cursor + dateBoxW / 2, data.date, dateBoxW);

  return await doc.save();
}
