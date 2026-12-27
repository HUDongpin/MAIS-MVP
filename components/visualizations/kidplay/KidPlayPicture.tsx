import type { ReactNode } from "react";
import { BearFigure, ink, SpriteAt, tones } from "./KidPlayArt";
import { plateTotals, type CoinValue, type PartShape, type ShapeId, type SolidId, type SpriteId, type Visual } from "./kidPlayModel";

/**
 * Draws any `Visual` from the model. `hint` is on after a wrong try: it adds
 * the help a grown-up would give by pointing — numbers on the things to count,
 * pairs circled, pieces slid together.
 */

type Drawing = { width: number; height: number; body: ReactNode };

const font = { fontFamily: "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, 'Trebuchet MS', system-ui, sans-serif", fontWeight: 800 };

function Label({ x, y, size = 30, children, fill = ink }: { x: number; y: number; size?: number; children: ReactNode; fill?: string }) {
  return <text x={x} y={y} fontSize={size} fill={fill} textAnchor="middle" dominantBaseline="central" style={font}>{children}</text>;
}

function Badge({ x, y, value, size = 15 }: { x: number; y: number; value: number | string; size?: number }) {
  return <g><circle cx={x} cy={y} r={size} fill="#fff" stroke={ink} strokeWidth="3" /><Label x={x} y={y + 1} size={size * (String(value).length > 2 ? 0.85 : 1.15)}>{value}</Label></g>;
}

const steps = (count: number) => Array.from({ length: count }, (_, index) => index);

// --- Groups ---------------------------------------------------------------

type Thing = { sprite: SpriteId; gone: boolean };

function drawGroup(visual: Extract<Visual, { v: "group" }>, hint: boolean): Drawing {
  const cell = 64;
  const thing = (item: Thing, x: number, y: number, number: number) => (
    <g key={`${x}-${y}`}>
      <SpriteAt sprite={item.sprite} x={x + 5} y={y + 5} size={cell - 10} faded={item.gone} />
      {item.gone ? <path d={`M${x + 12} ${y + cell - 12}L${x + cell - 12} ${y + 12}`} stroke="#d62839" strokeWidth="6" strokeLinecap="round" /> : null}
      {hint && !item.gone ? <Badge x={x + cell - 14} y={y + 14} value={number} size={13} /> : null}
    </g>
  );
  const kept = visual.count - (visual.away ?? 0);
  const first: Thing[] = steps(visual.count).map((index) => ({ sprite: visual.sprite, gone: index >= kept }));
  const second: Thing[] = steps(visual.plus?.count ?? 0).map(() => ({ sprite: visual.plus!.sprite, gone: false }));

  if (visual.frame === "ten") {
    const all = [...first, ...second];
    const frames = Math.max(1, Math.ceil(all.length / 10));
    const wide = 5 * cell;
    const gap = 26;
    return {
      width: frames * wide + (frames - 1) * gap + 8, height: 2 * cell + 8,
      body: steps(frames * 10).map((index) => {
        const frame = Math.floor(index / 10);
        const x = 4 + frame * (wide + gap) + (index % 5) * cell;
        const y = 4 + Math.floor((index % 10) / 5) * cell;
        return <g key={index}><rect x={x} y={y} width={cell} height={cell} fill="#fff" stroke={ink} strokeWidth="3" />{all[index] ? thing(all[index], x, y, index + 1) : null}</g>;
      })
    };
  }

  if (visual.frame === "pairs") {
    const columns = Math.ceil(first.length / 2);
    const perRow = columns > 5 ? 5 : columns;
    const rows = Math.ceil(columns / 5);
    const pairWidth = cell + 18;
    const rowHeight = 2 * cell + 20;
    return {
      width: perRow * pairWidth + 8, height: rows * rowHeight + 4,
      body: steps(columns).map((column) => {
        const x = 4 + (column % 5) * pairWidth;
        const y = 4 + Math.floor(column / 5) * rowHeight;
        const partner = first[column * 2 + 1];
        return (
          <g key={column}>
            <rect x={x + 3} y={y} width={pairWidth - 6} height={2 * cell + 8} rx="24" fill={hint ? (partner ? "#dff5dc" : "#ffe1da") : "#fff"} fillOpacity={hint ? 1 : 0.65}
              stroke={hint ? (partner ? "#338a3c" : "#c44a1a") : "#b9c7d6"} strokeWidth="3" />
            <SpriteAt sprite={visual.sprite} x={x + 13} y={y + 6} size={cell - 8} />
            {partner ? <SpriteAt sprite={visual.sprite} x={x + 13} y={y + cell + 4} size={cell - 8} /> : null}
          </g>
        );
      })
    };
  }

  const mat = (things: Thing[], left: number, offset: number, columns: number) => things.map((item, index) =>
    thing(item, left + (index % columns) * cell, 8 + Math.floor(index / columns) * cell, offset + index + 1));
  if (!visual.plus) {
    const columns = visual.count <= 3 ? visual.count : visual.count === 4 ? 2 : visual.count <= 9 ? 3 : 5;
    const rows = Math.ceil(visual.count / columns);
    return { width: columns * cell + 16, height: rows * cell + 16, body: mat(first, 8, 0, columns) };
  }
  const columnsFor = (count: number) => (count <= 2 ? count : count <= 4 ? 2 : count <= 9 ? 3 : 4);
  const [left, right] = [columnsFor(first.length), columnsFor(second.length)];
  const height = Math.max(Math.ceil(first.length / left), Math.ceil(second.length / right)) * cell + 16;
  const rightStart = left * cell + 16 + 24;
  return {
    width: rightStart + right * cell + 16, height,
    body: (
      <>
        <rect x="1.5" y="1.5" width={left * cell + 13} height={height - 3} rx="22" fill="#fff4d6" stroke="#f0cf7f" strokeWidth="3" />
        <rect x={rightStart + 1.5} y="1.5" width={right * cell + 13} height={height - 3} rx="22" fill="#e2f3ff" stroke="#a9d5f2" strokeWidth="3" />
        {mat(first, 8, 0, left)}{mat(second, rightStart + 8, first.length, right)}
      </>
    )
  };
}

