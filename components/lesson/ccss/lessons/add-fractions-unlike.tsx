"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";

const BARW = 260;
const A = "var(--band-upper)";
const B = "var(--band-middle)";
const SUM = "var(--band-high)";

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
function Bar({ num, den, color }: { num: number; den: number; color: string }) {
  return (
    <div className="flex overflow-hidden rounded-lg border-2 border-[var(--line)]" style={{ width: BARW, height: 30 }}>
      {Array.from({ length: den }, (_, i) => (
        <div key={i} className="border-r border-white/60 last:border-r-0" style={{ width: BARW / den, background: i < num ? color : "var(--surface-2)" }} />
      ))}
    </div>
  );
}

export default function Lesson() {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(2);
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(3);
  const [op, setOp] = useState<"add" | "sub">("add");

  const lcm = (d1 * d2) / gcd(d1, d2);
  const na = n1 * (lcm / d1);
  const nc = n2 * (lcm / d2);
  // Subtraction always takes the smaller fraction from the larger one, and is
  // written in that order.
  const swap = op === "sub" && nc > na;
  const first = { n: n1, d: d1, over: na, color: A };
  const second = { n: n2, d: d2, over: nc, color: B };
  const [left, right] = swap ? [second, first] : [first, second];
  const resNum = op === "add" ? na + nc : left.over - right.over;
  const whole = Math.floor(resNum / lcm);
  const rem = resNum % lcm;

  return (
    <div className="prose-lesson max-w-none">
      <p>
        You cannot add fractions until the pieces are the <strong>same size</strong>.
        So first rewrite both with a <strong>common denominator</strong>, then add
        (or subtract) the numerators.
      </p>

      <Figure caption="Rewrite each fraction with the common denominator, then combine the pieces.">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-2">
            {(["add", "sub"] as const).map((o) => (
              <button key={o} type="button" onClick={() => setOp(o)} className="rounded-lg border px-3 py-1.5 text-sm font-bold" style={op === o ? { background: A, color: "white", borderColor: A } : { borderColor: "var(--line)", color: "var(--ink-soft)" }}>{o === "add" ? "Add" : "Subtract"}</button>
            ))}
          </div>

          <div className="mx-auto flex w-max max-w-none self-start flex-col items-center gap-2">
            <div className="flex items-center gap-3"><Bar num={n1} den={d1} color={A} /><span className="w-12 font-mono font-bold" style={{ color: A }}>{n1}/{d1}</span></div>
            <div className="flex items-center gap-3"><Bar num={n2} den={d2} color={B} /><span className="w-12 font-mono font-bold" style={{ color: B }}>{n2}/{d2}</span></div>
          </div>

          <div className="rounded-xl bg-[var(--surface-2)] px-5 py-3 text-center font-mono text-[15px]">
            <span style={{ color: left.color }}>{left.n}/{left.d} = {left.over}/{lcm}</span>
            <span className="mx-2 text-[var(--ink-faint)]">{op === "add" ? "+" : "−"}</span>
            <span style={{ color: right.color }}>{right.n}/{right.d} = {right.over}/{lcm}</span>
          </div>

          <div className="text-center">
            <div className="font-mono text-2xl font-black">
              {left.over}/{lcm} {op === "add" ? "+" : "−"} {right.over}/{lcm} = <span style={{ color: SUM }}>{resNum}/{lcm}</span>
              {resNum >= lcm && rem === 0 && <span className="text-[var(--ink-soft)]"> = {whole}</span>}
              {resNum > lcm && rem > 0 && <span className="text-[var(--ink-soft)]"> = {whole} {rem}/{lcm}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-8">
            <FracControl label="First" color={A} num={n1} den={d1} onNum={setN1} onDen={(v) => { setD1(v); setN1((p) => Math.min(p, v)); }} />
            <FracControl label="Second" color={B} num={n2} den={d2} onNum={setN2} onDen={(v) => { setD2(v); setN2((p) => Math.min(p, v)); }} />
          </div>
        </div>
      </Figure>

      <h2>Common denominator first</h2>
      <p>
        The smallest number that both {d1} and {d2} divide evenly is {lcm}. Renaming{" "}
        {n1}/{d1} as {na}/{lcm} and {n2}/{d2} as {nc}/{lcm} makes the pieces match,
        so you can {op === "add" ? "add" : "subtract"} them: {resNum}/{lcm}.{swap && " The second fraction is larger here, so take the first one away from it."}
      </p>

      <MathCheck>
        <p>
          Adding and subtracting fractions with unlike denominators (5.NF.A.1)
          means replacing them with <strong>equivalent fractions</strong>{" "}that
          share a common denominator, then combining numerators. Estimating with{" "}
          <strong>benchmarks</strong>{" "}like 1/2 (5.NF.A.2) checks the result is
          sensible — here the answer {left.over}/{lcm} {op === "add" ? "+" : "−"} {right.over}/{lcm} = {resNum}/{lcm}.
        </p>
      </MathCheck>
    </div>
  );
}

function FracControl({ label, color, num, den, onNum, onDen }: { label: string; color: string; num: number; den: number; onNum: (v: number) => void; onDen: (v: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide" style={{ color }}>{label}: {num}/{den}</span>
      <div className="flex items-center gap-3">
        <Mini label="numerator" value={num} min={1} max={den} onChange={onNum} />
        <span className="text-2xl text-[var(--ink-faint)]">/</span>
        <Mini label="denominator" value={den} min={2} max={6} onChange={onDen} />
      </div>
    </div>
  );
}

function Mini({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="h-7 w-7 rounded-md border border-[var(--line)] bg-[var(--surface)] font-bold disabled:opacity-40" aria-label={`Decrease ${label}`}>−</button>
      <span className="w-5 text-center text-lg font-black tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-7 w-7 rounded-md border border-[var(--line)] bg-[var(--surface)] font-bold disabled:opacity-40" aria-label={`Increase ${label}`}>+</button>
    </div>
  );
}
