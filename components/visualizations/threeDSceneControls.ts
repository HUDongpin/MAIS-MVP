/**
 * Controls for 3D scenes that a lab assigns explicitly, where the scene is not
 * the 3D form of the lab's 2D template. The template's own slider names would be
 * false there: "x component" does not describe the tilt of a plane cutting a
 * cone, and "Hour" does not describe the fold angle of a net. The scene builder
 * reads its parameters from these functions, so label, read-out and drawing
 * cannot drift apart.
 */
import { relationAndNumber, vectorComponents } from "@/components/visualizations/configuredVisualizationLabModel";
import type { ThreeDFamilyId } from "@/components/visualizations/three/threeDSceneTypes";
import { clamp, formatNumber } from "@/lib/math";
import type { LocalizedText } from "@/types";

/** Fold (slider, 10 degrees a step), flat net, closed solid. */
export function solidNetParameters(value: number, comparison: number, mode: number) {
  return {
    foldAngleDegrees: mode === 1 ? 0 : mode === 2 ? 90 : clamp(value * 10, 0, 90),
    scale: 0.75 + clamp(comparison, 0, 12) * 0.04
  };
}

export function projectionSolidSize(value: number, comparison: number) {
  return {
    depth: 0.9,
    height: 0.5 + clamp(comparison, 0, 10) * 0.1,
    width: 0.5 + clamp(value, 0, 10) * 0.09
  };
}

/** The plane y = mx + k that cuts the cone x^2 + z^2 = y^2. */
export function conicPlane(value: number, comparison: number, mode: number) {
  const size = clamp(value, 0, 10);
  const tilt = clamp(comparison, 0, 10);
  if (mode === 1) return { k: 0.4 + size * 0.05, m: 1 };
  if (mode === 2) return { k: 0.4 + size * 0.05, m: 1.5 + tilt * 0.1 };
  const m = 0.1 + tilt * 0.06;
  return { k: (1 + size * 0.08) * (1 - m), m };
}

export function optimizationParameters(value: number, comparison: number) {
  return { curvature: 0.15 + clamp(value, 0, 10) * 0.04, slope: (clamp(comparison, 0, 10) - 5) / 20 };
}

/** Both dials are tenths of a whole; the marks at risk are mastery x (1 - accuracy). */
export function examStrategyParameters(value: number, comparison: number) {
  return { accuracy: clamp(Math.round(comparison), 0, 10) / 10, mastery: clamp(Math.round(value), 0, 10) / 10 };
}

/** Readiness at the start of the bridge and the further readiness still needed. */
export function crosswalkParameters(value: number, comparison: number) {
  return { gap: clamp(comparison, 0, 10) / 20, start: clamp(value, 0, 10) / 10 };
}

export type SceneControls = {
  comparisonDisplay: string;
  comparisonLabel: LocalizedText;
  modeLabels: LocalizedText[];
  valueDisplay: string;
  valueLabel: LocalizedText;
};

