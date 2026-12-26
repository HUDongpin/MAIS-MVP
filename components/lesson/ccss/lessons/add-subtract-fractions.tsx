"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";

const A = "var(--band-upper)";
const B = "var(--band-middle)";
const UNIT = 30;
const PIECE: Record<number, { one: string; many: string }> = {
  2: { one: "half", many: "halves" },
  3: { one: "third", many: "thirds" },
  4: { one: "fourth", many: "fourths" },
  5: { one: "fifth", many: "fifths" },
  6: { one: "sixth", many: "sixths" },
  7: { one: "seventh", many: "sevenths" },
  8: { one: "eighth", many: "eighths" },
};

export default function Lesson() {
  const [n1, setN1] = useState(3);
  const [n2, setN2] = useState(4);
  const [d, setD] = useState(5);
  const [op, setOp] = useState<"add" | "sub">("add");

  // Keep the stored numbers inside what the figure can show, so the controls,
  // the pieces, and the equation always agree.
  const update = (next: { n1?: number; n2?: number; d?: number; op?: "add" | "sub" }) => {
    const den = next.d ?? d, kind = next.op ?? op;
    const first = Math.min(next.n1 ?? n1, den * 2);
    setD(den); setOp(kind); setN1(first);
    setN2(Math.min(next.n2 ?? n2, kind === "sub" ? first : den * 2));
  };
  const a = n1, b = n2;
  const pieces = (n: number) => (n === 1 ? PIECE[d].one : PIECE[d].many);
  const result = op === "add" ? a + b : a - b;
  const whole = Math.floor(result / d);
  const rem = result % d;

  return (
    <div className="prose-lesson max-w-none">
      <p>
        Adding fractions with the <strong>same denominator</strong>{" "}is just
        counting the pieces. The pieces are all the same size (1/{d}), so you add
        or subtract the <strong>numerators</strong>{" "}and keep the denominator.
      </p>

      <Figure caption={`Same-size pieces (${PIECE[d].many} here). Join them to add; take some away to subtract.`}>
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-2">
            {(["add", "sub"] as const).map((o) => (
              <button key={o} type="button" onClick={() => update({ op: o })} className="rounded-lg border px-3 py-1.5 text-sm font-bold" style={op === o ? { background: A, color: "white", borderColor: A } : { borderColor: "var(--line)", color: "var(--ink-soft)" }}>{o === "add" ? "Add" : "Subtract"}</button>
            ))}
          </div>

          {/* pieces */}
          <div className="flex flex-wrap items-center justify-center gap-1">
            {Array.from({ length: a }, (_, i) => <div key={`a${i}`} className="rounded" style={{ width: UNIT, height: 30, background: A }} />)}
            <span className="mx-1 text-2xl font-black text-[var(--ink-faint)]">{op === "add" ? "+" : "−"}</span>
            {Array.from({ length: b }, (_, i) => <div key={`b${i}`} className="rounded" style={{ width: UNIT, height: 30, background: op === "add" ? B : "var(--surface-2)", border: op === "sub" ? `2px dashed ${B}` : "none" }} />)}
          </div>

          <div className="text-center">
            <div className="font-mono text-2xl font-black">
              {a}/{d} {op === "add" ? "+" : "−"} {b}/{d} = <span style={{ color: A }}>{result}/{d}</span>
            </div>
            {result >= d && (
              <div className="mt-1 font-mono text-[15px] text-[var(--ink-soft)]">
                = {whole}{rem > 0 ? ` ${rem}/${d}` : ""} (as a {rem > 0 ? "mixed number" : "whole number"})
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Stepper label={op === "add" ? `First (${PIECE[d].many})` : "Start"} value={n1} min={1} max={d * 2} onChange={(v) => update({ n1: v })} />
            <Stepper label={op === "add" ? "Second" : "Take away"} value={n2} min={1} max={op === "sub" ? a : d * 2} onChange={(v) => update({ n2: v })} />
            <Stepper label="Denominator" value={d} min={2} max={8} onChange={(v) => update({ d: v })} />
          </div>
        </div>
      </Figure>

      <h2>Count the pieces</h2>
      <p>
        {a} {pieces(a)} {op === "add" ? "plus" : "minus"} {b} {pieces(b)} is {result}{" "}
        {pieces(result)}. When you have {d} or more {PIECE[d].many}, that is one or more{" "}
        <strong>wholes</strong>
        {result >= d
          ? <> — {result}/{d} = {whole}{rem > 0 ? ` ${rem}/${d}` : ""}.</>
          : <>. Here {result}/{d} is less than one whole.</>}
      </p>

      <MathCheck>
        <p>
          Adding and subtracting fractions with like denominators (4.NF.B.3) is{" "}
          <strong>joining or separating parts</strong>{" "}of the same whole: add the
          numerators, keep the denominator. A fraction greater than 1, like {d + 1}/{d}, can be{" "}
          <strong>decomposed</strong>{" "}into wholes and a part — the{" "}
          <strong>mixed number</strong>{" "}1 1/{d} — because {d}/{d} = 1.
        </p>
      </MathCheck>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="h-9 w-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-lg font-bold disabled:opacity-40" aria-label={`Decrease ${label}`}>−</button>
        <span className="w-7 text-center text-2xl font-black tabular-nums">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-9 w-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-lg font-bold disabled:opacity-40" aria-label={`Increase ${label}`}>+</button>
      </div>
    </div>
  );
}
