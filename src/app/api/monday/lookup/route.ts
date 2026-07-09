import { NextRequest, NextResponse } from "next/server";
import { findByDecorationPo } from "@/lib/monday/client";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const po = req.nextUrl.searchParams.get("po")?.trim();
  if (!po) return NextResponse.json({ error: "po param required" }, { status: 400 });

  try {
    const rows = await findByDecorationPo(po);
    if (rows.length === 0) {
      return NextResponse.json({ found: false, rows: [] });
    }
    // Collapse to order-level fields. If multiple rows disagree on style/colour,
    // return the first — UI shows them so the user can override manually.
    const first = rows[0];
    return NextResponse.json({
      found: true,
      rowCount: rows.length,
      prefill: {
        soNumber: first.soNumber,
        cusPo: first.cusPo,
        style: first.style,
        colour: first.colour,
      },
      allRows: rows,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
