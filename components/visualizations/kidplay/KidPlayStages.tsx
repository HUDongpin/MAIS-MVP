"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";
import type { LocalizedText } from "@/types";
import { Frog, Sprite, tones } from "./KidPlayArt";
import { describeVisual } from "./kidPlayDescribe";
import {
  changeBlocks, coinWords, createRng, shuffle, spriteWords,
  type BuildRound, type Choice, type ChooseRound, type CoinValue, type CountRound, type FillRound, type HopRound, type MeasureRound, type OrderRound, type Round, type SortRound
} from "./kidPlayModel";
import { blocksDrawing, Coin, coinsDrawing, Figure, partOutlines, Picture } from "./KidPlayPicture";
import type { KidSound } from "./useKidSound";

/**
 * The eight things a child can do. Every stage is tap-only (no drags, no
 * sliders), reports a wrong try with `onMiss`, and can always be finished.
 */
type StageProps<R extends Round> = {
  round: R;
  /** True once the round is won: nothing more to tap. */
  locked: boolean;
  misses: number;
  onMiss: (note?: LocalizedText) => void;
  /** The child has moved on, so the last "not yet" is out of date. */
  onStep: () => void;
  onWin: () => void;
  sound: KidSound;
};

const steps = (count: number) => Array.from({ length: count }, (_, index) => index);

// --- Shared buttons -------------------------------------------------------

function ToyButton({ children, className, disabled, label, onClick, tone = "white" }: {
  children: ReactNode; className?: string; disabled?: boolean; label?: string; onClick: () => void; tone?: "white" | "go";
}) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className={cn("kidplay-toy flex min-h-[60px] items-center justify-center gap-2 rounded-2xl px-5 text-xl font-black sm:text-2xl", tone === "go" ? "kidplay-go" : "bg-white", className)}>
      {children}
    </button>
  );
}