// --- Base-ten blocks and money --------------------------------------------

type Blocks = { hundreds?: number; tens: number; ones: number };

function drawBlocks(parts: Blocks, tone: number, startX: number): { body: ReactNode; end: number } {
  const [fill, line] = tones[tone];
  const u = 12;
  let x = startX;
  const pieces: ReactNode[] = [];
  steps(parts.hundreds ?? 0).forEach((index) => {
    pieces.push(
      <g key={`h${index}`}><rect x={x} y="6" width={10 * u} height={10 * u} fill={fill} stroke={line} strokeWidth="2.5" />
        <path d={steps(9).map((step) => `M${x + (step + 1) * u} 6v${10 * u}M${x} ${6 + (step + 1) * u}h${10 * u}`).join("")} stroke={line} strokeWidth="1" opacity=".55" /></g>
    );
    x += 10 * u + 9;
  });
  steps(parts.tens).forEach((index) => {
    pieces.push(
      <g key={`t${index}`}><rect x={x} y="6" width={u} height={10 * u} fill={fill} stroke={line} strokeWidth="2.5" />
        <path d={steps(9).map((step) => `M${x} ${6 + (step + 1) * u}h${u}`).join("")} stroke={line} strokeWidth="1.5" opacity=".7" /></g>
    );
    x += u + (index === 4 ? 13 : 6);
  });
  if (parts.tens || parts.hundreds) x += 6;
  steps(parts.ones).forEach((index) => {
    const column = Math.floor(index / 5);
    const row = index % 5;
    pieces.push(<rect key={`o${index}`} x={x + column * (u + 6)} y={6 + 10 * u - (row + 1) * (u + 5) + 5} width={u} height={u} fill={fill} stroke={line} strokeWidth="2.5" />);
  });
  x += Math.ceil(parts.ones / 5) * (u + 6);
  return { body: pieces, end: x };
}

export function blocksDrawing(first: Blocks, second?: Blocks): Drawing {
  const a = drawBlocks(first, 1, 6);
  if (!second) return { width: Math.max(150, a.end + 6), height: 134, body: a.body };
  const b = drawBlocks(second, 0, a.end + 58);
  return { width: b.end + 6, height: 134, body: <>{a.body}<Label x={a.end + 26} y={66} size={42}>+</Label>{b.body}</> };
}

const coinLooks: Record<CoinValue, { radius: number; fill: string; line: string }> = {
  1: { radius: 27, fill: "#d98a4e", line: "#94501f" }, 5: { radius: 31, fill: "#cfd6de", line: "#7f8b98" },
  10: { radius: 25, fill: "#e0e6ec", line: "#7f8b98" }, 25: { radius: 36, fill: "#c5ced8", line: "#6b7785" }
};

export function Coin({ value, x, y }: { value: CoinValue; x: number; y: number }) {
  const look = coinLooks[value];
  return (
    <g><circle cx={x} cy={y} r={look.radius} fill={look.fill} stroke={look.line} strokeWidth="4" /><circle cx={x} cy={y} r={look.radius - 7} fill="none" stroke={look.line} strokeWidth="1.5" opacity=".6" />
      <Label x={x} y={y + 1} size={look.radius * 0.72}>{`${value}¢`}</Label></g>
  );
}

export function coinsDrawing(coins: CoinValue[]): Drawing {
  const perRow = 7;
  const columns = Math.min(perRow, Math.max(1, coins.length));
  return {
    width: columns * 78 + 8, height: Math.max(1, Math.ceil(coins.length / perRow)) * 78 + 8,
    body: coins.map((value, index) => <Coin key={index} value={value} x={43 + (index % perRow) * 78} y={43 + Math.floor(index / perRow) * 78} />)
  };
}

// --- Shapes ---------------------------------------------------------------

