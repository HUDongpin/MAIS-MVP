// Shared by the seed and the load run. Everything here is synthetic.
export const LOAD_DATABASE = "mais_classroom_load";
// Password of throwaway accounts that exist only in the disposable database.
export const LOAD_PASSWORD = "synthetic-classroom-load";

export function studentUsername(seat) {
  return `load.student.${String(seat).padStart(3, "0")}`;
}

/** Accept only the disposable loopback database, never an ambient target. */
export function assertLoadDatabaseUrl(value) {
  let target;
  try {
    target = new URL(value ?? "");
  } catch {
    throw new Error("The classroom save load needs POSTGRES_URL for its disposable local database.");
  }
  if (target.protocol !== "postgres:" || target.hostname !== "127.0.0.1" || !/^\/mais_classroom_load(?:_[a-z0-9]+)?$/u.test(target.pathname) || target.search) {
    throw new Error(`The classroom save load only uses postgres://…@127.0.0.1:<port>/${LOAD_DATABASE} or a ${LOAD_DATABASE}_<suffix>.`);
  }
  return value;
}