function DoneButton({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
  const { t } = useSettings();
  return <ToyButton tone="go" disabled={disabled} onClick={onClick}><span data-kidplay-done>{t({ en: "Done", zh: "完成", zhHans: "完成" })}</span><span aria-hidden="true">✓</span></ToyButton>;
}

function ChoiceLabel({ value }: { value: string }) {
  const fraction = value.match(/^(\d+)\/(\d+)$/);
  if (fraction) {
    return (
      <span className="inline-flex flex-col items-center leading-none">
        <span>{fraction[1]}</span><span aria-hidden="true" className="my-1 h-1 w-full min-w-8 rounded-full bg-current" /><span>{fraction[2]}</span>
      </span>
    );
  }
  return <>{value}</>;
}

/** Big answer cards. A wrong card fades away, so the field narrows itself. */
function Choices({ answer, choices, locked, misses, onMiss, onWin, sound, stacked = false }: Omit<StageProps<ChooseRound>, "round"> & { choices: Choice[]; answer: string; stacked?: boolean }) {
  const { text } = useSettings();
  const [tried, setTried] = useState<string[]>([]);
  const hasPictures = choices.some((choice) => choice.visual);
  // Two groups side by side are too wide for a third of a phone.
  const wide = choices.some((choice) => choice.visual?.v === "group" && choice.visual.plus);
  const longest = Math.max(...choices.map((choice) => (choice.label ? text(choice.label).length : 0)));
  return (
    <div data-kidplay-choices className={cn("grid w-full gap-3 sm:gap-4", stacked ? "max-w-2xl grid-cols-1" : choices.length === 4 ? "max-w-3xl grid-cols-2 sm:grid-cols-4" : choices.length === 3 ? cn("max-w-3xl", wide ? "grid-cols-1 md:grid-cols-3" : "grid-cols-3") : "max-w-xl grid-cols-2")}>
      {choices.map((choice) => {
        const wrong = tried.includes(choice.id);
        const right = locked && choice.id === answer;
        const name = choice.label ? text(choice.label) : choice.visual ? text(describeVisual(choice.visual)) : choice.id;
        return (
          <button key={choice.id} type="button" aria-label={name} data-kidplay-choice={choice.id} disabled={locked || wrong}
            onClick={() => {
              if (choice.id === answer) { onWin(); return; }
              setTried((current) => [...current, choice.id]);
              sound.play("oops");
              onMiss();
            }}
            className={cn("kidplay-toy flex items-center justify-center rounded-3xl bg-white font-black",
              stacked ? "min-h-[64px] px-[9px] py-2 sm:px-[17px]" : hasPictures ? "min-h-[112px] p-2 sm:min-h-[150px] sm:p-3" : "min-h-[84px] px-2 py-3",
              longest > 5 ? "text-[15px] sm:text-2xl" : longest > 4 ? "text-2xl sm:text-3xl" : longest === 4 ? "text-2xl sm:text-4xl" : "text-4xl sm:text-5xl",
              wrong && "kidplay-wrong", right && "kidplay-right", !wrong && !locked && misses >= 2 && choice.id === answer && "kidplay-nudge")}>
            {choice.visual ? <Picture visual={choice.visual} hint={misses > 0 && choice.visual.v === "group"} className={stacked ? cn("h-auto w-full", choice.visual.v === "stick" && "max-h-14") : choice.visual.v === "blocks" ? "h-32 w-full" : "h-24 w-full sm:h-32"} /> : <ChoiceLabel value={name} />}
          </button>
        );
      })}
    </div>
  );
}

function ChooseStage({ round, ...props }: StageProps<ChooseRound>) {
  const { text } = useSettings();
  return (
    <>
      {round.visual ? (
        <div className="kidplay-paper w-full max-w-2xl p-3 sm:p-5">
          <Picture visual={round.visual} hint={props.misses > 0} label={text(describeVisual(round.visual))} className="mx-auto h-auto max-h-[240px] w-full" />
        </div>
      ) : null}
      <Choices {...props} answer={round.answer} choices={round.choices} stacked={round.stacked} />
    </>
  );
}

// --- Count ----------------------------------------------------------------

function CountStage({ round, ...props }: StageProps<CountRound>) {
  const { t } = useSettings();
  const [order, setOrder] = useState<number[]>([]);
  const finished = order.length === round.count;
  const word = spriteWords[round.sprite];
  const columns = round.count <= 5 ? round.count : 5;
  return (
    <>
      <div className="kidplay-paper grid w-full max-w-2xl justify-center gap-1 p-2 sm:gap-3 sm:p-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 88px))` }}>
        {steps(round.count).map((index) => {
          const place = order.indexOf(index) + 1;
          return (
            <button key={index} type="button" data-kidplay-thing={index} disabled={props.locked}
              aria-label={place ? t({ en: `${word.one}, number ${place}`, zh: `${word.zh}，第 ${place} 個`, zhHans: `${word.zhHans}，第 ${place} 个` }) : t({ en: word.one, zh: word.zh, zhHans: word.zhHans })}
              onClick={() => {
                if (place) return; // One number for each thing.
                setOrder([...order, index]);
                props.sound.play("tap");
                props.sound.say(String(order.length + 1));
              }}
              className="kidplay-thing relative aspect-square w-full rounded-2xl"
              style={round.scatter ? { transform: `translate(${[8, -9, 5, -6, 10][index % 5]}%, ${[-9, 8, -4, 10, -7][(index * 3) % 5]}%) rotate(${[-9, 7, 12, -6, 4][index % 5]}deg)` } : undefined}>
              <Sprite sprite={round.sprite} className={cn("h-full w-full transition-transform", place ? "scale-90" : "")} />
              {place ? <span className="kidplay-badge absolute -right-1 -top-1">{place}</span> : null}
            </button>
          );
        })}
      </div>
      {finished ? (
        <>
          <p className="text-2xl font-black">{t({ en: "How many?", zh: "有多少？", zhHans: "有多少？" })}</p>
          <Choices {...props} answer={round.answer} choices={round.choices} />
        </>
      ) : null}
    </>
  );
}

// --- Fill -----------------------------------------------------------------

function FillStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<FillRound>) {
  const { t } = useSettings();
  const { board } = round;
  const [on, setOn] = useState<number[]>([]);
  const toggle = (index: number) => {
    if (locked) return;
    onStep(); // "A few more" may no longer be true.
    sound.play("tap");
    setOn((current) => (current.includes(index) ? current.filter((item) => item !== index) : [...current, index]));
  };
  const cellName = (index: number) => t({ en: `Space ${index + 1}`, zh: `第 ${index + 1} 格`, zhHans: `第 ${index + 1} 格` });
  const check = () => {
    if (on.length === round.target) { onWin(); return; }
    sound.play("oops");
    const few = on.length < round.target;
    onMiss(few ? { en: "A few more! Keep going.", zh: "還要再多一點！", zhHans: "还要再多一点！" } : { en: "Too many! Tap one to take it off.", zh: "太多了！點一下拿掉。", zhHans: "太多了！点一下拿掉。" });
  };

  let stage: ReactNode;
  if (board.type === "parts") {
    const outline = partOutlines(board.shape, board.parts, true);
    stage = (
      <svg viewBox={`0 0 ${outline.width} ${outline.height}`} className={cn("mx-auto block w-full", board.shape === "bar" ? "max-w-xl" : "max-w-[260px]")}>
        {outline.paths.map((path, index) => (
          <g key={index} role="button" tabIndex={locked ? -1 : 0} aria-pressed={on.includes(index)} aria-label={cellName(index)} data-kidplay-cell={index} className="kidplay-slice"
            onClick={() => toggle(index)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(index); } }}>
            <path d={path} fill={on.includes(index) ? tones[0][0] : "#fff"} stroke="#2b2350" strokeWidth="5" strokeLinejoin="round" />
            {misses > 0 ? <text x={outline.centers[index][0]} y={outline.centers[index][1]} fontSize="24" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill="#2b2350">{index + 1}</text> : null}
          </g>
        ))}
      </svg>
    );
  } else {
    const filled = board.type === "ten-frame" ? board.filled : 0;
    const columns = board.type === "ten-frame" ? 5 : board.cols;
    const total = board.type === "ten-frame" ? 10 : board.rows * board.cols;
    stage = (
      <div className="mx-auto grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 88px))`, justifyContent: "center" }}>
        {steps(total).map((index) => {
          const given = index < filled;
          const mine = on.includes(index);
          return (
            <button key={index} type="button" disabled={locked || given} aria-pressed={given || mine} aria-label={cellName(index)} data-kidplay-cell={given ? undefined : index} onClick={() => toggle(index)}
              className="kidplay-cell aspect-square w-full p-1.5" style={board.type === "grid" && mine ? { background: "#ffb566" } : undefined}>
              {board.type === "ten-frame" && (given || mine) ? <Sprite sprite={given ? "orange" : "apple"} className="kidplay-pop h-full w-full" /> : null}
              {board.type === "grid" && mine ? <span className="kidplay-pop text-2xl font-black">{on.indexOf(index) + 1}</span> : null}
            </button>
          );
        })}
      </div>
    );
  }
  return <><div className="kidplay-paper w-full max-w-2xl p-2.5 sm:p-6">{stage}</div><DoneButton disabled={locked || on.length === 0} onClick={check} /></>;
}

