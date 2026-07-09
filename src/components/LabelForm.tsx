"use client";

import { useState } from "react";

type Template = "label1" | "label2";

interface Prefill {
  soNumber: string | null;
  cusPo: string | null;
  style: string | null;
  colour: string | null;
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function LabelForm() {
  const [template, setTemplate] = useState<Template>("label1");

  // Shared
  const [avidPo, setAvidPo] = useState("");
  const [soNumber, setSoNumber] = useState("");
  const [cusPo, setCusPo] = useState("");
  const [style, setStyle] = useState("");
  const [colour, setColour] = useState("");
  const [date, setDate] = useState(todayIso());
  const [boxNum, setBoxNum] = useState("");
  const [boxTotal, setBoxTotal] = useState("");

  // Label 1
  const [size, setSize] = useState("");
  const [qty, setQty] = useState("");
  const [qc, setQc] = useState("");

  // Label 2
  const [lines, setLines] = useState<Array<{ size: string; qty: string }>>([
    { size: "", qty: "" },
    { size: "", qty: "" },
    { size: "", qty: "" },
  ]);

  const [lookupStatus, setLookupStatus] = useState<string>("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [genError, setGenError] = useState("");

  async function doLookup() {
    if (!avidPo.trim()) return;
    setLookupLoading(true);
    setLookupStatus("");
    try {
      const res = await fetch(`/api/monday/lookup?po=${encodeURIComponent(avidPo.trim())}`);
      const json = (await res.json()) as {
        found?: boolean;
        rowCount?: number;
        prefill?: Prefill;
        error?: string;
      };
      if (!res.ok) {
        setLookupStatus(`Error: ${json.error || res.status}`);
        return;
      }
      if (!json.found || !json.prefill) {
        setLookupStatus("No matching Monday item.");
        return;
      }
      const p = json.prefill;
      if (p.soNumber) setSoNumber(p.soNumber);
      if (p.cusPo) setCusPo(p.cusPo);
      if (p.style) setStyle(p.style);
      if (p.colour) setColour(p.colour);
      setLookupStatus(`Prefilled from ${json.rowCount} matching row${json.rowCount === 1 ? "" : "s"}.`);
    } catch (e) {
      setLookupStatus(`Error: ${e instanceof Error ? e.message : "unknown"}`);
    } finally {
      setLookupLoading(false);
    }
  }

  async function generate() {
    setGenError("");
    const body =
      template === "label1"
        ? { template, avidPo, soNumber, cusPo, style, colour, size, qty, boxNum, boxTotal, qc, date }
        : { template, po: avidPo, date, boxNum, boxTotal, lines: lines.filter((l) => l.size || l.qty) };

    const res = await fetch("/api/label/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const txt = await res.text();
      setGenError(`Generate failed: ${txt}`);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  }

  function updateLine(i: number, key: "size" | "qty", value: string) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)));
  }
  function addLine() {
    if (lines.length >= 6) return;
    setLines((prev) => [...prev, { size: "", qty: "" }]);
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold mb-2">Avid Box Label Engine</h1>
      <p className="text-sm text-neutral-600 mb-6">
        Enter box details. Order-level fields prefill from Monday when you look up an AVID PO.
      </p>

      {/* Template toggle */}
      <div className="mb-6 flex gap-2">
        <button
          type="button"
          onClick={() => setTemplate("label1")}
          className={`px-3 py-2 rounded border ${template === "label1" ? "bg-black text-white border-black" : "bg-white border-neutral-300"}`}
        >
          Label 1 — Single size
        </button>
        <button
          type="button"
          onClick={() => setTemplate("label2")}
          className={`px-3 py-2 rounded border ${template === "label2" ? "bg-black text-white border-black" : "bg-white border-neutral-300"}`}
        >
          Label 2 — Multi-size
        </button>
      </div>

      {/* PO lookup */}
      <section className="mb-6 p-4 bg-white rounded border border-neutral-200">
        <label className="block text-sm font-semibold mb-1">AVID PO #</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={avidPo}
            onChange={(e) => setAvidPo(e.target.value)}
            className="flex-1 border border-neutral-300 rounded px-3 py-2"
            placeholder="e.g. 12345"
          />
          <button
            type="button"
            onClick={doLookup}
            disabled={lookupLoading || !avidPo.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
          >
            {lookupLoading ? "Looking up…" : "Prefill from Monday"}
          </button>
        </div>
        {lookupStatus && <p className="mt-2 text-sm text-neutral-700">{lookupStatus}</p>}
      </section>

      {/* Order-level fields (both templates) */}
      {template === "label1" && (
        <section className="mb-6 grid grid-cols-2 gap-4">
          <Field label="SO#" value={soNumber} onChange={setSoNumber} />
          <Field label="Customer PO#" value={cusPo} onChange={setCusPo} />
          <Field label="Style" value={style} onChange={setStyle} />
          <Field label="Colour" value={colour} onChange={setColour} />
          <Field label="Size" value={size} onChange={setSize} />
          <Field label="Qty" value={qty} onChange={setQty} />
          <Field label="Box #" value={boxNum} onChange={setBoxNum} />
          <Field label="Box Total (OF)" value={boxTotal} onChange={setBoxTotal} />
          <Field label="QC initials" value={qc} onChange={setQc} />
          <Field label="Date" value={date} onChange={setDate} type="date" />
        </section>
      )}

      {template === "label2" && (
        <>
          <section className="mb-6 grid grid-cols-2 gap-4">
            <Field label="Date" value={date} onChange={setDate} type="date" />
            <div />
            <Field label="Box #" value={boxNum} onChange={setBoxNum} />
            <Field label="Box Total (OF)" value={boxTotal} onChange={setBoxTotal} />
          </section>
          <section className="mb-6">
            <div className="text-sm font-semibold mb-2">Size / Qty lines (max 6)</div>
            {lines.map((l, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={l.size}
                  onChange={(e) => updateLine(i, "size", e.target.value)}
                  placeholder="Size"
                  className="flex-1 border border-neutral-300 rounded px-3 py-2"
                />
                <input
                  type="text"
                  value={l.qty}
                  onChange={(e) => updateLine(i, "qty", e.target.value)}
                  placeholder="Qty"
                  className="w-24 border border-neutral-300 rounded px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() => removeLine(i)}
                  className="px-3 py-2 border border-neutral-300 rounded text-neutral-600"
                >
                  −
                </button>
              </div>
            ))}
            {lines.length < 6 && (
              <button
                type="button"
                onClick={addLine}
                className="text-sm text-blue-600"
              >
                + Add line
              </button>
            )}
          </section>
        </>
      )}

      <button
        type="button"
        onClick={generate}
        className="w-full py-3 bg-black text-white rounded font-semibold"
      >
        Generate label PDF
      </button>

      {genError && <p className="mt-3 text-red-600 text-sm">{genError}</p>}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-neutral-300 rounded px-3 py-2"
      />
    </div>
  );
}
