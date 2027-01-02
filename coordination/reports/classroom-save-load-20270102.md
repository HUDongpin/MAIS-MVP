# How many students can save at the same time

- Date: 2027-01-02
- Measured commit: `fb9ad85f5` (the PR 358 merge), local production build
- Lane: A11 (load evidence) for A08 (storage). Related backlog items: BK-11 and BK-19
- Scope: measurement only. No storage code changed.

## Answer

**Saves start to fail with 2 students, as soon as one of them opens or finishes a lesson while the other is working.** In three one-minute runs with 2 students, 6 of 23 practice answers and 3 of 12 lesson saves were lost. There is no class size that is safe today if lessons are in use.

- With 10 students in the middle of a lesson, about 3 in 10 practice answers are not saved. With 30 it is almost half.
- When a class of 30 opens and finishes a lesson together, 78% of lesson saves and 63% of answers fail.
- Practice alone is safe. 60 students sending only answers and learning events lost none of 480 saves.
- The cause is the length of one lesson save. It takes about 3.6 seconds with nobody else on the site, and other saves give up after 1 second.

The storage redesign is therefore urgent for any class that uses lessons. **Move `lesson_progress` first, and give lesson saves their own small transaction.** Making the shared row smaller is not enough.

## What the saves really wait on

The task assumed that every save locks the one `app_state` row. The code and the database log show something different:

| Save | Where it is stored | What it waited on when it failed |
|---|---|---|
| Practice answer | Its own tables | The `mais:student-activity` advisory lock |
| Learning event | Its own table | The same advisory lock |
| Lesson open or finish | The `app_state` row, plus the sign-in, activity and projection tables | A `SHARE ROW EXCLUSIVE` lock on nine tables, taken before the row lock |

A lesson save takes the activity lock exclusively, and answers and events need a shared hold on it. So one student opening a lesson stops every student's answers until that save ends. No run logged a timeout on the `app_state` row itself, because lesson saves already queue at the table lock.

A failed answer returns HTTP 200 with `persisted: false`. Monitoring that counts only HTTP errors will not see it. The practice page does tell the student that the answer was not saved. A failed "lesson opened" save shows the student nothing.

## Results

Three app copies shared one database. Each run lasted one minute. "Failed" includes any save without a confirmed result within 30 seconds.

### Middle of a lesson

Each student answers every 10 to 20 seconds, and opens or finishes a lesson about once every 2.5 minutes.

| Students | Runs | Answers not saved | Lesson saves failed | Events failed |
|---|---|---|---|---|
| 2 | 2 | 0 of 16 (0%) | none sent | 0 of 16 (0%) |
| 5 | 2 | 2 of 41 (5%) | 2 of 8 (25%) | 0 of 39 (0%) |
| 10 | 3 | 37 of 118 (31%) | 1 of 17 (6%) | 2 of 81 (2%) |
| 30 | 3 | 165 of 361 (46%) | 13 of 39 (33%) | 13 of 196 (7%) |
| 60 | 3 | 410 of 723 (57%) | 34 of 70 (49%) | 78 of 313 (25%) |

Save times, failed saves included:

| Students | Answer p50 | Answer p95 | Lesson p50 | Lesson p95 | Lock timeouts | Row as text, at end |
|---|---|---|---|---|---|---|
| 2 | 0.04 s | 0.10 s | - | - | 0 | 4.83 MB |
| 5 | 0.03 s | 0.70 s | 3.71 s | 4.13 s | 4 | 4.86 MB |
| 10 | 0.03 s | 1.04 s | 3.98 s | 5.47 s | 40 | 4.87 to 4.89 MB |
| 30 | 0.70 s | 1.04 s | 3.92 s | 9.17 s | 191 | 4.92 to 4.96 MB |
| 60 | 1.01 s | 1.05 s | 4.17 s | 7.60 s | 522 | 4.97 to 5.04 MB |

The two runs with 2 students happened to contain no lesson save, so they say nothing about the limit. The 2-student runs in the next section do.

### The class opens and finishes a lesson together

Every student opens the lesson in the first 10 seconds and finishes it in the last 15. The answers are the same as above.