// --- Build ----------------------------------------------------------------

function BuildStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<BuildRound>) {
  const { t, text } = useSettings();
  const [counts, setCounts] = useState<number[]>(() => round.values.map(() => 0));
  const [bundled, setBundled] = useState(false);
  const total = counts.reduce((sum, count, index) => sum + count * round.values[index], 0);
  const coins = round.units === "coins";
  const countOf = (value: number) => counts[round.values.indexOf(value)] ?? 0;

  const change = (index: number, by: 1 | -1) => {
    const { counts: next, trade } = coins ? { counts: counts.map((count, place) => count + (place === index ? by : 0)), trade: false } : changeBlocks(counts, index, by);
    setBundled(trade);
    setCounts(next);
    onStep(); // "You have 10" is no longer true.
    sound.play(trade ? "right" : "tap");
  };
  const check = () => {
    if (total === round.target) { onWin(); return; }
    sound.play("oops");
    onMiss({
      en: `You have ${total}. Make ${round.target}!`, zh: `你有 ${total}，要湊成 ${round.target}！`, zhHans: `你有 ${total}，要凑成 ${round.target}！`
    });
  };
  const unitName = (value: number) => coins ? text(coinWords[value as CoinValue]) : String(value);

  return (
    <>
      <div className="kidplay-paper flex min-h-[170px] w-full max-w-2xl flex-col items-center justify-center p-4">
        {total === 0 ? <span className="text-5xl font-black opacity-25">{coins ? `${round.target}¢` : round.target}</span> : (
          <Figure drawing={coins ? coinsDrawing(round.values.flatMap((value, index) => steps(counts[index]).map(() => value as CoinValue))) : blocksDrawing({ hundreds: countOf(100), tens: countOf(10), ones: countOf(1) })}
            className="h-auto max-h-[200px] w-full" />
        )}
        {/* The running total is the hint: it appears after a first try. */}
        {misses > 0 || locked ? <p data-kidplay-total className="mt-2 text-3xl font-black">{coins ? `${total}¢` : total}</p> : null}
        {bundled ? <p role="status" className="kidplay-pop mt-1 text-lg font-black text-[#1873b0]">{t({ en: "Snap! 10 make a bigger one.", zh: "喀！10 個變成大一級的一個。", zhHans: "咔！10 个变成大一级的一个。" })}</p> : null}
      </div>
      <div className="flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row sm:gap-5">
        <div className="flex w-full justify-center gap-1.5 sm:w-auto sm:gap-3">
        {round.values.map((value, index) => (
          <div key={value} className="flex w-[76px] min-w-0 flex-col gap-3 sm:w-28">
            <button type="button" disabled={locked || counts[index] >= 12} data-kidplay-add={value} onClick={() => change(index, 1)}
              aria-label={t({ en: `Add ${unitName(value)}`, zh: `加 ${unitName(value)}`, zhHans: `加 ${unitName(value)}` })}
              className="kidplay-toy flex h-24 w-full flex-col items-center justify-center rounded-2xl bg-white text-xl font-black">
              {coins ? <svg viewBox="0 0 84 84" className="h-11 w-11 sm:h-14 sm:w-14" aria-hidden="true"><Coin value={value as CoinValue} x={42} y={42} /></svg>
                : <Figure drawing={value === 100 ? { width: 134, height: 134, body: blocksDrawing({ hundreds: 1, tens: 0, ones: 0 }).body } : value === 10 ? { width: 24, height: 134, body: blocksDrawing({ tens: 1, ones: 0 }).body } : { width: 24, height: 24, body: <rect x="6" y="6" width="12" height="12" fill={tones[1][0]} stroke={tones[1][1]} strokeWidth="2" /> }}
                    className={value === 1 ? "h-8 w-8" : "h-12"} />}
              <span className={cn("leading-tight", coins && "text-xs min-[360px]:text-sm sm:text-base")}>{coins ? text(coinWords[value as CoinValue]) : `+${value}`}</span>
            </button>
            <button type="button" disabled={locked || (coins ? counts[index] === 0 : total < value)} data-kidplay-remove={value} onClick={() => change(index, -1)}
              aria-label={t({ en: `Take off ${unitName(value)}`, zh: `拿走 ${unitName(value)}`, zhHans: `拿走 ${unitName(value)}` })}
              className="kidplay-toy h-11 rounded-xl bg-white text-2xl font-black">−</button>
          </div>
        ))}
        </div>
        <DoneButton disabled={locked || total === 0} onClick={check} />
      </div>
    </>
  );
}

