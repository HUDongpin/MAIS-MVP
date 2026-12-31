import {
  dolphinLeapOutcome,
  dolphinLeapRecentLimit,
  dolphinLeapRounds,
  isDolphinLeapLeap,
  isDolphinLeapRoundComplete,
  type DolphinLeapLeap,
  type DolphinLeapProgress
} from "@/lib/dolphinLeap";

export type DolphinLeapPersistenceRecord = {
  student_id: string;
  /** For each round, the numbers of parts that reached the fish. */
  found_parts: number[][];
  recent_leaps: DolphinLeapLeap[];
  updated_at: string;
};

export type DolphinLeapPersistenceDatabase = {
  users: Array<{ id: string; role: string }>;
  dolphin_leap_progress?: DolphinLeapPersistenceRecord[];
};

function cleanLeaps(value: unknown): DolphinLeapLeap[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isDolphinLeapLeap)
    .map(({ round, jumps, parts }) => ({ round, jumps, parts }))
    .slice(-dolphinLeapRecentLimit);
}

function cleanFoundParts(value: unknown): number[][] {
  return dolphinLeapRounds.map(({ target: [numerator, denominator] }, round) => {
    const parts: unknown[] = Array.isArray(value) && Array.isArray(value[round]) ? value[round] : [];
    return [...new Set(parts)].filter((part): part is number =>
      isDolphinLeapLeap({ round, jumps: (numerator * Number(part)) / denominator, parts: part }));
  });
}

export function normalizeDolphinLeapRecords(
  records: DolphinLeapPersistenceRecord[] | undefined,
  now: string
): DolphinLeapPersistenceRecord[] {
  const byStudent = new Map<string, DolphinLeapPersistenceRecord>();
  for (const record of Array.isArray(records) ? records : []) {
    if (typeof record?.student_id !== "string" || !record.student_id) continue;
    const existing = byStudent.get(record.student_id);
    const found = cleanFoundParts(record.found_parts);
    byStudent.set(record.student_id, {
      student_id: record.student_id,
      found_parts: existing
        ? found.map((parts, round) => [...new Set([...existing.found_parts[round], ...parts])])
        : found,
      recent_leaps: [...(existing?.recent_leaps ?? []), ...cleanLeaps(record.recent_leaps)].slice(-dolphinLeapRecentLimit),
      updated_at: typeof record.updated_at === "string" && record.updated_at ? record.updated_at : now
    });
  }
  return [...byStudent.values()];
}

export function dolphinLeapProgressForStudent(
  database: DolphinLeapPersistenceDatabase,
  studentId: string
): DolphinLeapProgress {
  const record = database.dolphin_leap_progress?.find((row) => row.student_id === studentId);
  const found = cleanFoundParts(record?.found_parts);
  return {
    completedRounds: found.flatMap((parts, round) => (isDolphinLeapRoundComplete(round, parts) ? [round] : [])),
    foundParts: found,
    recentLeaps: cleanLeaps(record?.recent_leaps)
  };
}

export function recordDolphinLeapsInPersistence(
  database: DolphinLeapPersistenceDatabase,
  studentId: string,
  leaps: DolphinLeapLeap[],
  now: string
): DolphinLeapProgress {
  database.dolphin_leap_progress ??= [];
  let record = database.dolphin_leap_progress.find((row) => row.student_id === studentId);
  if (!record) {
    record = { student_id: studentId, found_parts: cleanFoundParts(null), recent_leaps: [], updated_at: now };
    database.dolphin_leap_progress.push(record);
  }

  const found = cleanFoundParts(record.found_parts);
  const possibleLeaps = leaps.filter(isDolphinLeapLeap);
  for (const leap of possibleLeaps) {
    if (dolphinLeapOutcome(leap) === "hit" && !found[leap.round].includes(leap.parts)) found[leap.round].push(leap.parts);
  }
  record.found_parts = found;
  record.recent_leaps = cleanLeaps([...cleanLeaps(record.recent_leaps), ...possibleLeaps]);
  record.updated_at = now;
  return dolphinLeapProgressForStudent(database, studentId);
}

export function createDolphinLeapPersistenceStore({
  now = () => new Date(),
  readDatabase,
  mutateDatabase
}: {
  now?: () => Date;
  readDatabase: () => Promise<DolphinLeapPersistenceDatabase>;
  mutateDatabase: <T>(mutator: (database: DolphinLeapPersistenceDatabase) => T | Promise<T>) => Promise<T>;
}) {
  const isStudent = (database: DolphinLeapPersistenceDatabase, studentId: string) =>
    database.users.some((user) => user.id === studentId && user.role === "student");

  return {
    async getDolphinLeapProgress(studentId: string): Promise<DolphinLeapProgress | null> {
      const database = await readDatabase();
      return isStudent(database, studentId) ? dolphinLeapProgressForStudent(database, studentId) : null;
    },
    async recordDolphinLeaps(studentId: string, leaps: DolphinLeapLeap[]): Promise<DolphinLeapProgress | null> {
      return mutateDatabase((database) => isStudent(database, studentId)
        ? recordDolphinLeapsInPersistence(database, studentId, leaps, now().toISOString())
        : null);
    }
  };
}
