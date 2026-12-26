"use client";

import { useId } from "react";
import { textForLanguage } from "@/lib/i18n";
import { serializeMathAngleContract } from "@/lib/mathDiagramGeometry";
import {
  buildCoordinateGridLayout,
  buildDataDisplayLayout,
  buildNumberLineLayout,
  buildPlaneFigureLayout,
  buildSolidFigureLayout,
  buildTenFrameLayout,
  questionDiagramAltText,
  type FigureLabel,
  type FigureTextResolver
} from "@/lib/questionFigure";
import { cn } from "@/lib/utils";
import type {
  CoordinateGridQuestionDiagram,
  DataDisplayQuestionDiagram,
  Language,
  NumberLineQuestionDiagram,
  PlaneFigureQuestionDiagram,
  QuestionDiagram,
  SceneQuestionDiagram,
  SceneTone,
  SolidFigureQuestionDiagram,
  TenFrameCounterTone,
  TenFrameQuestionDiagram
} from "@/types";

export type QuestionFigureVariant = "default" | "day";

type FigureTheme = {
  isDay: boolean;
  mainStroke: string;
  accentStroke: string;
  thinStroke: string;
  plotFillClassName: string;
  shadedFillClassName: string;
  markerClassName: string;
  axisPointMarkerClassName: string;
  centerDotClassName: string;
  pointLabelClassName: string;
  measureLabelClassName: string;
  tickLabelClassName: string;
  axisLabelClassName: string;
};

function figureTheme(variant: QuestionFigureVariant): FigureTheme {
  const isDay = variant === "day";
  return {
    isDay,
    mainStroke: isDay ? "#475569" : "rgb(71 85 105)",
    accentStroke: isDay ? "#0891b2" : "rgb(8 145 178)",
    thinStroke: isDay ? "#64748b" : "rgb(100 116 139)",
    plotFillClassName: isDay ? "fill-white" : "fill-white dark:fill-slate-900",
    shadedFillClassName: isDay ? "fill-cyan-100/80" : "fill-cyan-500/15 dark:fill-cyan-300/20",
    markerClassName: isDay ? "fill-cyan-400 stroke-white stroke-[1.5]" : "fill-violet-600 dark:fill-violet-300",
    axisPointMarkerClassName: isDay ? "fill-pink-500 stroke-white stroke-[1.5]" : "fill-violet-600 dark:fill-violet-300",
    centerDotClassName: isDay ? "fill-slate-700" : "fill-slate-700 dark:fill-slate-100",
    pointLabelClassName: isDay ? "fill-cyan-700 text-[11px] font-black" : "fill-slate-900 text-[13px] font-bold dark:fill-white",
    measureLabelClassName: isDay ? "fill-slate-700 text-[11px] font-black" : "fill-slate-700 text-[11px] font-bold dark:fill-slate-200",
    tickLabelClassName: isDay ? "fill-slate-500 text-[9px]" : "fill-slate-500 text-[10px] dark:fill-slate-300",
    axisLabelClassName: isDay ? "fill-slate-900 text-[11px] font-black" : "fill-slate-500 text-[11px] font-bold dark:fill-slate-300"
  };
}

function figureShellClassName(variant: QuestionFigureVariant, compact: boolean) {
  if (variant === "day") {
    return cn(
      "mx-auto w-full overflow-hidden rounded-[1.35rem] border border-slate-200/90 bg-white shadow-sm dark:border-slate-200/90 dark:bg-white",
      compact ? "mt-4 max-w-[34rem] p-2 sm:max-w-[36rem] sm:p-3" : "mt-5 max-w-[46rem] p-3"
    );
  }
  return "mx-auto mt-5 w-full max-w-[46rem] overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-white/10 dark:bg-slate-950/55";
}

function FigureLabels({ labels, theme }: { labels: FigureLabel[]; theme: FigureTheme }) {
  return (
    <>
      {labels.map((label) => (
        <text
          key={label.key}
          x={label.x}
          y={label.y}
          textAnchor="middle"
          dominantBaseline="central"
          className={label.variant === "point" ? theme.pointLabelClassName : theme.measureLabelClassName}
        >
          {label.text}
        </text>
      ))}
    </>
  );
}

