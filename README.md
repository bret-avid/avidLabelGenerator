# boxLabelEngine

Generates print-ready box labels for Avid Apparel. Web app deploys to Vercel.

## What it does

User enters box details in a form. App generates a 4×6" PDF matching one of two Avid label templates:

- **Label 1 (single size)** — AVID PO/SO, CUS PO, STYLE, COLOUR, SIZE, QTY, BOX #, QC, DATE
- **Label 2 (multi-size)** — PO#, DATE, up to 6 SIZE/QTY pairs, BOX #

Order-level fields (SO#, CUS PO#, STYLE, COLOUR) prefill from Monday.com when the user enters the AVID PO#. Sizes, quantities, box#, QC initials stay manual.

## Setup

```bash
npm install
cp .env.example .env.local
# fill in MONDAY_API_TOKEN and MONDAY_DECORATION_PO_COL
npm run monday:list-columns   # helper — prints all column IDs for the board
npm run dev
```

## Monday column IDs

Board `3607906471` (PRODUCTION TRACKER). Column IDs are opaque strings Monday assigns. Discover via:

```bash
npm run monday:list-columns
```

Set `MONDAY_DECORATION_PO_COL` to the ID of the "DECORATION PO" column. Other prefill columns default to matching avid-production-os and can be overridden via env.

## Deploy to Vercel

Standard Next.js deploy. Env vars needed: `MONDAY_API_TOKEN`, `MONDAY_BOARD_ID`, `MONDAY_DECORATION_PO_COL`. Others optional.

## Structure

```
src/
  app/
    page.tsx                 — form UI
    api/monday/lookup/       — GET ?po= → prefill fields
    api/label/generate/      — POST label data → PDF stream
  lib/
    monday/client.ts         — GraphQL wrapper
    pdf/label1.ts            — single-size renderer
    pdf/label2.ts            — multi-size renderer
  components/LabelForm.tsx   — form
scripts/
  list-monday-columns.ts     — helper to find column IDs
```
