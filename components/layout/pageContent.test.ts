import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// See PageContent.tsx: a page held directly by an HTML tag can fail to start up.
test("pages sit inside PageContent, not directly inside a layout's HTML tag", () => {
  const root = readFileSync("app/layout.tsx", "utf8");
  assert.match(root, /<main[^>]*>\s*<PageContent>\{children\}<\/PageContent>\s*<\/main>/);
  const parent = readFileSync("components/parent/ParentShell.tsx", "utf8");
  assert.match(parent, /<div[^>]*>\s*<PageContent>\{childrenContent\}<\/PageContent>\s*<\/div>/);
});
