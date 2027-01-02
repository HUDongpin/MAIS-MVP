// Fill a disposable loopback PostgreSQL 16 database with synthetic classroom
// accounts, using the app's own writer so the stored row has the real shape.
// It refuses every other database name, host and port. See README in the report:
// coordination/reports/classroom-save-load-20270102.md
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { LOAD_PASSWORD, assertLoadDatabaseUrl, studentUsername } from "./config.mjs";

const url: string = assertLoadDatabaseUrl(process.env.POSTGRES_URL);
assert.equal(process.env.NODE_ENV, "test", "The seed uses test hooks: run it with NODE_ENV=test.");
assert.equal(process.env.HK_MATH_STORAGE_PROVIDER, "postgres");
assert.equal(process.env.HK_MATH_POSTGRES_HOT_AUTH_TABLES, "true");

const accounts = Number(process.env.LOAD_SEED_ACCOUNTS ?? 230);
const attemptsPerAccount = Number(process.env.LOAD_SEED_ATTEMPTS ?? 20);
const touchedLessonsPerAccount = Number(process.env.LOAD_SEED_LESSONS ?? 3);

const storeModule = await import("../../lib/server/userStore.ts") as any;
const store = storeModule.default ?? storeModule;
const practiceModule = await import("../../lib/server/practiceAttemptStore.ts") as any;
const practice = practiceModule.default ?? practiceModule;
const authModule = await import("../../lib/server/userStore/authSessionPersistence.ts") as any;
const { hashAuthPassword: hashPassword } = authModule.default ?? authModule;
const hooks = store.__userStoreScopedLessonTestHooks;
const clients = store.__userStoreAiTutorPostgresTestHooks;
const sql = postgres(url, { max: 2, prepare: false });

await clients.ensureSchema();
for (const statement of practice.__practiceAttemptStoreTestHooks.postgresStudentActivitySchemaSql()) await sql.unsafe(statement);

const start = Date.parse("2026-12-01T08:00:00.000Z");
const at = (offsetMinutes: number) => new Date(start + offsetMinutes * 60_000).toISOString();
const password = hashPassword(LOAD_PASSWORD);
const ids = Array.from({ length: accounts }, (_, index) => `load-student-${String(index + 1).padStart(3, "0")}`);

// Small batches: the app's own writer has a fixed 5 s statement timeout.
for (let offset = 0; offset < ids.length; offset += 10) {
  const batch = ids.slice(offset, offset + 10);
  await hooks.fullMutate((database: any) => {
    const normalized = hooks.normalize({
      users: batch.map((id, index) => ({ id, username: studentUsername(offset + index + 1), role: "student",
        password_hash: password.hash, password_salt: password.salt, created_at: at(0),
        session_revision: 1, disabled_at: null, password_must_change: false })),
      student_profiles: batch.map((id) => ({ user_id: id, name: id, grade: "P1", curriculum_track: "HK" })),
      user_settings: batch.map((id) => ({ user_id: id, language: "en", theme: "light", selected_grade: "P1", updated_at: at(0) }))
    });
    const own = new Set(batch);
    for (const key of ["users", "student_profiles", "user_settings"]) {
      database[key].push(...normalized[key].filter((record: any) => own.has(record.id ?? record.user_id)));
    }
  });
  process.stdout.write(".");
}

// Canonicalize once, then give every account some finished work.
await hooks.fullMutate(() => {});
await hooks.fullMutate((database: any) => {
  const topics = new Set(database.topics.filter((topic: any) => topic.grade === "P1" && topic.curriculum_track === "HK").map((topic: any) => topic.id));
  const perUser = new Map<string, number>();
  for (const record of database.lesson_progress) {
    if (!record.user_id.startsWith("load-student-") || !topics.has(record.topic_id)) continue;
    const used = perUser.get(record.user_id) ?? 0;
    if (used >= touchedLessonsPerAccount) continue;
    Object.assign(record, { status: "in-progress", mastery: 40 + used * 10, updated_at: at(60 + used) });
    perUser.set(record.user_id, used + 1);
  }
});

const questions = await sql`
  SELECT q.id, q.topic_id FROM public.projection_questions q
  WHERE q.grade = 'P1' AND q.curriculum_track = 'HK' ORDER BY q.id LIMIT 60`;
assert.ok(questions.length, "No P1 HK questions were seeded.");
for (const id of ids) {
  const rows = Array.from({ length: attemptsPerAccount }, (_, index) => {
    const question = questions[index % questions.length];
    return { question, correct: index % 4 !== 0, created_at: at(120 + index) };
  });
  if (!rows.length) break;
  await sql`INSERT INTO practice_attempts ${sql(rows.map((row) => ({ id: randomUUID(), user_id: id, question_id: row.question.id,
    selected_answer: "1", is_correct: row.correct, duration_seconds: 20, grade: "P1", topic_id: row.question.topic_id,
    curriculum_track: "HK", created_at: row.created_at })))}`;
  await sql`INSERT INTO learning_events ${sql(rows.map((row) => ({ id: randomUUID(), user_id: id,
    type: row.correct ? "answer-correct" : "answer-wrong", source: "practice", grade: "P1", topic_id: row.question.topic_id,
    question_id: row.question.id, duration_seconds: 20, created_at: row.created_at })))}`;
}
// The next full save copies the row-table activity into app_state, as in the app.
await hooks.fullMutate(() => {});
await sql`VACUUM FULL public.app_state`;
await sql`VACUUM ANALYZE`;

const [size] = await sql`SELECT octet_length(payload::text) AS text_bytes, pg_column_size(payload) AS stored_bytes,
  jsonb_array_length(payload->'users') AS users FROM public.app_state WHERE id = 'primary'`;
const parts = await sql`SELECT key, octet_length(value::text) AS bytes,
  CASE WHEN jsonb_typeof(value) = 'array' THEN jsonb_array_length(value) END AS records
  FROM public.app_state, jsonb_each(payload) WHERE id = 'primary' ORDER BY 2 DESC LIMIT 8`;
const [projection] = await sql`SELECT count(*)::int AS rows FROM public.projection_lesson_progress`;
console.log(`\n${JSON.stringify({ database: new URL(url).pathname.slice(1), accounts, attemptsPerAccount, ...size, projectionLessonProgressRows: projection.rows, parts: [...parts] }, null, 1)}`);
await practice.__practiceAttemptStoreTestHooks.closePostgresClient();
await clients.closePostgresClients();
await sql.end({ timeout: 3 });
process.exit(0);