const polygon = (points: Array<[number, number]>) => points.map(([x, y]) => `${x},${y}`).join(" ");
const regular = (sides: number, radius: number, turn = -90) => polygon(steps(sides).map((index) => {
  const angle = ((turn + (360 / sides) * index) * Math.PI) / 180;
  return [Number((100 + radius * Math.cos(angle)).toFixed(2)), Number((100 + radius * Math.sin(angle)).toFixed(2))];
}));

const shapeBodies: Record<ShapeId, ReactNode> = {
  circle: <circle cx="100" cy="100" r="68" />,
  oval: <ellipse cx="100" cy="100" rx="78" ry="48" />,
  "half-circle": <path d="M30 128a70 70 0 0 1 140 0Z" />,
  triangle: <polygon points={regular(3, 78)} />,
  "right-triangle": <polygon points="44,150 44,48 160,150" />,
  square: <rect x="44" y="44" width="112" height="112" />,
  rectangle: <rect x="28" y="60" width="144" height="80" />,
  // Base 100, slant (28, 96): both sides are 100 long.
  rhombus: <polygon points="36,148 64,52 164,52 136,148" />,
  trapezoid: <polygon points="66,56 134,56 172,144 28,144" />,
  parallelogram: <polygon points="62,60 182,60 138,140 18,140" />,
  kite: <polygon points="100,24 146,78 100,176 54,78" />,
  pentagon: <polygon points={regular(5, 76)} />,
  hexagon: <polygon points={regular(6, 76, 0)} />
};

function drawSolid(solid: SolidId, tone: number): ReactNode {
  const [fill, line] = tones[tone];
  const edge = { stroke: line, strokeWidth: 5, strokeLinejoin: "round" as const };
  if (solid === "cube") return <><polygon points="40,72 112,72 112,160 40,160" fill={fill} {...edge} /><polygon points="40,72 76,38 156,38 112,72" fill="#fff" {...edge} /><polygon points="40,72 76,38 156,38 112,72" fill={fill} fillOpacity=".45" /><polygon points="112,72 156,38 156,122 112,160" fill={line} {...edge} /></>;
  if (solid === "sphere") return <><circle cx="100" cy="100" r="68" fill={fill} {...edge} /><ellipse cx="100" cy="100" rx="68" ry="20" fill="none" stroke={line} strokeWidth="3" strokeDasharray="7 8" /><ellipse cx="74" cy="66" rx="20" ry="13" fill="#fff" opacity=".6" transform="rotate(-35 74 66)" /></>;
  if (solid === "cone") return <><path d="M100 26 40 146a60 20 0 0 0 120 0Z" fill={fill} {...edge} /><path d="M40 146a60 20 0 0 1 120 0" fill="none" stroke={line} strokeWidth="3" strokeDasharray="7 8" /><path d="M94 58 70 128" stroke="#fff" strokeOpacity=".6" strokeWidth="9" strokeLinecap="round" /></>;
  return <><path d="M48 54v94a52 18 0 0 0 104 0V54Z" fill={fill} {...edge} /><ellipse cx="100" cy="54" rx="52" ry="18" fill="#fff" {...edge} /><ellipse cx="100" cy="54" rx="52" ry="18" fill={fill} fillOpacity=".45" /><path d="M66 88v54" stroke="#fff" strokeOpacity=".6" strokeWidth="9" strokeLinecap="round" /></>;
}

function drawCompose(recipe: Extract<Visual, { v: "compose" }>["recipe"], joined: boolean): Drawing {
  const gap = joined ? 0 : 26;
  const style = (tone: number) => ({ fill: tones[tone][0], stroke: tones[tone][1], strokeWidth: 4, strokeLinejoin: "round" as const });
  const pair = (left: ReactNode, right: ReactNode): Drawing => ({
    width: 260, height: 170,
    body: <><g transform={`translate(${-gap / 2} 0)`}>{left}</g><g transform={`translate(${gap / 2} 0)`}>{right}</g></>
  });
  if (recipe === "two-squares") return pair(<rect x="40" y="40" width="90" height="90" {...style(1)} />, <rect x="130" y="40" width="90" height="90" {...style(0)} />);
  if (recipe === "two-triangles") return pair(<polygon points="70,25 70,145 190,145" {...style(2)} />, <polygon points="70,25 190,25 190,145" {...style(4)} />);
  if (recipe === "two-half-circles") return pair(<path d="M130 20a65 65 0 0 0 0 130Z" {...style(3)} />, <path d="M130 20a65 65 0 0 1 0 130Z" {...style(0)} />);
  if (recipe === "two-trapezoids") return {
    width: 260, height: 190,
    body: <><polygon points="92,29 168,29 206,95 54,95" transform={`translate(0 ${-gap / 2})`} {...style(1)} /><polygon points="54,95 206,95 168,161 92,161" transform={`translate(0 ${gap / 2})`} {...style(4)} /></>
  };
  return {
    width: 260, height: 200,
    body: steps(6).map((index) => {
      const angle = (degrees: number) => (degrees * Math.PI) / 180;
      const middle = angle(60 * index + 30);
      const push = joined ? 0 : 12;
      const at = (degrees: number): [number, number] => [130 + 74 * Math.cos(angle(degrees)), 100 + 74 * Math.sin(angle(degrees))];
      return <polygon key={index} points={polygon([[130, 100], at(60 * index), at(60 * index + 60)])} transform={`translate(${(push * Math.cos(middle)).toFixed(2)} ${(push * Math.sin(middle)).toFixed(2)})`} {...style(index % 2 ? 0 : 4)} />;
    })
  };
}

