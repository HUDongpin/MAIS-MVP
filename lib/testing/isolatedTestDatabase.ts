import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Gives the current test process its own SQLite folder.
 *
 * `node --test` runs each test file in its own process, in parallel. Files that
 * use the same HK_MATH_DB_DIR share one database, and a file that waits more
 * than 5 seconds for another file's write fails with "database is locked".
 *
 * `lib/server/userStore.ts` reads these variables once, when it is loaded, so
 * this must be the FIRST import of a test file that reaches the user store.
 */
const baseDirectory = path.resolve(process.env.HK_MATH_DB_DIR?.trim() || tmpdir());
mkdirSync(baseDirectory, { recursive: true });

export const isolatedTestDatabaseDirectory = mkdtempSync(path.join(baseDirectory, `mais-test-db-${process.pid}-`));

process.env.HK_MATH_DB_DIR = isolatedTestDatabaseDirectory;
// An explicit file path would win over the folder and make the files share again.
delete process.env.HK_MATH_DB_PATH;

process.once("exit", () => {
  rmSync(isolatedTestDatabaseDirectory, { recursive: true, force: true });
});
