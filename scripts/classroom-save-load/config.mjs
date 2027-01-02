// Shared by the seed and the load run. Everything here is synthetic.
export const LOAD_DATABASE = "mais_classroom_load";
const LOAD_DATABASE_PATH = /^\/mais_classroom_load(?:_[a-z0-9]+)?$/u;
const LOAD_DATABASE_NAME = /^mais_classroom_load(?:_[a-z0-9]+)?$/u;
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
  // The driver splits hosts on commas and decodes them, so a comma, an encoded
  // character or a second @ could name another server that URL parsing hides.
  const authority = String(value).slice("postgres://".length).split("/")[0];
  if (/[,%\\\s]/u.test(authority) || authority.split("@").length > 2 || target.protocol !== "postgres:" || target.hostname !== "127.0.0.1" || !LOAD_DATABASE_PATH.test(target.pathname) || target.search) {
    throw new Error(`The classroom save load only uses postgres://…@127.0.0.1:<port>/${LOAD_DATABASE} or a ${LOAD_DATABASE}_<suffix>.`);
  }
  return value;
}

/** Database named by a validated POSTGRES_URL, including an allowed suffix. */
export function loadDatabaseName(value) {
  const name = new URL(assertLoadDatabaseUrl(value)).pathname.slice(1);
  if (!LOAD_DATABASE_NAME.test(name)) {
    throw new Error(`The classroom save load only uses postgres://…@127.0.0.1:<port>/${LOAD_DATABASE} or a ${LOAD_DATABASE}_<suffix>.`);
  }
  return name;
}

/** Quote a validated load-database identifier for statements that cannot bind it. */
export function quoteLoadDatabaseIdent(name) {
  if (typeof name !== "string" || !LOAD_DATABASE_NAME.test(name)) {
    throw new Error(`The classroom save load only uses postgres://…@127.0.0.1:<port>/${LOAD_DATABASE} or a ${LOAD_DATABASE}_<suffix>.`);
  }
  return `"${name}"`;
}

export function parseLoadMatrix(instancesValue, studentsValue) {
  const instances = Number(instancesValue);
  const sizes = String(studentsValue).split(",").map(Number);
  if (!Number.isInteger(instances) || instances < 1 || instances > 4
    || !sizes.length || !sizes.every((size) => Number.isInteger(size) && size >= 1 && size <= 60)) {
    throw new Error("Use 1 to 4 instances and 1 to 60 students.");
  }
  return { instances, sizes };
}

/** Warm-up uses the last seeded account, which must sit outside class seats 1..students. */
export function assertWarmSeatAccounts(accounts, sizes) {
  if (!Number.isInteger(accounts) || accounts <= Math.max(...sizes)) {
    throw new Error("Need more seeded accounts than the largest class so the warm-up seat stays outside the class.");
  }
  return accounts;
}