// --- Parts of a whole -----------------------------------------------------

const unevenShares: Record<number, number[]> = { 2: [0.28, 0.72], 3: [0.5, 0.2, 0.3], 4: [0.12, 0.38, 0.18, 0.32] };

/** Outlines of the parts, so the same shape can be looked at or painted. */
export function partOutlines(shape: PartShape, parts: number, equal: boolean): { width: number; height: number; paths: string[]; centers: Array<[number, number]> } {
  const shares = equal ? steps(parts).map(() => 1 / parts) : unevenShares[parts];
  const starts = shares.map((_, index) => shares.slice(0, index).reduce((sum, share) => sum + share, 0));
  if (shape === "circle") {
    const at = (portion: number, radius: number) => {
      const angle = (portion * 360 - 90) * (Math.PI / 180);
      return [110 + radius * Math.cos(angle), 110 + radius * Math.sin(angle)].map((value) => Number(value.toFixed(2))) as [number, number];
    };
    return {
      width: 220, height: 220,
      paths: shares.map((share, index) => {
        const [from, to] = [at(starts[index], 100), at(starts[index] + share, 100)];
        return `M110 110L${from.join(" ")}A100 100 0 ${share > 0.5 ? 1 : 0} 1 ${to.join(" ")}Z`;
      }),
      centers: shares.map((share, index) => at(starts[index] + share / 2, 60))
    };
  }
  if (shape === "square" && parts === 4 && equal) {
    const corners = [[10, 10], [110, 10], [10, 110], [110, 110]] as Array<[number, number]>;
    return { width: 220, height: 220, paths: corners.map(([x, y]) => `M${x} ${y}h100v100h-100Z`), centers: corners.map(([x, y]) => [x + 50, y + 50]) };
  }
  const [wide, tall] = shape === "square" ? [200, 200] : [400, 110];
  return {
    width: wide + 20, height: tall + 20,
    paths: shares.map((share, index) => `M${(10 + starts[index] * wide).toFixed(2)} 10h${(share * wide).toFixed(2)}v${tall}h${(-share * wide).toFixed(2)}Z`),
    centers: shares.map((share, index) => [10 + (starts[index] + share / 2) * wide, 10 + tall / 2])
  };
}

// --- Everything else ------------------------------------------------------

