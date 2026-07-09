import { drawAvidLogo, drawCenteredText, drawLabeledBox, newDoc, LABEL_W, LABEL_H, BLACK, WHITE } from "./common";

export interface Label2Line {
  size: string;
  qty: string;
}

export interface Label2Data {
  po: string;
  date: string;
  boxNum: string;
  boxTotal: string;
  lines: Label2Line[]; // up to 6
}

/**
 * Multi-size box label. Layout matches Avid Box Label 2 (1).pdf:
 *   Top row: AVID logo, PO#, DATE
 *   Middle: 3 rows × 2 columns of SIZE/QTY pairs (6 total)
 *   Bottom black banner: BOX # / OF
 */
export async function renderLabel2(data: Label2Data): Promise<Uint8Array> {
  const { doc, page, fonts, logo } = await newDoc();

  const M = 10;
  const bannerH = 34;

  // === Top header row ===
  const headerH = 44;
  const headerY = LABEL_H - M - headerH;
  const logoW = 68;
  const logoH = headerH;
  drawAvidLogo(page, logo, M, headerY, logoW, logoH);

  const remainingW = LABEL_W - M * 2 - logoW - 10;
  const poW = remainingW * 0.55;
  const dateW = remainingW * 0.4;
  const poX = M + logoW + 10;
  const dateX = poX + poW + (remainingW - poW - dateW);

  drawLabeledBox(page, fonts, {
    x: poX,
    y: headerY,
    w: poW,
    h: headerH,
    label: "PO #:",
    value: data.po,
    labelSize: 10,
    valueSize: 18,
  });
  drawLabeledBox(page, fonts, {
    x: dateX,
    y: headerY,
    w: dateW,
    h: headerH,
    label: "DATE:",
    value: data.date,
    labelSize: 10,
    valueSize: 18,
  });

  // === 6 SIZE/QTY cells ===
  const gridTop = headerY - 8;
  const gridBottom = M + bannerH + 6;
  const gridH = gridTop - gridBottom;
  const rowH = gridH / 3;
  const colW = (LABEL_W - M * 2) / 2;
  const sizeCellW = colW * 0.72;
  const qtyCellW = colW * 0.28;

  for (let i = 0; i < 6; i++) {
    const r = Math.floor(i / 2);
    const c = i % 2;
    const cellY = gridTop - rowH * (r + 1) + 4;
    const cellH = rowH - 6;
    const cellX = M + c * colW;
    const line = data.lines[i] || { size: "", qty: "" };

    drawLabeledBox(page, fonts, {
      x: cellX,
      y: cellY,
      w: sizeCellW - 3,
      h: cellH,
      label: "SIZE",
      value: line.size,
      labelSize: 8,
      valueSize: 22,
    });
    drawLabeledBox(page, fonts, {
      x: cellX + sizeCellW,
      y: cellY,
      w: qtyCellW - 3,
      h: cellH,
      label: "QTY",
      value: line.qty,
      labelSize: 8,
      valueSize: 22,
    });
  }

  // === Bottom banner ===
  const banY = M;
  page.drawRectangle({ x: M, y: banY, width: LABEL_W - M * 2, height: bannerH, color: BLACK });

  const centerCX = LABEL_W / 2;
  const boxW = 44;
  const boxH = bannerH - 10;
  const boxY = banY + 5;
  const gap = 8;
  const numX = centerCX - boxW - 20 - gap;
  const ofX = centerCX + 20 + gap;

  drawCenteredText(page, fonts.bold, "BOX #", numX - 25, banY + bannerH / 2, 11, WHITE);
  page.drawRectangle({ x: numX, y: boxY, width: boxW, height: boxH, color: WHITE });
  if (data.boxNum) drawCenteredText(page, fonts.bold, data.boxNum, numX + boxW / 2, boxY + boxH / 2, 14, BLACK);

  drawCenteredText(page, fonts.bold, "OF", centerCX, banY + bannerH / 2, 11, WHITE);

  page.drawRectangle({ x: ofX, y: boxY, width: boxW, height: boxH, color: WHITE });
  if (data.boxTotal) drawCenteredText(page, fonts.bold, data.boxTotal, ofX + boxW / 2, boxY + boxH / 2, 14, BLACK);

  return await doc.save();
}