function CoordinateGridFigure({
  diagram,
  theme,
  plotClipId
}: {
  diagram: CoordinateGridQuestionDiagram;
  theme: FigureTheme;
  plotClipId: string;
}) {
  const layout = buildCoordinateGridLayout(diagram);
  const { plot, xTicks, yTicks, xFor, yFor } = layout;
  const isDay = theme.isDay;
  const gridColor = isDay ? "#d8e0ea" : "rgb(203 213 225)";
  const gridOpacity = isDay ? 1 : 0.65;
  const gridStrokeWidth = isDay ? 0.8 : 1;
  const axisStrokeWidth = isDay ? 1.3 : 2;
  const graphStrokeWidth = isDay ? 3.4 : 4;

  return (
    <svg viewBox={`0 0 ${layout.viewBox.width} ${layout.viewBox.height}`} className="h-auto w-full">
      <defs>
        <clipPath id={plotClipId} clipPathUnits="userSpaceOnUse">
          <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} />
        </clipPath>
      </defs>
      <rect data-diagram-plot x={plot.left} y={plot.top} width={plot.width} height={plot.height} rx={isDay ? 0 : 8} className={theme.plotFillClassName} />
      {xTicks.map((tick) => (
        <line key={`x-${tick}`} x1={xFor(tick)} x2={xFor(tick)} y1={plot.top} y2={plot.top + plot.height} stroke={gridColor} strokeWidth={gridStrokeWidth} opacity={gridOpacity} />
      ))}
      {yTicks.map((tick) => (
        <line key={`y-${tick}`} x1={plot.left} x2={plot.left + plot.width} y1={yFor(tick)} y2={yFor(tick)} stroke={gridColor} strokeWidth={gridStrokeWidth} opacity={gridOpacity} />
      ))}
      {layout.showYAxis ? (
        <line x1={xFor(0)} x2={xFor(0)} y1={plot.top} y2={plot.top + plot.height} stroke={theme.mainStroke} strokeWidth={axisStrokeWidth} />
      ) : null}
      {layout.showXAxis ? (
        <line x1={plot.left} x2={plot.left + plot.width} y1={yFor(0)} y2={yFor(0)} stroke={theme.mainStroke} strokeWidth={axisStrokeWidth} />
      ) : null}
      <g data-diagram-plot-series clipPath={`url(#${plotClipId})`}>
        {layout.renderedLines.map(({ line, lineKey, quadraticPath, pointsAttr, showValueMarkers }) => {
          const lineStyle = {
            fill: "none",
            stroke: theme.accentStroke,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            strokeWidth: graphStrokeWidth
          } as const;

          return quadraticPath ? (
            <path data-diagram-plot-mark key={lineKey} d={quadraticPath} {...lineStyle} />
          ) : (
            <g key={lineKey}>
              <polyline data-diagram-plot-mark points={pointsAttr} {...lineStyle} />
              {showValueMarkers ? line.points.map((point, pointIndex) => (
                <circle
                  data-diagram-plot-mark
                  key={`${lineKey}-value-${pointIndex}`}
                  cx={xFor(point.x)}
                  cy={yFor(point.y)}
                  r="3.6"
                  className={isDay ? "fill-pink-500 stroke-white stroke-[1.5]" : "fill-cyan-600 stroke-white stroke-[1.5] dark:fill-cyan-400 dark:stroke-slate-950"}
                />
              )) : null}
            </g>
          );
        })}
      </g>
      {layout.labeledPoints.map((point) => (
        <g key={point.label}>
          <circle
            data-diagram-plot-mark
            clipPath={`url(#${plotClipId})`}
            cx={point.anchor.x}
            cy={point.anchor.y}
            r="5"
            className={isDay && point.onXAxis ? theme.axisPointMarkerClassName : theme.markerClassName}
          />
          <text
            x={point.placement.x}
            y={point.placement.y}
            textAnchor="middle"
            dominantBaseline="central"
            className={theme.pointLabelClassName}
          >
            {point.label}
          </text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={`x-label-${tick}`} x={xFor(tick)} y={plot.top + plot.height + 16} textAnchor="middle" className={theme.tickLabelClassName}>
          {tick}
        </text>
      ))}
      {yTicks.map((tick) => (
        <text key={`y-label-${tick}`} x={plot.left - 10} y={yFor(tick) + 4} textAnchor="end" className={theme.tickLabelClassName}>
          {tick}
        </text>
      ))}
      <text x={plot.left + plot.width + 14} y={yFor(0) + 4} className={theme.axisLabelClassName}>
        x
      </text>
      <text x={theme.isDay ? xFor(0) : xFor(0) - 4} y={plot.top - 7} textAnchor={theme.isDay ? "middle" : "end"} className={theme.axisLabelClassName}>
        y
      </text>
    </svg>
  );
}