// --- Sort -----------------------------------------------------------------

function SortStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<SortRound>) {
  const { text } = useSettings();
  const [placed, setPlaced] = useState(0);
  const [slip, setSlip] = useState<string | null>(null);
  const item = round.items[placed];
  const three = round.bins.length === 3;
  return (
    <>
      <div className="flex h-36 items-center justify-center sm:h-44">
        {item ? <div key={placed} className="kidplay-paper kidplay-pop h-32 w-32 p-3 sm:h-40 sm:w-40"><Picture visual={item.visual} label={text(describeVisual(item.visual))} className="h-full w-full" /></div> : null}
      </div>
      <div className={cn("grid w-full max-w-2xl", three ? "grid-cols-3 gap-2 sm:gap-4" : "grid-cols-2 gap-4")}>
        {round.bins.map((bin) => (
          <button key={bin.id} type="button" data-kidplay-bin={bin.id} disabled={locked || slip === bin.id} aria-label={text(bin.label)}
            onClick={() => {
              if (!item) return;
              if (bin.id !== item.bin) { setSlip(bin.id); sound.play("oops"); onMiss(); return; }
              setSlip(null);
              sound.play("tap");
              setPlaced(placed + 1);
              onStep();
              if (placed + 1 === round.items.length) onWin();
            }}
            className={cn("kidplay-toy kidplay-basket flex min-h-[150px] min-w-0 flex-col items-center justify-between gap-2 rounded-b-[2.2rem] rounded-t-2xl", three ? "px-1 py-3 sm:p-3" : "p-3", slip === bin.id && "kidplay-wrong", item && misses >= 2 && slip && bin.id === item.bin && "kidplay-nudge")}>
            <span className="flex min-h-[92px] flex-wrap content-start items-center justify-center gap-1">
              {round.items.slice(0, placed).filter((done) => done.bin === bin.id).map((done, index) => <Picture key={index} visual={done.visual} className="kidplay-pop h-11 w-11" />)}
            </span>
            {/* Picture above word: side by side, long words spill out of small baskets. */}
            <span data-kidplay-bin-label className={cn("flex flex-col items-center rounded-2xl bg-white py-1 font-black leading-tight sm:px-3 sm:text-xl", three ? "px-1 text-xs min-[360px]:text-[13px]" : "px-2 text-lg")}>
              {bin.visual ? <Picture visual={bin.visual} className="h-8 w-8" /> : null}{text(bin.label)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

// --- Order ----------------------------------------------------------------

function OrderStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<OrderRound>) {
  const [done, setDone] = useState(round.given);
  const [slip, setSlip] = useState<number | null>(null);
  const bubbles = useMemo(() => shuffle(createRng(round.sequence[0] * 31 + round.sequence.length * 7 + round.sequence[1]), round.sequence.slice(round.given)), [round]);
  const wanted = round.sequence[done];
  return (
    <>
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2" aria-hidden="true">
        {round.sequence.map((value, index) => (
          <span key={value} className={cn("flex h-11 min-w-11 items-center justify-center rounded-xl border-[3px] px-1 text-xl font-black sm:h-12 sm:min-w-12 sm:px-2 sm:text-2xl", index < done ? "kidplay-pop border-[#338a3c] bg-[#dff5dc]" : "border-dashed border-[#7f93a8] bg-white/70")}>{index < done ? value : ""}</span>
        ))}
      </div>
      <div className="flex w-full max-w-2xl flex-wrap items-center justify-center gap-3 py-2 sm:gap-6">
        {bubbles.map((value, index) => {
          const popped = round.sequence.indexOf(value) < done;
          return (
            <button key={value} type="button" data-kidplay-bubble={value} disabled={locked || popped} aria-label={String(value)}
              onClick={() => {
                if (value !== wanted) { setSlip(value); sound.play("oops"); onMiss(); return; }
                setSlip(null);
                sound.play("tap");
                sound.say(String(value));
                setDone(done + 1);
                onStep();
                if (done + 1 === round.sequence.length) onWin();
              }}
              className={cn("kidplay-bubble flex h-[88px] w-[88px] items-center justify-center rounded-full text-3xl font-black sm:h-28 sm:w-28 sm:text-4xl", popped && "kidplay-popped", slip === value && "kidplay-shake", misses > 0 && value === wanted && "kidplay-nudge")}
              style={{ marginTop: [0, 18, 4, 22, 10, 0][index % 6], background: `radial-gradient(circle at 32% 26%, #fff 0 9%, ${["#ffd0bb", "#c4e6fb", "#cdeccb", "#e1d2f7", "#ffeab8"][index % 5]} 42%)`, borderColor: tones[index % 5][0] }}>
              {value}
            </button>
          );
        })}
      </div>
    </>
  );
}

// --- Hop ------------------------------------------------------------------

function HopStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<HopRound>) {
  const { t } = useSettings();
  const [spot, setSpot] = useState(round.start);
  const cells = round.to - round.from + 1;
  const center = (value: number) => ((value - round.from + 0.5) / cells) * 100;
  const hops = Math.abs(spot - round.start);
  const move = (by: 1 | -1) => {
    const count = Math.abs(spot + by - round.start);
    setSpot(spot + by);
    onStep();
    sound.play("tap");
    if (count > 0) sound.say(String(count));
  };
  const check = () => {
    if (spot === round.target) { onWin(); return; }
    sound.play("oops");
    onMiss({ en: "Not yet. Count each hop!", zh: "還沒到，數一數每一跳！", zhHans: "还没到，数一数每一跳！" });
  };
  return (
    <>
      <div className="kidplay-paper w-full max-w-3xl px-1 pb-4 pt-3 sm:px-4">
        <div className="relative h-32 sm:h-36" data-kidplay-frog={spot}>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full" aria-hidden="true">
            {steps(hops).map((index) => {
              const from = center(round.start + (spot > round.start ? index : -index));
              const to = center(round.start + (spot > round.start ? index + 1 : -index - 1));
              return <path key={index} d={`M${from} 40Q${(from + to) / 2} ${-6} ${to} 40`} fill="none" stroke="#f5713c" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeDasharray="7 6" strokeLinecap="round" />;
            })}
          </svg>
          {misses > 0 ? steps(hops).map((index) => <span key={index} className="absolute top-14 -translate-x-1/2 text-base font-black text-[#c44a1a] sm:text-xl" style={{ left: `${center(round.start + (spot > round.start ? index + 0.5 : -index - 0.5))}%` }}>{index + 1}</span>) : null}
          <span className="absolute bottom-0 -translate-x-1/2 transition-[left] duration-200" style={{ left: `${center(spot)}%` }}><span key={spot} className="kidplay-hop block"><Frog className="h-12 w-12 sm:h-16 sm:w-16" /></span></span>
        </div>
        <div className="flex">
          {steps(cells).map((index) => {
            const value = round.from + index;
            return <span key={value} className={cn("mx-px flex h-11 flex-1 items-center justify-center rounded-lg text-base font-black sm:mx-1 sm:h-14 sm:rounded-2xl sm:text-2xl", value === spot ? "bg-[#5bbd62] text-white" : value === round.start ? "bg-[#cdeccb]" : "bg-[#eaf4fb]")}>{value}</span>;
          })}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <ToyButton disabled={locked || spot === round.from} onClick={() => move(-1)} label={t({ en: "Hop back one", zh: "向後跳一格", zhHans: "向后跳一格" })}><span data-kidplay-hop="back" aria-hidden="true">◀ 1</span></ToyButton>
        <ToyButton disabled={locked || spot === round.to} onClick={() => move(1)} label={t({ en: "Hop forward one", zh: "向前跳一格", zhHans: "向前跳一格" })}><span data-kidplay-hop="forward" aria-hidden="true">1 ▶</span></ToyButton>
        <DoneButton disabled={locked || spot === round.start} onClick={check} />
      </div>
    </>
  );
}

// --- Measure --------------------------------------------------------------

function MeasureStage({ round, locked, misses, onMiss, onStep, onWin, sound }: StageProps<MeasureRound>) {
  const { t } = useSettings();
  const [cubes, setCubes] = useState(0);
  const [fill, line] = tones[round.tone];
  const unit = 50;
  const change = (by: 1 | -1) => { setCubes(cubes + by); onStep(); sound.play("tap"); if (by > 0) sound.say(String(cubes + 1)); };
  const check = () => {
    if (cubes === round.length) { onWin(); return; }
    sound.play("oops");
    onMiss(cubes < round.length ? { en: "Too short! Add more cubes.", zh: "太短了，再加方塊！", zhHans: "太短了，再加方块！" } : { en: "Too long! Take one off.", zh: "太長了，拿走一個！", zhHans: "太长了，拿走一个！" });
  };
  return (
    <>
      <div className="kidplay-paper w-full max-w-3xl p-3 sm:p-5">
        <svg viewBox="0 0 620 170" className="block h-auto w-full" role="img" aria-label={t({ en: `Ribbon with ${cubes} cubes under it`, zh: `絲帶下面有 ${cubes} 個方塊`, zhHans: `丝带下面有 ${cubes} 个方块` })}>
          <rect x="10" y="16" width={round.length * unit} height="52" rx="10" fill={fill} stroke={line} strokeWidth="4" /><path d={`M26 30h${round.length * unit - 32}`} stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
          <path d="M10 8v154" stroke="#2b2350" strokeWidth="4" strokeLinecap="round" />
          {misses > 0 ? <path d={`M${10 + round.length * unit} 8v154`} stroke="#d62839" strokeWidth="4" strokeDasharray="9 7" /> : null}
          {steps(cubes).map((index) => (
            <g key={index}><rect x={10 + index * unit} y="92" width={unit} height={unit} rx="6" fill={index % 2 ? "#ffc233" : "#ffd977"} stroke="#cf8a00" strokeWidth="4" />
              <text x={35 + index * unit} y="118" fontSize="24" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill="#2b2350">{index + 1}</text></g>
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <ToyButton disabled={locked || cubes === 0} onClick={() => change(-1)} label={t({ en: "Take off a cube", zh: "拿走一個方塊", zhHans: "拿走一个方块" })}><span data-kidplay-cube="off" className="text-3xl">−</span></ToyButton>
        <ToyButton disabled={locked || cubes === 12} onClick={() => change(1)} label={t({ en: "Add a cube", zh: "加一個方塊", zhHans: "加一个方块" })}><span data-kidplay-cube="add" className="flex items-center gap-2 text-3xl">+ <span className="h-7 w-7 rounded-md border-[3px] border-[#cf8a00] bg-[#ffc233]" /></span></ToyButton>
        <DoneButton disabled={locked || cubes === 0} onClick={check} />
      </div>
    </>
  );
}

export function Stage(props: StageProps<Round>) {
  const { round } = props;
  switch (round.kind) {
    case "choose": return <ChooseStage {...props} round={round} />;
    case "count": return <CountStage {...props} round={round} />;
    case "fill": return <FillStage {...props} round={round} />;
    case "build": return <BuildStage {...props} round={round} />;
    case "sort": return <SortStage {...props} round={round} />;
    case "order": return <OrderStage {...props} round={round} />;
    case "hop": return <HopStage {...props} round={round} />;
    case "measure": return <MeasureStage {...props} round={round} />;
  }
}