| Students | Runs | Answers not saved | Lesson saves failed | Events failed |
|---|---|---|---|---|
| 2 | 3 | 6 of 23 (26%) | 3 of 12 (25%) | 1 of 17 (6%) |
| 5 | 3 | 28 of 61 (46%) | 12 of 30 (40%) | 0 of 33 (0%) |
| 10 | 3 | 47 of 118 (40%) | 36 of 60 (60%) | 4 of 71 (6%) |
| 30 | 3 | 226 of 361 (63%) | 141 of 180 (78%) | 43 of 135 (32%) |
| 60 | 3 | 526 of 716 (73%) | 306 of 360 (85%) | 134 of 190 (71%) |

Save times, failed saves included:

| Students | Answer p50 | Answer p95 | Lesson p50 | Lesson p95 | Lock timeouts | Row as text, at end |
|---|---|---|---|---|---|---|
| 2 | 0.07 s | 1.10 s | 4.73 s | 8.69 s | 10 | 4.84 to 4.85 MB |
| 5 | 0.11 s | 1.13 s | 4.68 s | 13.33 s | 40 | 4.85 to 4.86 MB |
| 10 | 0.05 s | 1.08 s | 3.72 s | 8.19 s | 87 | 4.87 to 4.88 MB |
| 30 | 1.02 s | 1.08 s | 5.43 s | 18.87 s | 408 | 4.90 to 4.92 MB |
| 60 | 1.01 s | 1.11 s | 10.12 s | 30.01 s | 936 | 4.92 to 4.96 MB |

### Practice answers only

Two 30-second runs, as a control.

| Students | Runs | Answers not saved | Lesson saves failed | Events failed |
|---|---|---|---|---|
| 60 | 2 | 0 of 240 (0%) | none sent | 0 of 240 (0%) |

Save times, failed saves included:

| Students | Answer p50 | Answer p95 | Lesson p50 | Lesson p95 | Lock timeouts | Row as text, at end |
|---|---|---|---|---|---|---|
| 60 | 0.03 s | 0.03 s | - | - | 0 | 4.83 MB |

### One app copy instead of three

| Students | Runs | Answers not saved | Lesson saves failed | Events failed |
|---|---|---|---|---|
| 30 | 2 | 158 of 236 (67%) | 4 of 22 (18%) | 17 of 78 (22%) |

Save times, failed saves included:

| Students | Answer p50 | Answer p95 | Lesson p50 | Lesson p95 | Lock timeouts | Row as text, at end |
|---|---|---|---|---|---|---|
| 30 | 1.03 s | 1.17 s | 6.79 s | 30.05 s | 175 | 4.88 to 4.92 MB |

One copy does not help. Its lesson saves wait in a queue inside the app with no time limit, so fewer fail but some take over 30 seconds. Answers fail at least as often.

### Row size

The shared row started each run at 4.83 MB as text (0.68 MB compressed on disk) and grew by at most about 0.2 MB. Row growth during a class is not what causes the failures.

## Cost of one lesson save

Five saves in a row by one student, with no other traffic:

| Accounts | Past answers per student | Row as text | Typical save | Slowest save |
|---|---|---|---|---|
| 60 | 20 | 2.2 MB | 1.7 s | 2.5 s |
| 230 | 0 | 1.6 MB | 2.9 s | 3.7 s |
| 230 | 20 | 4.8 MB | 3.6 s | 3.6 s |
| 230 | 100 | 17.7 MB | 7.1 s | 8.7 s |

Database time per save, from `pg_stat_statements`. It covers only the 12 most expensive statements:

| Work | 230 accounts, 20 answers each | 230 accounts, 100 answers each |
|---|---|---|
| Lesson progress rows | 680 ms | 825 ms |
| Learning events | 121 ms | 843 ms |
| Attempts | 109 ms | 838 ms |
| Reading activity back in | 68 ms | 388 ms |
| Checking lesson content | 93 ms | 116 ms |
| Reading and writing the shared row | 64 ms | 295 ms |

The database accounts for about 1.1 s of the 3.6 s. The rest is time in the app and moving data between the two, which was not split by kind of data.

Each lesson save sends all 105,399 lesson progress records, and one changes. It also sends every student's attempts and events twice, to the live tables and to the projection tables.

## What to move first

