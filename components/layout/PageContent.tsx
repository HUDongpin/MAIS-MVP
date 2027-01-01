"use client";

import type { ReactNode } from "react";

/**
 * Sits between a layout's HTML tag and the page inside it. It draws nothing.
 *
 * While a page starts up, part of it may still be waiting for a script. If an
 * HTML tag holds the waiting part directly, the React inside Next 15.5 retries
 * that tag without going back to its start in the server's HTML, reports a
 * mismatch (error #418) and draws the whole page again. A component can be
 * retried safely. React 19.3 fixes the retry, so this can go after Next 16.
 */
export function PageContent({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
