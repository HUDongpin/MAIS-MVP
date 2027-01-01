import { Fragment, type ReactNode } from "react";
import styles from "./gameKit.module.css";
import { fillText, text, type Translate } from "./text";

export * from "./text";

/** The same, for blanks that are drawn, such as stacked fractions. */
export function fill(template: string, values: Record<string, ReactNode>) {
  return template.split(/\{(\w+)\}/).map((piece, index) => (
    <Fragment key={index}>{index % 2 ? values[piece] : piece}</Fragment>
  ));
}

export function Fraction({ top, bottom, t }: { top: number; bottom: number; t: Translate }) {
  return (
    <span className={styles.fraction} role="img" aria-label={fillText(t(text("{top} over {bottom}", "{bottom} 分之 {top}", "{bottom} 分之 {top}")), { top, bottom })}>
      <span>{top}</span><span>{bottom}</span>
    </span>
  );
}