1. **`lesson_progress`, together with the lesson save itself.** It is the largest cost at the current size and it grows with every new account, even one that has done nothing. The save should write only that student's rows and should not take the nine-table lock or the exclusive activity lock. A lesson save can also change skill state, reward points and game events, so those changes must be part of the same small transaction. This is the only step here that removes the reason answers fail.
2. **`attempts` and `learning_events`, as one step.** Both already have their own tables, and answers already write there. What remains is to stop copying them back into the shared row and the projection tables. This matters more each week: at 100 answers per student they cost more database time than lesson progress. BK-11 names only `learning_events`, so add `attempts` to it.
3. **Everything else** (accounts, classes, messages). It is small: about 0.2 MB of the 4.8 MB row.

If step 2 were done alone, a lesson save would still take about 2.9 s, as the "0 past answers" row shows. If steps 1 and 2 only removed data but kept today's save path, I estimate roughly 1 s, which is still at the limit. That estimate assumes the cost grows evenly with the number of progress rows between 60 and 230 accounts.

After step 1, run this test again. The target in BK-19 is an error rate below 1% and p95 below 2 s.

## Method

- App: `next build` and `next start` from this commit, with `HK_MATH_STORAGE_PROVIDER=postgres` and `HK_MATH_POSTGRES_HOT_AUTH_TABLES=true`. The learner authority was not installed.
- Database: PostgreSQL 16.16 in Docker (`postgres:16-alpine`), limited to 4 CPUs and 3 GB, `shared_buffers=128MB`, `fsync` on.
- Data: 230 synthetic accounts plus the 9 built-in ones, each synthetic account with 20 answers, 20 learning events and 3 started lessons. The app's own writer built the row.
- Every run started from a fresh copy of that database with restarted app copies. Each copy was warmed up before timing began.
- Every student had a separate account. Each request went to a random app copy.
- A lesson save is timed as the web client sends it: a GET for permission, then the POST. Each saved answer is followed by its learning event, as in the client. Failed saves were not retried.
- Runs went one at a time. Timeouts were counted from the PostgreSQL log.
- `scripts/classroom-load-smoke.mjs` was not changed. It makes every seat fire at once, has two demo identities for all seats, and earlier release approvals pin its contents. The new scripts reuse its login, discovery and timing functions, and they refuse any address except 127.0.0.1.

To repeat, with an empty `mais_classroom_load` database that has the `pg_stat_statements` extension and a server that loads it:

```bash
export POSTGRES_URL=postgres://USER@127.0.0.1:PORT/mais_classroom_load NEXT_DIST_DIR=.tmp/load-build HK_MATH_STORAGE_PROVIDER=postgres HK_MATH_POSTGRES_HOT_AUTH_TABLES=true HK_MATH_ENABLE_DEMO_USER=true AUTH_SESSION_SECRET=synthetic-only
```

```bash
npm run build && NODE_ENV=test node --import tsx scripts/classroom-save-load/seed.mts
```

Copy the seeded database to the template name that the runner expects:

```sql
CREATE DATABASE mais_classroom_load_seed TEMPLATE mais_classroom_load;
```

```bash
NODE_ENV=production node scripts/classroom-save-load/run.mjs --container CONTAINER --out .tmp/load-results/matrix.jsonl --profile steady --students 10,30,60
```

`--profile` can also be `burst` or `answers`. `--solo 5` measures one student with no other traffic. The server's `log_line_prefix` must contain `%e`, or timeouts are not counted.

## Limits

- This is one Mac (Apple M3 Pro) that other work was also using. Repeats of the same class differ: with 30 students, answer failures ranged from 31% to 54%. Read the percentages as sizes, not exact values.
- Production is different hardware with a network between the app and the database. Its save times were not measured. The failures start when a lesson save holds its locks for more than 1 second, so timing real lesson saves in production would show whether the limit is the same there.
- The number of app copies in production is not known. Three is an assumption.
- How often real students open and finish lessons is also an assumption. The "together" pattern squeezes a lesson into one minute. The opening rush is realistic, but the finish comes sooner than in a real lesson.
- Production's row contents are not confirmed, so the seeded history may be larger or smaller than the real one.
- Dashboards, teachers, games and the AI tutor were not running. They would add load.

## Every run

