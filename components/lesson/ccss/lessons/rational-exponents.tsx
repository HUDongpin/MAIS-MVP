"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";
import { equalsText, relationTo, roundTo } from "@/components/lesson/ccss/lessonMath";

const ACCENT = "var(--band-high)";
/** Snaps a root that is a whole number (27^(1/3)) free of floating-point noise. */
const cleanRoot = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v);

export default function Lesson() {
  const [base, setBase] = useState(8);
  const [m, setM] = useState(2); // numerator
  const [n, setN] = useState(3); // denominator (root)

  // Both routes use the unrounded root, so they always agree.
  const root = cleanRoot(Math.pow(base, 1 / n));
  const value = Math.pow(root, m);

  return (
    <div className="prose-lesson max-w-none">
      <p>
        What could <strong>8^(1/3)</strong>{" "}mean? To keep the power-of-a-power
        rule <strong>(b^p)^q = b^(pq)</strong>{" "}working, we need
        (8^(1/3))³ = 8¹ = 8 — so 8^(1/3) must be the number whose cube is 8. A{" "}
        <strong>rational exponent is a root</strong>.
      </p>

      <Figure caption="A fractional exponent m/n means: take the nth root, then raise to the mth power.">
        <div className="flex flex-col items-center gap-6">
          <div className="rounded-2xl border-2 px-8 py-4 text-center font-mono" style={{ borderColor: ACCENT }}>
            <div className="text-3xl font-black">
              {base}<sup>{m}/{n}</sup> <span style={{ color: ACCENT }}>{equalsText(value, 3)}</span>
            </div>
            <div className="mt-3 text-sm text-[var(--ink-soft)]">
              = (<sup>{n}</sup>√{base})<sup>{m}</sup> {relationTo(root, 3)} ({roundTo(root, 3)})<sup>{m}</sup>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-center font-mono text-sm sm:grid-cols-3">
            <div className="rounded-lg bg-[var(--surface-2)] px-4 py-2">
              <div className="text-xs text-[var(--ink-faint)]">nth root first</div>
              {base}<sup>1/{n}</sup> {equalsText(root, 3)}
            </div>
            <div className="rounded-lg bg-[var(--surface-2)] px-4 py-2">
              <div className="text-xs text-[var(--ink-faint)]">then mth power</div>
              (<sup>{n}</sup>√{base})<sup>{m}</sup> {equalsText(value, 3)}
            </div>
            <div className="rounded-lg bg-[var(--surface-2)] px-4 py-2">
              <div className="text-xs text-[var(--ink-faint)]">radical form</div>
              <sup>{n}</sup>√({base}<sup>{m}</sup>)
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <Stepper label="base b" value={base} min={2} max={27} onChange={setBase} />
            <Stepper label="power m" value={m} min={1} max={4} onChange={setM} />
            <Stepper label="root n" value={n} min={1} max={4} onChange={setN} />
          </div>
        </div>
      </Figure>

      <h2>Roots and powers are the same idea</h2>
      <p>
        Because exponents add when you multiply and multiply when you nest,{" "}
        <strong>b^(m/n)</strong>{" "}has to equal the nth root of b, raised to the
        mth power. Here {base}<sup>{m}/{n}</sup> {equalsText(value, 3)}. The rule for integer
        exponents forces this definition — nothing new is assumed.
      </p>

      <MathCheck>
        <p>
          Extending exponents to <strong>rational</strong>{" "}values follows from
          the integer-exponent laws (N-RN.1): defining b<sup>1/n</sup> as the{" "}
          <strong>nth root</strong>{" "}(for b &gt; 0, the positive one) keeps
          (b<sup>1/n</sup>)<sup>n</sup> = b. So any radical can be rewritten with
          a rational exponent and vice versa (N-RN.2):{" "}
          <strong>b<sup>m/n</sup> = <sup>n</sup>√(b<sup>m</sup>)</strong>.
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
        <span className="w-8 text-center text-2xl font-black tabular-nums" style={{ color: ACCENT }}>{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-9 w-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-lg font-bold disabled:opacity-40" aria-label={`Increase ${label}`}>+</button>
      </div>
    </div>
  );
}