function PlaneFigureView({
  diagram,
  theme,
  textFor
}: {
  diagram: PlaneFigureQuestionDiagram;
  theme: FigureTheme;
  textFor: FigureTextResolver;
}) {
  const layout = buildPlaneFigureLayout(diagram, textFor);

  return (
    <svg viewBox={`0 0 ${layout.viewBox.width} ${layout.viewBox.height}`} className="h-auto w-full">
      <rect x={0} y={0} width={layout.viewBox.width} height={layout.viewBox.height} rx={theme.isDay ? 0 : 8} className={theme.plotFillClassName} />
      {layout.polygons.map((polygon) => (
        <polygon
          key={polygon.key}
          points={polygon.pointsAttr}
          className={polygon.shaded ? theme.shadedFillClassName : "fill-none"}
          stroke={theme.mainStroke}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
      {layout.circles.map((circle) => (
        <circle key={circle.key} cx={circle.cx} cy={circle.cy} r={circle.r} fill="none" stroke={theme.mainStroke} strokeWidth={2} />
      ))}
      {layout.segments.map((segment) => (
        <line
          key={segment.key}
          x1={segment.x1}
          y1={segment.y1}
          x2={segment.x2}
          y2={segment.y2}
          stroke={theme.mainStroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={segment.dashed ? "5 4" : undefined}
        />
      ))}
      {layout.decorationStrokes.map((stroke) => (
        <line key={stroke.key} x1={stroke.x1} y1={stroke.y1} x2={stroke.x2} y2={stroke.y2} stroke={theme.accentStroke} strokeWidth={1.6} strokeLinecap="round" />
      ))}
      {layout.anglePaths.map((arc) => (
        <path
          key={arc.key}
          data-diagram-angle-arc={arc.kind === "arc" ? "true" : undefined}
          data-diagram-right-angle={arc.kind === "right-angle" ? "true" : undefined}
          data-math-angle-contract={serializeMathAngleContract(arc.contract)}
          d={arc.d}
          fill="none"
          stroke={theme.accentStroke}
          strokeWidth={1.8}
          strokeLinecap="butt"
        />
      ))}
      {layout.centerDots.map((dot) => (
        <circle key={dot.key} cx={dot.x} cy={dot.y} r={2.2} className={theme.centerDotClassName} />
      ))}
      {layout.markers.map((marker) => (
        <circle key={marker.key} cx={marker.x} cy={marker.y} r={3.4} className={theme.markerClassName} />
      ))}
      <FigureLabels labels={layout.labels} theme={theme} />
    </svg>
  );
}

function NumberLineView({
  diagram,
  theme,
  textFor
}: {
  diagram: NumberLineQuestionDiagram;
  theme: FigureTheme;
  textFor: FigureTextResolver;
}) {
  const layout = buildNumberLineLayout(diagram, textFor);

  return (
    <svg viewBox={`0 0 ${layout.viewBox.width} ${layout.viewBox.height}`} className="h-auto w-full">
      <rect x={0} y={0} width={layout.viewBox.width} height={layout.viewBox.height} rx={theme.isDay ? 0 : 8} className={theme.plotFillClassName} />
      <line x1={layout.axis.x1} y1={layout.axis.y} x2={layout.axis.x2} y2={layout.axis.y} stroke={theme.mainStroke} strokeWidth={2} />
      {layout.arrowPaths.map((path, index) => (
        <path key={`arrow-${index}`} d={path} fill="none" stroke={theme.mainStroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {layout.ticks.map((tick) => (
        <g key={tick.key}>
          <line x1={tick.x} y1={tick.y1} x2={tick.x} y2={tick.y2} stroke={theme.mainStroke} strokeWidth={1.4} />
          {tick.labelText ? (
            <text x={tick.x} y={tick.labelY} textAnchor="middle" className={theme.tickLabelClassName}>
              {tick.labelText}
            </text>
          ) : null}
        </g>
      ))}
      {layout.highlights.map((highlight) => (
        <line key={highlight.key} x1={highlight.x1} y1={highlight.y} x2={highlight.x2} y2={highlight.y} stroke={theme.accentStroke} strokeWidth={3.2} strokeLinecap="round" />
      ))}
      {layout.highlightCaps.map((cap) => (
        <line key={cap.key} x1={cap.x} y1={cap.y1} x2={cap.x} y2={cap.y2} stroke={theme.accentStroke} strokeWidth={2} strokeLinecap="round" />
      ))}
      {layout.points.map((point) => (
        <circle
          key={point.key}
          cx={point.x}
          cy={point.y}
          r={4.6}
          className={point.marker === "open" ? cn(theme.plotFillClassName) : theme.markerClassName}
          stroke={point.marker === "open" ? theme.accentStroke : undefined}
          strokeWidth={point.marker === "open" ? 2 : undefined}
        />
      ))}
      <FigureLabels labels={layout.labels} theme={theme} />
    </svg>
  );
}

function SolidFigureView({
  diagram,
  theme,
  textFor
}: {
  diagram: SolidFigureQuestionDiagram;
  theme: FigureTheme;
  textFor: FigureTextResolver;
}) {
  const layout = buildSolidFigureLayout(diagram, textFor);

  return (
    <svg viewBox={`0 0 ${layout.viewBox.width} ${layout.viewBox.height}`} className="h-auto w-full">
      <rect x={0} y={0} width={layout.viewBox.width} height={layout.viewBox.height} rx={theme.isDay ? 0 : 8} className={theme.plotFillClassName} />
      {layout.circles.map((circle) => (
        <circle key={circle.key} cx={circle.cx} cy={circle.cy} r={circle.r} fill="none" stroke={theme.mainStroke} strokeWidth={2} />
      ))}
      {layout.paths.map((path) => (
        <path
          key={path.key}
          d={path.d}
          fill="none"
          stroke={theme.mainStroke}
          strokeWidth={path.dashed ? 1.5 : 2}
          strokeDasharray={path.dashed ? "5 4" : undefined}
          strokeLinecap="round"
        />
      ))}
      {layout.strokes.map((stroke) => (
        <line
          key={stroke.key}
          x1={stroke.x1}
          y1={stroke.y1}
          x2={stroke.x2}
          y2={stroke.y2}
          stroke={stroke.thin ? theme.thinStroke : theme.mainStroke}
          strokeWidth={stroke.thin ? 1.3 : stroke.dashed ? 1.5 : 2}
          strokeDasharray={stroke.dashed ? "5 4" : undefined}
          strokeLinecap="round"
        />
      ))}
      {layout.centerDots.map((dot) => (
        <circle key={dot.key} cx={dot.x} cy={dot.y} r={2.2} className={theme.centerDotClassName} />
      ))}
      <FigureLabels labels={layout.labels} theme={theme} />
    </svg>
  );
}

/**
 * Counter fills. Kept as literal hex rather than Tailwind classes because the
 * tone a spec names ("red") has to be the colour a learner sees and the colour
 * the alt text says — one table, no theme-dependent drift.
 */
const tenFrameToneFills: Record<TenFrameCounterTone, { day: string; night: string }> = {
  red: { day: "#e23b3b", night: "#f26d6d" },
  blue: { day: "#2f6bec", night: "#6d97f5" },
  orange: { day: "#f2601f", night: "#f5854f" },
  green: { day: "#0f9d58", night: "#3fbf7f" },
  purple: { day: "#8b46d6", night: "#ab74e6" },
  yellow: { day: "#e0a106", night: "#f0c53c" }
};

function TenFrameView({
  diagram,
  theme,
  textFor
}: {
  diagram: TenFrameQuestionDiagram;
  theme: FigureTheme;
  textFor: FigureTextResolver;
}) {
  const layout = buildTenFrameLayout(diagram, textFor);
  const isDay = theme.isDay;
  const frameStroke = isDay ? "#dbe2ec" : "rgb(148 163 184)";
  const emptyFill = isDay ? "#eef1f7" : "rgba(148, 163, 184, 0.22)";
  const counterHalo = isDay ? "#ffffff" : "rgba(15, 23, 42, 0.85)";
  const fillFor = (tone: TenFrameCounterTone) => (isDay ? tenFrameToneFills[tone].day : tenFrameToneFills[tone].night);

  return (
    <div className="grid gap-3">
      {/*
        Frames wrap rather than sharing one viewBox. Side by side when there is
        room; stacked when their 13rem flex basis no longer fits. `min-w-0`
        still lets one frame shrink inside an exceptionally narrow phone shell
        instead of being clipped by it.
      */}
      <div className="flex flex-wrap items-start justify-center gap-3 sm:gap-4">
        {layout.frames.map((frame) => (
          <svg
            key={frame.key}
            viewBox={`0 0 ${frame.viewBox.width} ${frame.viewBox.height}`}
            // Counters stay finger-sized instead of ballooning to fill the
            // figure shell the way a coordinate grid wants to.
            style={{ maxWidth: `${frame.viewBox.width * 1.8}px` }}
            className="h-auto min-w-0 w-full basis-[13rem] flex-1"
          >
            <rect
              x={frame.frame.x}
              y={frame.frame.y}
              width={frame.frame.width}
              height={frame.frame.height}
              rx={12}
              className={theme.plotFillClassName}
              stroke={frameStroke}
              strokeWidth={2}
            />
            {frame.cells.map((cell) => (
              <circle
                key={cell.key}
                cx={cell.cx}
                cy={cell.cy}
                r={cell.r}
                fill={cell.tone ? fillFor(cell.tone) : emptyFill}
                stroke={cell.tone ? counterHalo : "none"}
                strokeWidth={cell.tone ? 2.5 : 0}
              />
            ))}
          </svg>
        ))}
      </div>
      {layout.legend.length ? (
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          {layout.legend.map((entry) => (
            <li key={entry.key} className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: fillFor(entry.tone) }}
              />
              {entry.text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function DataDisplayView({
  diagram,
  theme,
  textFor
}: {
  diagram: DataDisplayQuestionDiagram;
  theme: FigureTheme;
  textFor: FigureTextResolver;
}) {
  const layout = buildDataDisplayLayout(diagram, textFor);
  const isDay = theme.isDay;
  const gridColor = isDay ? "#d8e0ea" : "rgb(203 213 225)";
  const gridOpacity = isDay ? 1 : 0.65;
  const markArm = 4.5;

  return (
    <div className="grid gap-2">
      <svg viewBox={`0 0 ${layout.viewBox.width} ${layout.viewBox.height}`} className="h-auto w-full">
        <rect x={0} y={0} width={layout.viewBox.width} height={layout.viewBox.height} rx={isDay ? 0 : 8} className={theme.plotFillClassName} />
        {layout.titleText ? (
          <text x={layout.viewBox.width / 2} y={16} textAnchor="middle" className={theme.axisLabelClassName}>
            {layout.titleText}
          </text>
        ) : null}
        {layout.pictureRows.map((row) => (
          <g key={row.key}>
            <text x={row.labelX} y={row.labelY} textAnchor="end" dominantBaseline="central" className={theme.measureLabelClassName}>
              {row.labelText}
            </text>
            {row.symbols.map((symbol) => (
              <circle
                data-diagram-plot-mark
                key={symbol.key}
                cx={symbol.cx}
                cy={symbol.cy}
                r={symbol.r}
                fill={theme.accentStroke}
                stroke={isDay ? "#ffffff" : "rgba(15, 23, 42, 0.85)"}
                strokeWidth={1.5}
              />
            ))}
          </g>
        ))}
        {layout.valueTicks.map((tick) => (
          <g key={tick.key}>
            <line x1={tick.x1} x2={tick.x2} y1={tick.y} y2={tick.y} stroke={gridColor} strokeWidth={1} opacity={gridOpacity} />
            <text x={tick.x1 - 6} y={tick.y + 3} textAnchor="end" className={theme.tickLabelClassName}>
              {tick.labelText}
            </text>
          </g>
        ))}
        {layout.bars.map((bar) => (
          <g key={bar.key}>
            <rect data-diagram-plot-mark x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx={2} fill={theme.accentStroke} />
            <text x={bar.labelX} y={bar.labelY} textAnchor="middle" className={theme.tickLabelClassName}>
              {bar.labelText}
            </text>
          </g>
        ))}
        {diagram.display === "bar-graph" && layout.valueTicks.length ? (
          <line
            x1={layout.valueTicks[0].x1}
            x2={layout.valueTicks[0].x1}
            y1={layout.valueTicks[layout.valueTicks.length - 1].y}
            y2={layout.valueTicks[0].y}
            stroke={theme.mainStroke}
            strokeWidth={1.6}
          />
        ) : null}
        {diagram.display === "bar-graph" && layout.unitText ? (
          <text x={layout.viewBox.width / 2} y={layout.viewBox.height - 4} textAnchor="middle" className={theme.tickLabelClassName}>
            {layout.unitText}
          </text>
        ) : null}
        {layout.axis ? (
          <line x1={layout.axis.x1} x2={layout.axis.x2} y1={layout.axis.y} y2={layout.axis.y} stroke={theme.mainStroke} strokeWidth={2} />
        ) : null}
        {layout.ticks.map((tick) => (
          <g key={tick.key}>
            <line x1={tick.x} x2={tick.x} y1={tick.y1} y2={tick.y2} stroke={theme.mainStroke} strokeWidth={1.4} />
            {tick.labelText ? (
              <text x={tick.x} y={tick.labelY} textAnchor="middle" className={theme.tickLabelClassName}>
                {tick.labelText}
              </text>
            ) : null}
          </g>
        ))}
        {layout.marks.map((mark) => (
          <g data-diagram-plot-mark key={mark.key}>
            <line x1={mark.x - markArm} x2={mark.x + markArm} y1={mark.y - markArm} y2={mark.y + markArm} stroke={theme.accentStroke} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={mark.x - markArm} x2={mark.x + markArm} y1={mark.y + markArm} y2={mark.y - markArm} stroke={theme.accentStroke} strokeWidth={2.2} strokeLinecap="round" />
          </g>
        ))}
        {diagram.display === "line-plot" && layout.unitText ? (
          <text x={layout.viewBox.width / 2} y={layout.viewBox.height - 6} textAnchor="middle" className={theme.axisLabelClassName}>
            {layout.unitText}
          </text>
        ) : null}
      </svg>
      {layout.legendText ? (
        <p className={isDay ? "text-center text-xs font-bold text-slate-700" : "text-center text-xs font-bold text-slate-700 dark:text-slate-200"}>{layout.legendText}</p>
      ) : null}
    </div>
  );
}

/** Literal class names so Tailwind keeps them; the `day` shell stays white in dark mode. */
const sceneToneClasses: Record<SceneTone, { day: string; night: string }> = {
  main: { day: "text-slate-600", night: "text-slate-600 dark:text-slate-200" },
  muted: { day: "text-slate-500", night: "text-slate-500 dark:text-slate-400" },
  grid: { day: "text-slate-300", night: "text-slate-300 dark:text-slate-700" },
  accent: { day: "text-cyan-700", night: "text-cyan-700 dark:text-cyan-300" },
  red: { day: "text-red-600", night: "text-red-600 dark:text-red-400" },
  blue: { day: "text-blue-600", night: "text-blue-600 dark:text-blue-400" },
  green: { day: "text-emerald-600", night: "text-emerald-600 dark:text-emerald-400" },
  orange: { day: "text-orange-600", night: "text-orange-600 dark:text-orange-400" },
  purple: { day: "text-purple-600", night: "text-purple-600 dark:text-purple-400" }
};

function sceneArrowHead(from: [number, number], tip: [number, number]) {
  const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const wing = (turn: number) => `${tip[0] - 8 * Math.cos(angle + turn)} ${tip[1] - 8 * Math.sin(angle + turn)}`;
  return `M ${wing(0.45)} L ${tip[0]} ${tip[1]} L ${wing(-0.45)}`;
}

function SceneView({ diagram, theme, textFor }: { diagram: SceneQuestionDiagram; theme: FigureTheme; textFor: FigureTextResolver }) {
  const toneClass = (tone: SceneTone) => (theme.isDay ? sceneToneClasses[tone].day : sceneToneClasses[tone].night);
  const haloClass = theme.isDay ? "stroke-white" : "stroke-white dark:stroke-slate-900";

  return (
    <svg viewBox={`0 0 ${diagram.width} ${diagram.height}`} className="h-auto w-full">
      <rect x={0} y={0} width={diagram.width} height={diagram.height} rx={theme.isDay ? 0 : 8} className={theme.plotFillClassName} />
      {diagram.elements.map((element, index) => {
        if (element.type === "text") {
          return (
            <g key={index} className={toneClass(element.tone ?? "main")}>
              <text
                x={element.x}
                y={element.y}
                fontSize={element.size ?? 11}
                fontWeight={700}
                textAnchor={element.anchor ?? "middle"}
                dominantBaseline="central"
                fill="currentColor"
                strokeWidth={3}
                strokeLinejoin="round"
                paintOrder="stroke"
                className={haloClass}
              >
                {textFor(element.text)}
              </text>
            </g>
          );
        }

        const stroke = element.stroke ?? "main";
        const outline = {
          stroke: stroke === "none" ? "none" : "currentColor",
          strokeWidth: element.width ?? 1.8,
          className: stroke === "none" ? undefined : toneClass(stroke)
        };

        if (element.type === "circle") {
          const shape = { cx: element.cx, cy: element.cy, r: element.r };
          return (
            <g key={index} data-diagram-plot-mark>
              {element.fill === "open" ? <circle {...shape} className={theme.plotFillClassName} /> : null}
              {element.fill && element.fill !== "open" ? (
                <circle
                  {...shape}
                  fill="currentColor"
                  fillOpacity={element.fill.style === "soft" ? 0.2 : 1}
                  className={toneClass(element.fill.tone)}
                />
              ) : null}
              <circle {...shape} fill="none" {...outline} />
            </g>
          );
        }

        const { points } = element;
        const d = `M ${points.map(([x, y]) => `${x} ${y}`).join(" L ")}${element.closed ? " Z" : ""}`;
        return (
          <g key={index} data-diagram-plot-mark>
            {element.fill ? <path d={d} fill="currentColor" fillOpacity={0.22} className={toneClass(element.fill)} /> : null}
            <path
              d={d}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={element.dashed ? "5 4" : undefined}
              {...outline}
            />
            {element.arrow ? (
              <path d={sceneArrowHead(points[points.length - 2], points[points.length - 1])} fill="none" strokeLinecap="round" {...outline} />
            ) : null}
            {element.arrow === "both" ? (
              <path d={sceneArrowHead(points[1], points[0])} fill="none" strokeLinecap="round" {...outline} />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

type QuestionFigureProps = {
  diagram: QuestionDiagram;
  variant?: QuestionFigureVariant;
  compact?: boolean;
  language?: Language;
};

export function QuestionFigure({ diagram, variant = "default", compact = false, language = "en" }: QuestionFigureProps) {
  const plotClipId = `question-plot-${useId().replace(/:/gu, "")}`;
  const theme = figureTheme(variant);
  const textFor: FigureTextResolver = (value) => (typeof value === "string" ? value : textForLanguage(value, language));
  const altText = textForLanguage(questionDiagramAltText(diagram), language);

  return (
    <div
      className={figureShellClassName(variant, compact)}
      role="img"
      aria-label={altText}
      data-question-figure
      data-diagram-kind={diagram.kind}
    >
      {diagram.kind === "scene" ? <SceneView diagram={diagram} theme={theme} textFor={textFor} /> : null}
      {diagram.kind === "coordinate-grid" ? <CoordinateGridFigure diagram={diagram} theme={theme} plotClipId={plotClipId} /> : null}
      {diagram.kind === "plane-figure" ? <PlaneFigureView diagram={diagram} theme={theme} textFor={textFor} /> : null}
      {diagram.kind === "number-line" ? <NumberLineView diagram={diagram} theme={theme} textFor={textFor} /> : null}
      {diagram.kind === "solid-figure" ? <SolidFigureView diagram={diagram} theme={theme} textFor={textFor} /> : null}
      {diagram.kind === "ten-frame" ? <TenFrameView diagram={diagram} theme={theme} textFor={textFor} /> : null}
      {diagram.kind === "data-display" ? <DataDisplayView diagram={diagram} theme={theme} textFor={textFor} /> : null}
    </div>
  );
}