/** Null when the lab's template already names the scene's parameters correctly. */
export function sceneControlsForFamily(
  familyId: ThreeDFamilyId,
  value: number,
  comparison: number,
  mode: number
): SceneControls | null {
  if (familyId === "three-solid-nets-folding") {
    const { foldAngleDegrees, scale } = solidNetParameters(value, comparison, mode);
    return {
      comparisonDisplay: `x${formatNumber(scale, 2)}`,
      comparisonLabel: { en: "Size", zh: "大小", zhHans: "大小" },
      modeLabels: [
        { en: "Fold", zh: "摺疊", zhHans: "折叠" },
        { en: "Flat net", zh: "展開圖", zhHans: "展开图" },
        { en: "Closed solid", zh: "立體", zhHans: "立体" }
      ],
      valueDisplay: `${foldAngleDegrees} deg`,
      valueLabel: { en: "Fold angle", zh: "摺疊角度", zhHans: "折叠角度" }
    };
  }
  if (familyId === "three-projection-views") {
    const { height, width } = projectionSolidSize(value, comparison);
    return {
      comparisonDisplay: formatNumber(height, 2),
      comparisonLabel: { en: "Solid height", zh: "立體高度", zhHans: "立体高度" },
      modeLabels: [{ en: "Front, top and side views", zh: "前視、俯視及側視圖", zhHans: "主视图、俯视图和左视图" }],
      valueDisplay: formatNumber(width, 2),
      valueLabel: { en: "Solid width", zh: "立體闊度", zhHans: "立体宽度" }
    };
  }
  if (familyId === "three-conic-sections-deep") {
    const { k, m } = conicPlane(value, comparison, mode);
    return {
      comparisonDisplay: `m=${formatNumber(m, 2)}`,
      comparisonLabel: { en: "Slope of cutting plane", zh: "截面斜率", zhHans: "截面斜率" },
      modeLabels: [
        { en: "Ellipse", zh: "橢圓", zhHans: "椭圆" },
        { en: "Parabola", zh: "拋物線", zhHans: "抛物线" },
        { en: "Hyperbola", zh: "雙曲線", zhHans: "双曲线" }
      ],
      valueDisplay: `k ${relationAndNumber(k)}`,
      valueLabel: { en: "Plane height at the axis", zh: "截面在軸上的高度", zhHans: "截面在轴上的高度" }
    };
  }
  if (familyId === "three-space-vectors-lines-planes") {
    const { x, y } = vectorComponents(value, comparison);
    return {
      comparisonDisplay: `${y}`,
      comparisonLabel: { en: "y component of d", zh: "d 的 y 分量", zhHans: "d 的 y 分量" },
      modeLabels: [{ en: "Line and plane", zh: "直線與平面", zhHans: "直线与平面" }],
      valueDisplay: `${x}`,
      valueLabel: { en: "x component of d", zh: "d 的 x 分量", zhHans: "d 的 x 分量" }
    };
  }
  if (familyId === "three-optimization-modeling") {
    const { curvature, slope } = optimizationParameters(value, comparison);
    return {
      comparisonDisplay: formatNumber(slope, 2),
      comparisonLabel: { en: "Constraint slope", zh: "約束線斜率", zhHans: "约束线斜率" },
      modeLabels: [{ en: "Constrained maximum", zh: "約束下的最大值", zhHans: "约束下的最大值" }],
      // The surface is a dome: height - curvature * (x - x0)^2 - ...
      valueDisplay: formatNumber(-curvature, 2),
      valueLabel: { en: "x-squared coefficient", zh: "x 平方項係數", zhHans: "x 平方项系数" }
    };
  }
  if (familyId === "three-exam-strategy-capstone") {
    const { accuracy, mastery } = examStrategyParameters(value, comparison);
    return {
      comparisonDisplay: formatNumber(accuracy, 1),
      comparisonLabel: { en: "Accuracy a", zh: "準確率 a", zhHans: "准确率 a" },
      modeLabels: [{ en: "Strategy map", zh: "策略圖", zhHans: "策略图" }],
      valueDisplay: formatNumber(mastery, 1),
      valueLabel: { en: "Concept mastery c", zh: "概念掌握 c", zhHans: "概念掌握 c" }
    };
  }
  if (familyId === "three-curriculum-crosswalk-map") {
    const { gap, start } = crosswalkParameters(value, comparison);
    return {
      comparisonDisplay: formatNumber(gap, 2),
      comparisonLabel: { en: "Readiness gap", zh: "準備差距", zhHans: "准备差距" },
      modeLabels: [{ en: "Topic map", zh: "課題圖", zhHans: "课题图" }],
      valueDisplay: formatNumber(start, 2),
      valueLabel: { en: "Starting readiness", zh: "起始準備度", zhHans: "起始准备度" }
    };
  }
  return null;
}
