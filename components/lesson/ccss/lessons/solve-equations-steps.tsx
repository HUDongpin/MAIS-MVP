"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";
import { fractionText } from "@/components/lesson/ccss/lessonMath";

const ACCENT = "var(--band-high)";

export default function Lesson() {
  // solve 3x + 2 = x + 10  →  x = 4  (kept integer)
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const [c, setC] = useState(1);
  const [d, setD] = useState(10);

  const solvable = a !== c;
  const xText = solvable ? fractionText(d - b, a - c) : "";

  const steps = [
    { line: `${a}x + ${b} = ${c}x + ${d}`, why: "original equation" },
    ...(solvable ? [
    { line: `${a - c}x + ${b} = ${d}`, why: `subtract ${c}x from both sides` },
    { line: `${a - c}x = ${d - b}`, why: `subtract ${b} from both sides` },
    { line: `x = ${xText}`, why: `divide both sides by ${a - c}` },
    ] : [
      { line: `${b} = ${d}`, why: `subtract ${c}x from both sides: every x cancels` },
      { line: b === d ? "true for every x" : "never true", why: b === d ? "infinitely many solutions" : "no solution" },
    ]),
  ];

  return (
    <div className="prose-lesson max-w-none">
      <p>
        Solving an equation is a chain of <strong>reversible moves</strong>, each
        keeping both sides equal. Every step has a <em>reason</em>{" "}— a property of
        equality. Naming the reason is what turns "getting the answer" into a
        genuine proof.
      </p>

      <Figure caption="Each line follows from the one above by doing the same thing to both sides.">
        <div className="flex flex-col items-center gap-6">
          <div className="flex w-full max-w-lg flex-col gap-2">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl px-4 py-2" style={{ background: i === steps.length - 1 ? "var(--surface-2)" : "transparent", border: i === steps.length - 1 ? `2px solid ${ACCENT}` : "1px solid var(--line)" }}>
                <span className="font-mono text-lg font-black" style={{ color: i === steps.length - 1 ? ACCENT : "var(--ink)" }}>{s.line}</span>
                <span className="text-xs text-[var(--ink-faint)]">{s.why}</span>
              </div>
            ))}
          </div>

          {!solvable && <p className="m-0 text-center text-sm font-bold" style={{ color: ACCENT }}>Here a = c, so x cancels. There is no x left to divide out: {b === d ? "every number works." : "no number works."}</p>}

          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
            <Stepper label="a" value={a} onChange={setA} />
            <Stepper label="b" value={b} onChange={setB} />
            <Stepper label="c" value={c} onChange={setC} />
            <Stepper label="d" value={d} onChange={setD} />
          </div>
        </div>
      </Figure>

      <h2>Every step is justified</h2>
      <p>
        Subtracting {c}x from both sides is the <strong>subtraction property of
        equality</strong>
        {solvable
          ? <>; dividing by {a - c} is the <strong>division
            property</strong>. Because each move is reversible, the final line x = {xText} has
            exactly the same solutions as the first — that&apos;s why the answer is valid.</>
          : <>. That leaves {b} = {d}, with no x at all. Dividing by 0 is never allowed, so the
            argument stops here: a statement that is always {b === d ? "true makes every number a solution" : "false means there is no solution"}.</>}
      </p>

      <MathCheck>
        <p>
          Each step in solving an equation follows from the previous by a{" "}
          <strong>property of equality</strong>, and a viable argument names them
          (A-REI.1). This method solves any <strong>linear equation or
          inequality</strong>{" "}in one variable (A-REI.3) — with inequalities
          flipping direction when you multiply or divide by a negative.
        </p>
      </MathCheck>
    </div>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => onChange(Math.max(-9, value - 1))} className="h-8 w-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] font-bold" aria-label={`Decrease ${label}`}>−</button>
        <span className="w-7 text-center text-lg font-black tabular-nums" style={{ color: ACCENT }}>{value}</span>
        <button type="button" onClick={() => onChange(Math.min(12, value + 1))} className="h-8 w-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] font-bold" aria-label={`Increase ${label}`}>+</button>
      </div>
    </div>
  );
}