Each cell is failed/sent. "Host load" is the Mac's one-minute load average (12 cores) when the class ended.

| Pattern | App copies | Students | Repeat | Host load | Answers | Lessons | Events | Timeouts: activity lock | Timeouts: table lock |
|---|---|---|---|---|---|---|---|---|---|
| steady | 3 | 10 | 1 | 8.0 | 12/40 | 0/6 | 2/28 | 14 | 0 |
| steady | 3 | 10 | 2 | 16.3 | 11/41 | 0/4 | 0/30 | 11 | 0 |
| steady | 3 | 10 | 3 | 6.3 | 14/37 | 1/7 | 0/23 | 14 | 1 |
| steady | 3 | 30 | 1 | 11.9 | 61/119 | 4/14 | 4/58 | 65 | 4 |
| steady | 3 | 30 | 2 | 8.1 | 36/117 | 1/8 | 4/81 | 40 | 1 |
| steady | 3 | 30 | 3 | 15.3 | 68/125 | 8/17 | 5/57 | 73 | 8 |
| steady | 3 | 60 | 1 | 13.3 | 111/244 | 10/19 | 16/133 | 127 | 10 |
| steady | 3 | 60 | 2 | 6.1 | 154/239 | 10/26 | 42/85 | 196 | 10 |
| steady | 3 | 60 | 3 | 10.3 | 145/240 | 14/25 | 20/95 | 165 | 14 |
| burst | 3 | 10 | 1 | 10.5 | 21/40 | 12/20 | 2/19 | 23 | 12 |
| burst | 3 | 10 | 2 | 9.7 | 14/40 | 12/20 | 1/26 | 15 | 12 |
| burst | 3 | 10 | 3 | 7.5 | 12/38 | 12/20 | 1/26 | 13 | 12 |
| burst | 3 | 30 | 1 | 12.6 | 73/118 | 48/60 | 10/45 | 83 | 46 |
| burst | 3 | 30 | 2 | 14.1 | 80/118 | 47/60 | 16/38 | 96 | 47 |
| burst | 3 | 30 | 3 | 7.7 | 73/125 | 46/60 | 17/52 | 90 | 46 |
| burst | 3 | 60 | 1 | 12.3 | 155/235 | 101/120 | 45/80 | 200 | 101 |
| burst | 3 | 60 | 2 | 9.6 | 180/237 | 101/120 | 42/57 | 222 | 88 |
| burst | 3 | 60 | 3 | 7.5 | 191/244 | 104/120 | 47/53 | 238 | 87 |
| steady | 3 | 2 | 1 | 8.4 | 0/8 | - | 0/8 | 0 | 0 |
| steady | 3 | 2 | 2 | 7.3 | 0/8 | - | 0/8 | 0 | 0 |
| steady | 3 | 5 | 1 | 7.2 | 2/20 | 2/5 | 0/18 | 2 | 2 |
| steady | 3 | 5 | 2 | 6.5 | 0/21 | 0/3 | 0/21 | 0 | 0 |
| answers | 3 | 60 | 1 | 7.6 | 0/117 | - | 0/117 | 0 | 0 |
| answers | 3 | 60 | 2 | 6.5 | 0/123 | - | 0/123 | 0 | 0 |
| steady | 1 | 30 | 1 | 12.1 | 98/119 | 4/14 | 10/21 | 108 | 0 |
| steady | 1 | 30 | 2 | 11.0 | 60/117 | 0/8 | 7/57 | 67 | 0 |
| burst | 3 | 2 | 1 | 17.1 | 3/8 | 1/4 | 1/5 | 4 | 1 |
| burst | 3 | 2 | 2 | 10.0 | 0/8 | 1/4 | 0/8 | 0 | 1 |
| burst | 3 | 2 | 3 | 13.7 | 3/7 | 1/4 | 0/4 | 3 | 1 |
| burst | 3 | 5 | 1 | 13.2 | 10/21 | 4/10 | 0/11 | 10 | 4 |
| burst | 3 | 5 | 2 | 16.9 | 9/20 | 4/10 | 0/11 | 9 | 4 |
| burst | 3 | 5 | 3 | 11.0 | 9/20 | 4/10 | 0/11 | 9 | 4 |
