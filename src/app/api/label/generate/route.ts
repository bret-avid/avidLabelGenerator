import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { renderLabel1 } from "@/lib/pdf/label1";
import { renderLabel2 } from "@/lib/pdf/label2";

export const runtime = "nodejs";

const Label1Schema = z.object({
  template: z.literal("label1"),
  avidPo: z.string().default(""),
  soNumber: z.string().default(""),
  cusPo: z.string().default(""),
  style: z.string().default(""),
  colour: z.string().default(""),
  size: z.string().default(""),
  qty: z.string().default(""),
  boxNum: z.string().default(""),
  boxTotal: z.string().default(""),
  qc: z.string().default(""),
  date: z.string().default(""),
});

const Label2Schema = z.object({
  template: z.literal("label2"),
  po: z.string().default(""),
  date: z.string().default(""),
  boxNum: z.string().default(""),
  boxTotal: z.string().default(""),
  lines: z
    .array(z.object({ size: z.string().default(""), qty: z.string().default("") }))
    .max(6)
    .default([]),
});

const BodySchema = z.discriminatedUnion("template", [Label1Schema, Label2Schema]);

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
  }

  const pdfBytes =
    parsed.data.template === "label1"
      ? await renderLabel1(parsed.data)
      : await renderLabel2(parsed.data);

  return new NextResponse(pdfBytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="box-label.pdf"`,
    },
  });
}