function draw(visual: Visual, hint: boolean): Drawing {
  switch (visual.v) {
    case "group": return drawGroup(visual, hint);
    case "blocks": return blocksDrawing(visual, visual.plus);
    case "coins": return coinsDrawing(visual.coins);
    case "text": {
      const width = Math.max(100, visual.text.length * 42 + 20);
      return { width, height: 100, body: <Label x={width / 2} y={52} size={62}>{visual.text}</Label> };
    }
    case "path": return {
      width: visual.values.length * 116 + 4, height: 112,
      body: visual.values.map((value, index) => (
        <g key={index}><rect x={8 + index * 116} y="8" width="100" height="96" rx="24" fill={value === null ? "#fff4c7" : "#fff"} stroke={value === null ? "#cf8a00" : ink} strokeWidth="5" strokeDasharray={value === null ? "12 9" : undefined} />
          <Label x={58 + index * 116} y={58} size={String(value).length > 2 && value !== null ? 40 : 50}>{value ?? "?"}</Label></g>
      ))
    };
    case "versus": {
      const picture = (value: number) => blocksDrawing({ tens: Math.floor(value / 10), ones: value % 10 });
      const card = (value: number, x: number) => {
        const inner = visual.blocks || (hint && value < 100) ? picture(value) : null;
        const digits = [Math.floor(value / 100), Math.floor(value / 10) % 10, value % 10];
        return (
          <g key={x}><rect x={x} y="6" width="220" height={visual.blocks ? 208 : 140} rx="26" fill="#fff" stroke={ink} strokeWidth="5" />
            {inner ? <svg x={x + 16} y="16" width="188" height="112" viewBox={`0 0 ${inner.width} ${inner.height}`}>{inner.body}</svg> : null}
            {inner ? <Label x={x + 110} y={172} size={60}>{value}</Label> : digits.map((digit, index) => (
              // After a miss the hundreds, tens and ones are lined up as columns of colour.
              <Label key={index} x={x + 62 + index * 48} y={78} size={76} fill={hint ? tones[[0, 1, 2][index]][1] : ink}>{digit}</Label>
            ))}</g>
        );
      };
      const middle = visual.blocks ? 110 : 76;
      return { width: 570, height: visual.blocks ? 220 : 152, body: <>{card(visual.left, 4)}<circle cx="285" cy={middle} r="40" fill="#fff4c7" stroke="#cf8a00" strokeWidth="5" strokeDasharray="10 8" /><Label x={285} y={middle + 2} size={44}>?</Label>{card(visual.right, 346)}</> };
    }
    case "shape": {
      const [fill, line] = tones[visual.tone];
      return { width: 200, height: 200, body: <g transform={`rotate(${visual.turn ?? 0} 100 100) translate(100 100) scale(${visual.scale ?? 1}) translate(-100 -100)`} fill={fill} stroke={line} strokeWidth="6" strokeLinejoin="round">{shapeBodies[visual.shape]}</g> };
    }
    case "solid": return { width: 200, height: 200, body: drawSolid(visual.solid, visual.tone) };
    case "compose": return drawCompose(visual.recipe, hint);
    case "stick": {
      const [fill, line] = tones[visual.tone];
      const long = visual.length * 42;
      return { width: 440, height: 58, body: <><rect x="8" y="10" width={long} height="38" rx="9" fill={fill} stroke={line} strokeWidth="4" /><path d={`M20 20h${long - 24}`} stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" /></> };
    }
    case "seesaw": {
      const down = visual.heavier === "left" ? -11 : 11;
      return {
        width: 400, height: 220,
        body: <><g transform={`rotate(${down} 200 156)`}><rect x="30" y="148" width="340" height="16" rx="8" fill="#f5713c" stroke="#c44a1a" strokeWidth="4" /><SpriteAt sprite={visual.left} x={48} y={58} size={92} /><SpriteAt sprite={visual.right} x={260} y={58} size={92} /></g><polygon points="200,158 236,212 164,212" fill="#36a3e6" stroke="#1873b0" strokeWidth="4" strokeLinejoin="round" /></>
      };
    }
    case "sprite": return { width: 100, height: 100, body: <SpriteAt sprite={visual.sprite} x={4} y={4} size={92} /> };
    case "place": {
      const box = (x: number, y: number) => <g><rect x={x} y={y} width="86" height="74" rx="6" fill="#e8b36a" stroke="#96591c" strokeWidth="5" /><path d={`M${x} ${y + 24}h86M${x + 43} ${y}v24`} stroke="#96591c" strokeWidth="4" /></g>;
      const bear = (x: number, y: number) => <svg x={x} y={y} width="78" height="74" viewBox="0 0 100 94"><BearFigure mood="ready" /></svg>;
      const ground = <path d="M10 188h180" stroke="#5bbd62" strokeWidth="8" strokeLinecap="round" />;
      const scenes = {
        above: <>{ground}{box(57, 110)}<path d="M100 28v18" stroke={ink} strokeWidth="3" /><ellipse cx="100" cy="16" rx="13" ry="15" fill="#f0453a" />{bear(61, 36)}</>,
        below: <>{ground}{box(57, 22)}<rect x="30" y="96" width="140" height="10" rx="5" fill="#96591c" /><path d="M38 106v78M162 106v78" stroke="#96591c" strokeWidth="7" />{bear(61, 111)}</>,
        beside: <>{ground}{box(16, 110)}{bear(112, 110)}</>,
        front: <>{ground}{box(62, 84)}{bear(48, 112)}</>,
        behind: <>{ground}{bear(61, 62)}{box(57, 110)}</>
      };
      return { width: 200, height: 200, body: scenes[visual.place] };
    }
    case "clock": {
      const hand = (degrees: number, length: number, width: number, color: string) => <line x1="150" y1="150" x2={150 + length * Math.sin((degrees * Math.PI) / 180)} y2={150 - length * Math.cos((degrees * Math.PI) / 180)} stroke={color} strokeWidth={width} strokeLinecap="round" />;
      const around = (step: number, radius: number): [number, number] => [150 + radius * Math.sin((step * Math.PI) / 30), 150 - radius * Math.cos((step * Math.PI) / 30)];
      return {
        width: 300, height: 300,
        body: (
          <>
            <circle cx="150" cy="150" r="142" fill="#fff" stroke={ink} strokeWidth="8" />
            {steps(60).map((step) => { const [x1, y1] = around(step, 134); const [x2, y2] = around(step, step % 5 ? 127 : 122); return <line key={step} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={step % 5 ? 2 : 5} />; })}
            {steps(12).map((index) => { const [x, y] = around((index + 1) * 5, 104); return <Label key={index} x={x} y={y + 1} size={29}>{index + 1}</Label>; })}
            {hint && visual.minute % 30 !== 0 ? steps(12).map((index) => { const [x, y] = around(index * 5, 76); return <Label key={index} x={x} y={y} size={14} fill="#1873b0">{index * 5}</Label>; }) : null}
            {hand((visual.hour % 12) * 30 + visual.minute / 2, 52, 13, "#f5713c")}{hand(visual.minute * 6, 84, 8, "#1873b0")}
            <circle cx="150" cy="150" r="9" fill={ink} />
          </>
        )
      };
    }
    case "chart": {
      const pictures = Math.max(...visual.rows.map((row) => row.count / visual.each));
      const cell = 50;
      const width = 78 + pictures * cell + 40;
      const keyHeight = visual.each > 1 ? 44 : 0;
      return {
        width: Math.max(width, 260), height: visual.rows.length * 58 + keyHeight + 10,
        body: (
          <>
            {visual.rows.map((row, index) => (
              <g key={row.sprite}>
                <rect x="3" y={5 + index * 58} width={Math.max(width, 260) - 6} height="52" rx="14" fill={index % 2 ? "#eef7ff" : "#fff"} />
                <SpriteAt sprite={row.sprite} x={14} y={9 + index * 58} size={44} />
                <path d={`M68 ${9 + index * 58}v44`} stroke={ink} strokeWidth="4" strokeLinecap="round" />
                {steps(row.count / visual.each).map((step) => (
                  <g key={step}><circle cx={98 + step * cell} cy={31 + index * 58} r="19" fill={tones[index][0]} stroke={tones[index][1]} strokeWidth="3" />
                    {hint ? <Label x={98 + step * cell} y={32 + index * 58} size={19} fill={index === 3 || index === 0 || index === 1 ? "#fff" : ink}>{(step + 1) * visual.each}</Label> : null}</g>
                ))}
              </g>
            ))}
            {visual.each > 1 ? <g><circle cx="36" cy={visual.rows.length * 58 + 28} r="16" fill="#fff" stroke={ink} strokeWidth="3" /><text x="62" y={visual.rows.length * 58 + 29} fontSize="26" fill={ink} dominantBaseline="central" style={font}>= {visual.each}</text></g> : null}
          </>
        )
      };
    }
    case "array": return {
      width: visual.cols * 56 + (hint ? 74 : 12), height: visual.rows * 56 + 12,
      body: steps(visual.rows).map((row) => (
        <g key={row}><rect x="3" y={6 + row * 56} width={visual.cols * 56 + 6} height="50" rx="14" fill={row % 2 ? "#fff4d6" : "#e2f3ff"} />
          {steps(visual.cols).map((col) => <SpriteAt key={col} sprite={visual.sprite} x={9 + col * 56} y={9 + row * 56} size={44} />)}
          {hint ? <Badge x={visual.cols * 56 + 42} y={31 + row * 56} value={(row + 1) * visual.cols} size={21} /> : null}</g>
      ))
    };
    case "plates": {
      const across = visual.plates <= 3 ? visual.plates : visual.plates === 4 ? 2 : 3;
      const down = Math.ceil(visual.plates / across);
      const total = visual.plates * visual.each;
      const served = !visual.loose || hint;
      const pileRows = served ? 0 : Math.ceil(total / 10);
      const pileHeight = pileRows * 42 + (pileRows ? 14 : 0);
      const width = Math.max(across * 170, served ? 0 : 430);
      const left = (width - across * 170) / 2;
      const perRow = visual.each <= 4 ? 2 : 3;
      const size = visual.each <= 4 ? 44 : visual.each <= 6 ? 36 : 30;
      return {
        width, height: pileHeight + down * 150 + 4,
        body: (
          <>
            {served ? null : steps(total).map((index) => <SpriteAt key={index} sprite={visual.sprite} x={5 + (index % 10) * 42} y={4 + Math.floor(index / 10) * 42} size={38} />)}
            {steps(visual.plates).map((plate) => {
              const x = left + (plate % across) * 170;
              const y = pileHeight + Math.floor(plate / across) * 150;
              const rows = Math.ceil(visual.each / perRow);
              return (
                <g key={plate}><ellipse cx={x + 85} cy={y + 77} rx="80" ry="70" fill="#fff" stroke="#8fb8d8" strokeWidth="5" /><ellipse cx={x + 85} cy={y + 77} rx="64" ry="55" fill="#f1f8ff" />
                  {served ? steps(visual.each).map((index) => {
                    const gone = plate === visual.plates - 1 && index >= visual.each - (visual.away ?? 0);
                    const itemX = x + 85 - (perRow * size) / 2 + (index % perRow) * size;
                    const itemY = y + 77 - (rows * size) / 2 + Math.floor(index / perRow) * size;
                    return <g key={index}><SpriteAt sprite={visual.sprite} x={itemX} y={itemY} size={size - 3} faded={gone} />{gone ? <path d={`M${itemX + 6} ${itemY + size - 8}L${itemX + size - 9} ${itemY + 6}`} stroke="#d62839" strokeWidth="5" strokeLinecap="round" /> : null}</g>;
                  }) : null}
                  {hint && !visual.loose ? <Badge x={x + 146} y={y + 22} value={plateTotals(visual)[plate]} size={20} /> : null}</g>
              );
            })}
          </>
        )
      };
    }
    case "parts": {
      const outline = partOutlines(visual.shape, visual.parts, visual.equal);
      return { width: outline.width, height: outline.height, body: outline.paths.map((path, index) => <path key={index} d={path} fill={index < visual.shaded ? tones[0][0] : "#fff"} stroke={ink} strokeWidth="5" strokeLinejoin="round" />) };
    }
    case "bars": return {
      // Every bar is the same whole, drawn the same length.
      width: 480, height: visual.thin ? 44 : visual.rows.length * 74 + 4,
      body: visual.rows.map((row, line) => steps(row.parts).map((index) => {
        const size = 470 / row.parts;
        return <rect key={`${line}-${index}`} x={5 + index * size} y={visual.thin ? 5 : 7 + line * 74} width={size} height={visual.thin ? 34 : 58} fill={index < row.shaded ? tones[line % 5][0] : "#fff"} stroke={ink} strokeWidth="4" />;
      }))
    };
    case "fraction-line": {
      const size = 480 / visual.parts;
      const spot = 40 + visual.at * size;
      return {
        width: 560, height: 170,
        body: (
          <>
            <path d="M40 104h480" stroke={ink} strokeWidth="7" strokeLinecap="round" />
            {steps(visual.parts + 1).map((index) => <path key={index} d={`M${40 + index * size} 88v32`} stroke={ink} strokeWidth="5" strokeLinecap="round" />)}
            <Label x={40} y={146} size={32}>0</Label><Label x={520} y={146} size={32}>1</Label>
            <path d={`M40 104h${visual.at * size}`} stroke="#5bbd62" strokeWidth="11" strokeLinecap="round" />
            {hint ? steps(visual.parts).map((index) => <Label key={index} x={40 + (index + 0.5) * size} y={130} size={20} fill="#1873b0">{index + 1}</Label>) : null}
            <ellipse cx={spot} cy="58" rx="27" ry="20" fill="#66c85a" stroke="#2f7d38" strokeWidth="4" /><circle cx={spot - 13} cy="36" r="10" fill="#fff" stroke="#2f7d38" strokeWidth="4" /><circle cx={spot + 13} cy="36" r="10" fill="#fff" stroke="#2f7d38" strokeWidth="4" /><circle cx={spot - 13} cy="37" r="4" fill={ink} /><circle cx={spot + 13} cy="37" r="4" fill={ink} />
            <path d={`M${spot} 80v18`} stroke="#2f7d38" strokeWidth="5" strokeLinecap="round" />
          </>
        )
      };
    }
    case "tiles": {
      const cell = 52;
      const edge = visual.walk ? 34 : 8;
      const [wide, tall] = [visual.cols * cell, visual.rows * cell];
      const walk: Array<[number, number]> = [
        ...steps(visual.cols).map((i): [number, number] => [edge + (i + 0.5) * cell, edge - 17]), ...steps(visual.rows).map((i): [number, number] => [edge + wide + 17, edge + (i + 0.5) * cell]),
        ...steps(visual.cols).map((i): [number, number] => [edge + wide - (i + 0.5) * cell, edge + tall + 17]), ...steps(visual.rows).map((i): [number, number] => [edge - 17, edge + tall - (i + 0.5) * cell])
      ];
      return {
        width: wide + 2 * edge + (hint && !visual.walk ? 54 : 0), height: tall + 2 * edge,
        body: (
          <>
            {steps(visual.rows * visual.cols).map((index) => <rect key={index} x={edge + (index % visual.cols) * cell} y={edge + Math.floor(index / visual.cols) * cell} width={cell} height={cell} fill={visual.walk ? "#d9f2d3" : Math.floor(index / visual.cols) % 2 ? "#ffd977" : "#ffb566"} stroke={ink} strokeWidth="3" />)}
            {hint && !visual.walk ? steps(visual.rows).map((row) => <Badge key={row} x={edge + wide + 28} y={edge + (row + 0.5) * cell} value={(row + 1) * visual.cols} size={19} />) : null}
            {visual.walk ? walk.map(([x, y], index) => hint ? <Badge key={index} x={x} y={y} value={index + 1} size={14} /> : <circle key={index} cx={x} cy={y} r="8" fill="#f5713c" stroke="#c44a1a" strokeWidth="3" />) : null}
          </>
        )
      };
    }
    case "ruler": {
      // Not life size, but a centimeter must look shorter than an inch.
      const [unit, marks] = visual.unit === "in" ? [54, 11] : [36, 16];
      const [start, end] = [30, 30 + visual.length * unit];
      return {
        width: 600, height: 176,
        body: (
          <>
            <path d={`M${start} 24h${end - start - 28}l28 18-28 18H${start}Z`} fill="#ffc233" stroke="#cf8a00" strokeWidth="4" strokeLinejoin="round" /><path d={`M${end - 11} 35l11 7-11 7Z`} fill={ink} />
            <rect x={start} y="24" width="22" height="36" fill="#ff9db0" stroke="#cf8a00" strokeWidth="4" />
            <rect x="8" y="84" width="584" height="84" rx="10" fill="#fff" stroke={ink} strokeWidth="4" />
            {steps(marks).map((index) => <g key={index}><path d={`M${start + index * unit} 86v26`} stroke={ink} strokeWidth="4" /><Label x={start + index * unit} y={132} size={visual.unit === "in" ? 28 : 24}>{index}</Label></g>)}
            <Label x={560} y={156} size={17}>{visual.unit}</Label>
            {hint ? <path d={`M${start} 66v20M${end} 46v40`} stroke="#d62839" strokeWidth="4" strokeDasharray="7 5" /> : null}
          </>
        )
      };
    }
    case "round-line": {
      const spot = 50 + ((visual.at - visual.from) / (visual.to - visual.from)) * 500;
      return {
        width: 600, height: 190,
        body: (
          <>
            <path d="M50 120h500" stroke={ink} strokeWidth="7" strokeLinecap="round" />
            {steps(11).map((index) => <path key={index} d={`M${50 + index * 50} ${index % 5 ? 108 : 96}v${index % 5 ? 24 : 48}`} stroke={ink} strokeWidth={index % 5 ? 3 : 6} strokeLinecap="round" />)}
            {hint ? <><path d="M50 120h250" stroke="#36a3e6" strokeWidth="12" opacity=".7" /><path d="M300 120h250" stroke="#f5713c" strokeWidth="12" opacity=".7" /></> : null}
            <Label x={50} y={166} size={34}>{visual.from}</Label><Label x={550} y={166} size={34}>{visual.to}</Label>
            <path d={`M${spot} 112l-14-24h28Z`} fill="#d62839" /><rect x={spot - 44} y="30" width="88" height="58" rx="18" fill="#fff" stroke="#d62839" strokeWidth="5" /><Label x={spot} y={60} size={36}>{visual.at}</Label>
          </>
        )
      };
    }
    case "balance": return {
      width: 560, height: 210,
      body: (
        <>
          <path d="M280 96v88M210 190h140" stroke={ink} strokeWidth="9" strokeLinecap="round" /><path d="M110 104h340" stroke={ink} strokeWidth="9" strokeLinecap="round" />
          {[[8, visual.left], [336, visual.right]].map(([x, text]) => <g key={x}><rect x={Number(x)} y="12" width="216" height="84" rx="22" fill="#fff" stroke={x === 8 ? "#f5713c" : "#36a3e6"} strokeWidth="6" /><Label x={Number(x) + 108} y={56} size={46}>{text}</Label></g>)}
          <circle cx="280" cy="56" r="34" fill="#fff4c7" stroke="#cf8a00" strokeWidth="5" /><Label x={280} y={56} size={46}>=</Label>
        </>
      )
    };
    case "beaker": {
      const level = 250 - visual.liters * 22;
      return {
        width: 300, height: 270,
        body: (
          <>
            <rect x="60" y={level} width="150" height={258 - level} fill="#6cc7f2" /><path d={`M60 ${level}h150`} stroke="#1873b0" strokeWidth="6" />
            <path d="M54 12v236a14 14 0 0 0 14 14h134a14 14 0 0 0 14-14V12" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
            {steps(11).map((index) => <g key={index}><path d={`M${index % 5 ? 188 : 172} ${250 - index * 22}H213`} stroke={ink} strokeWidth={index % 5 ? 3 : 5} />{index % 5 === 0 || hint ? <Label x={244} y={250 - index * 22} size={index % 5 ? 17 : 26}>{index}</Label> : null}</g>)}
            <Label x={282} y={30} size={24}>L</Label>
          </>
        )
      };
    }
    case "ten-groups": {
      const block = visual.tens * 22 + 26;
      const across = visual.groups;
      return {
        width: across * (block + 12), height: Math.ceil(visual.groups / across) * 152,
        body: steps(visual.groups).map((group) => {
          const x = (group % across) * (block + 12) + 4;
          const y = Math.floor(group / across) * 152 + 4;
          return (
            <g key={group}><rect x={x} y={y} width={block} height="142" rx="18" fill="#fff" stroke="#8fb8d8" strokeWidth="4" />
              {steps(visual.tens).map((ten) => <g key={ten}><rect x={x + 15 + ten * 22} y={y + 11} width="13" height="120" fill={tones[1][0]} stroke={tones[1][1]} strokeWidth="2.5" /><path d={steps(9).map((step) => `M${x + 15 + ten * 22} ${y + 11 + (step + 1) * 12}h13`).join("")} stroke={tones[1][1]} strokeWidth="1.5" /></g>)}
              {hint ? <Badge x={x + block - 14} y={y + 16} value={(group + 1) * visual.tens * 10} size={19} /> : null}</g>
          );
        })
      };
    }
  }
}

export function Figure({ drawing, className, label }: { drawing: Drawing; className?: string; label?: string }) {
  return (
    <svg viewBox={`0 0 ${drawing.width} ${drawing.height}`} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {drawing.body}
    </svg>
  );
}

export function Picture({ visual, hint = false, className, label }: { visual: Visual; hint?: boolean; className?: string; label?: string }) {
  return <Figure drawing={draw(visual, hint)} className={className} label={label} />;
}
