import type { LocalizedText } from "@/types";

export type Translate = (text: LocalizedText) => string;
export type Blanks = Record<string, string | number>;

export const text = (en: string, zh: string, zhHans: string): LocalizedText => ({ en, zh, zhHans });

/** Fills {name} blanks in a translated line. */
export const fillText = (template: string, values: Blanks) =>
  template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

/** A real minus sign, so that −3 reads and prints as one number. */
export const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));
