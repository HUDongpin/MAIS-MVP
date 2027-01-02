import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../userStore.ts', import.meta.url), 'utf8');
const ast = ts.createSourceFile('userStore.ts', source, ts.ScriptTarget.Latest, true);
const names = ['postgresLessonPayloadPatch', 'postgresLessonContentSnapshot',
  'lessonProjectionBatches', 'postgresLessonContentProjectionsMatchByRecord',
  'lessonProgressActorIsCurrent', 'runPostgresLessonProgressTransaction', 'lessonSaveIsStorable', 'postgresIsUnavailable',
  'completeLessonProgressSave', 'settleAccountLessonSaves', 'saveAccountLessonProgress', 'mutateLessonProgressDatabase'];
const parts = ast.statements.filter(node => ts.isFunctionDeclaration(node) && names.includes(node.name?.text));
assert.equal(parts.length, names.length);
const faultClass = ast.statements.find(node => ts.isClassDeclaration(node) && node.name?.text === 'AccountLessonSaveFault');
const code = ts.transpileModule([faultClass, ...parts].map(node => node.getText(ast)).join('\n'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText + `\nexports.parts = {${names.join(',')}};`;

function fixture({ actor, storage = 'postgres', matches = true, comparisonError = false, writeError = false, hot = true } = {}) {
  const events = [], writes = [];
  const user = { id: 'target', role: 'student', disabled_at: null, session_revision: 3 };
  const original = { users: [user], topics: [{ id: 'topic', grade: 'S3', curriculum_track: 'HK', sort_order: 0 }],
    questions: [{ id: 'q', topic_id: 'topic', grade: 'S3', curriculum_track: 'HK' }], lessons: [{ slug: 'lesson' }],
    lesson_blocks: [], lesson_progress: [], learning_events: [], visualization_events: [], reward_point_ledger: [] };
  const sql = async (strings) => {
    if (/FROM public.auth_users/.test(strings.join('?'))) { events.push('actor'); return actor === undefined ? [user] : actor; }
    events.push('content-check');
    if (comparisonError) throw new Error('synthetic comparison failure');
    return [{ counts_match: matches, records_match: matches }];
  };
  sql.json = value => value;
  const context = { exports: {}, lessonProjectionBatchCharacters: 200, seedOnlyLessonContent: undefined, seedOnlyLessonProjectionBatches: undefined, postgresLessonMutationQueue: Promise.resolve(), isDeepStrictEqual, storageProvider: storage, lessonProgressActorRejected: Symbol('rejected'),
    hasAuthorityInstallation: async () => false,
    ensurePostgresStateTable: async () => events.push('ready'),
    configurePostgresAccountWriteTransaction: async () => events.push('timeouts'),
    currentPostgresStorageReadinessState: () => ({}),
    acquirePostgresStorageMutationCapability: async () => { events.push('capability'); return { previousRevision: 1 }; },
    postgresStudentActivityExclusiveLockQuery: async () => events.push('activity'),
    lockPostgresAccountData: async () => events.push('account'), postgresHotAuthTablesEnabled: () => hot,
    normalizeLockedPostgresState: async (_, deferred, capture) => {
      assert.equal(deferred, true); events.push('normalize'); capture(original); return original;
    },
    readScopedPostgresLessonContext: async () => null,
    // These tests cover the complete path. The account path has its own below.
    mutateAccountLessonProgress: async () => undefined, waitingAccountLessonSaves: [], maxAccountLessonSavesPerTransaction: 30,
    postgresDatabasePayload: value => value,
    getPostgresClient: () => ({ begin: async callback => {
      try { const result = await callback(sql); events.push('commit'); return result; }
      catch (error) { events.push('rollback'); throw error; }
    } }),
    mutateDatabase: async callback => {
      try { const result = await callback(original); events.push('full-write', 'commit'); return result; }
      catch (error) { events.push('rollback'); throw error; }
    },
    writePostgresDatabaseWith: async (_, value, capability, patch) => {
      assert.equal(capability.previousRevision, 1); events.push('write');
      if (writeError) throw new Error('synthetic writer failure');
      writes.push({ database: structuredClone(value), patch: patch === undefined ? undefined : structuredClone(patch) });
    },
    clearStudentDashboardCacheForUser: id => { assert.equal(id, 'target'); events.push('cache-clear'); }
  };
  vm.runInNewContext(code, context);
  return { ...context.exports.parts, events, writes, original, sql, context };
}
const input = { userId: 'target', expectedSessionRevision: 3, slug: 'lesson', action: 'complete' };
const save = db => { db.lesson_progress.push({ user_id: 'target', status: 'completed' }); return Promise.resolve({ status: 'completed' }); };

test('lesson transaction validates actor before normalization, commits once, then invalidates dashboard cache', async () => {
  const state = fixture(); assert.equal((await state.mutateLessonProgressDatabase(input, save)).status, 'completed');
  assert.deepEqual(state.events, ['ready', 'ready', 'timeouts', 'capability', 'activity', 'account', 'actor', 'normalize', 'content-check', 'content-check', 'content-check', 'write', 'commit', 'cache-clear']);
  assert.deepEqual(state.writes[0].patch, { lesson_progress: [{ user_id: 'target', status: 'completed' }] });
});

test('missing, disabled, non-student and revoked/malformed actors run no normalization, callback or write', async () => {
  for (const actor of [[], [{ role: 'teacher', disabled_at: null, session_revision: 3 }],
    [{ role: 'student', disabled_at: '2026-10-03', session_revision: 3 }],
    [{ role: 'student', disabled_at: null, session_revision: 4 }]]) {
    const state = fixture({ actor }); let calls = 0;
    assert.equal(await state.mutateLessonProgressDatabase(input, async () => { calls++; }), null);
    assert.equal(calls, 0); assert.equal(state.events.includes('normalize'), false); assert.equal(state.events.includes('write'), false);
  }
  for (const revision of [null, NaN, Infinity, 0, -1, 3.5, '3']) {
    const state = fixture(); assert.equal(await state.mutateLessonProgressDatabase({ ...input, expectedSessionRevision: revision }, save), null);
    assert.equal(state.events.includes('normalize'), false);
  }
});

test('locked SQLite actor rejection rolls back without writing; valid action clears cache after commit', async () => {
  const rejected = fixture({ storage: 'sqlite' }); rejected.original.users[0].session_revision = 4;
  assert.equal(await rejected.mutateLessonProgressDatabase(input, save), null);
  assert.deepEqual(rejected.events, ['rollback']);
  const valid = fixture({ storage: 'sqlite' }); await valid.mutateLessonProgressDatabase(input, save);
  assert.deepEqual(valid.events, ['full-write', 'commit', 'cache-clear']);
});

test('unknown nested/raw alias changes, removed keys and hidden seed changes select full fallback without callback replay', async () => {
  for (const change of [db => db.visualization_events.push({ private: true }), db => { delete db.questions; },
    db => { db.topics[0].title = 'changed seed'; }, db => { db.new_unknown_field = []; }]) {
    const state = fixture(); let calls = 0;
    await state.mutateLessonProgressDatabase(input, async db => { calls++; await save(db); change(db); return { status: 'completed' }; });
    assert.equal(calls, 1); assert.equal(state.writes.length, 1); assert.equal(state.writes[0].patch, undefined);
  }
  const state = fixture({ matches: false }); await state.mutateLessonProgressDatabase(input, save);
  assert.equal(state.writes[0].patch, undefined);
  const disabled = fixture({ hot: false }); await disabled.mutateLessonProgressDatabase(input, save);
  assert.equal(disabled.writes[0].patch, undefined);
});

test('JSONB object order is irrelevant; unknown/removal differences cannot be patched', () => {
  const state = fixture();
  assert.deepEqual(Object.keys(state.postgresLessonPayloadPatch({ users: [{ a: 1, b: 2 }], lesson_progress: [] },
    { lesson_progress: [{ x: 1 }], users: [{ b: 2, a: 1 }] })), ['lesson_progress']);
  assert.equal(state.postgresLessonPayloadPatch({ users: [] }, {}), undefined);
  assert.equal(state.postgresLessonPayloadPatch({}, { unexpected: [] }), undefined);
});

test('comparison/writer failures propagate rollback without a successful acknowledgement or postcommit cache invalidation', async () => {
  for (const options of [{ comparisonError: true }, { writeError: true }]) {
    const state = fixture(options); let calls = 0;
    await assert.rejects(state.mutateLessonProgressDatabase(input, async db => { calls++; return save(db); }), /synthetic .* failure/);
    assert.equal(calls, 1); assert.equal(state.events.at(-1), 'rollback'); assert.equal(state.events.includes('cache-clear'), false);
  }
});

test('content comparator rejects duplicate IDs and wrong counts before sending any content', async () => {
  const state = fixture(); state.original.questions.push({ ...state.original.questions[0] });
  assert.equal(await state.postgresLessonContentProjectionsMatchByRecord(state.sql, state.original), false);
  assert.equal(state.events.includes('content-check'), false);
  state.original.questions.pop();
  const statements = [];
  const sql = async strings => { statements.push(strings.join('?')); return [{ counts_match: false }]; };
  assert.equal(await state.postgresLessonContentProjectionsMatchByRecord(sql, state.original), false);
  assert.equal(statements.length, 1); assert.match(statements[0], /record_counts/);
});

test('content comparator sends every record once in bounded batches and stops at the first difference', async () => {
  const state = fixture();
  const topics = ['__proto__', 'quote"\\', 'é'].map((id, sort_order) => ({ id, sort_order }));
  const questions = Array.from({ length: 40 }, (_, index) => ({ id: `q-${index}`, topic_id: 'é', text: 'x'.repeat(index) }));
  questions.push({ id: 'larger-than-a-batch', text: 'y'.repeat(500) }, { id: 'last' });
  const run = async failAt => {
    const batches = [];
    const sql = async (strings, ...values) => {
      const text = strings.join('?');
      if (/record_counts/.test(text)) { assert.deepEqual(values, [3, 42]); return [{ counts_match: true }]; }
      assert.equal(values.length, 1);
      batches.push({ table: /projection_topics/.test(text) ? 'topics' : 'questions', text: values[0] });
      return [{ records_match: batches.length !== failAt }];
    };
    return { result: await state.postgresLessonContentProjectionsMatchByRecord(sql, { topics, questions }), batches };
  };
  const { result, batches } = await run();
  assert.equal(result, true); assert.ok(batches.length > 5);
  for (const [table, records] of [['topics', topics], ['questions', questions]]) {
    const sent = batches.filter(batch => batch.table === table).flatMap(batch => Object.entries(JSON.parse(batch.text)));
    assert.deepEqual(sent, records.map(record => [record.id, record]));
  }
  for (const batch of batches) assert.ok(batch.text.length <= 300 || Object.keys(JSON.parse(batch.text)).length === 1);
  for (const failAt of [1, batches.length]) {
    const failed = await run(failAt); assert.equal(failed.result, false); assert.equal(failed.batches.length, failAt);
  }
});

test('lesson saves never use the comparison that sends the whole content at once', () => {
  assert.equal(source.match(/await postgresLessonContentProjectionsMatch\(/g), null);
  assert.match(source, /const lessonProjectionBatchCharacters = 2_000_000;/);
});

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test('lesson admission prevents connection acquisition until commit and cache retirement, including abandoned callers', async () => {
  const state = fixture(), entered = deferred(), commit = deferred();
  let begins = 0;
  const client = state.context.getPostgresClient();
  state.context.getPostgresClient = () => ({ begin: async callback => {
    begins++;
    const result = await client.begin(callback);
    if (begins === 1) { entered.resolve(); await commit.promise; }
    return result;
  } });
  const first = state.mutateLessonProgressDatabase(input, save);
  await entered.promise;
  let acknowledged = false;
  first.then(() => { acknowledged = true; });
  const second = state.mutateLessonProgressDatabase(input, async () => null);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(begins, 1); assert.equal(acknowledged, false);
  assert.equal(state.events.includes('cache-clear'), false);
  // Merely not awaiting the first caller never releases its active job.
  commit.resolve(); await first; await second;
  assert.equal(begins, 2);
  assert.equal(state.events.filter(event => event === 'cache-clear').length, 1);
});

test('schema, callback, writer and commit rejection preserve the caller error and drain lesson admission', async () => {
  for (const stage of ['schema', 'callback', 'writer', 'commit']) {
    const state = fixture(), failure = new Error('synthetic ' + stage + ' failure');
    let once = true, callbacks = 0;
    if (stage === 'schema') state.context.ensurePostgresStateTable = async () => {
      if (once) { once = false; throw failure; }
    };
    if (stage === 'writer') {
      const write = state.context.writePostgresDatabaseWith;
      state.context.writePostgresDatabaseWith = async (...args) => {
        if (once) { once = false; throw failure; }
        return write(...args);
      };
    }
    if (stage === 'commit') {
      const client = state.context.getPostgresClient();
      state.context.getPostgresClient = () => ({ begin: async callback => {
        const result = await client.begin(callback);
        if (once) { once = false; throw failure; }
        return result;
      } });
    }
    const first = state.mutateLessonProgressDatabase(input, async db => {
      callbacks++;
      if (stage === 'callback') throw failure;
      return save(db);
    });
    const rejected = assert.rejects(first, error => error === failure);
    const second = state.mutateLessonProgressDatabase(input, async () => { callbacks++; return null; });
    await rejected; assert.equal(await second, null);
    assert.equal(callbacks, stage === 'schema' ? 1 : 2);
    assert.equal(state.events.includes('cache-clear'), false);
  }
});

test('queued actors are revalidated after the head settles for revision, role, disable and deletion', async () => {
  for (const change of [user => { user.session_revision++; }, user => { user.role = 'teacher'; },
    user => { user.disabled_at = '2026-10-03'; }, (_, users) => { users.splice(0); }]) {
    const state = fixture(), entered = deferred(), finish = deferred();
    const first = state.mutateLessonProgressDatabase(input, async () => { entered.resolve(); await finish.promise; return null; });
    await entered.promise;
    let calls = 0;
    const second = state.mutateLessonProgressDatabase(input, async () => { calls++; return null; });
    change(state.original.users[0], state.original.users);
    // The fixture SQL reads the live users collection on each transaction.
    const previousSql = state.sql;
    const liveSql = async (strings, ...params) => /FROM public.auth_users/.test(strings.join('?'))
      ? state.original.users : previousSql(strings, ...params);
    liveSql.json = previousSql.json;
    state.context.getPostgresClient = () => ({ begin: async callback => callback(liveSql) });
    finish.resolve(); await first;
    assert.equal(await second, null); assert.equal(calls, 0);
  }
});

test('a finished account save skips the complete path and clears the cache only for a saved lesson', async () => {
  for (const [updated, events] of [[{ status: 'completed' }, ['ready', 'cache-clear']], [null, ['ready']]]) {
    const state = fixture(); state.context.mutateAccountLessonProgress = async () => [updated];
    assert.equal(await state.mutateLessonProgressDatabase(input, save), updated);
    assert.deepEqual(state.events, events);
  }
});

const queueNames = ['runPostgresLessonProgressTransaction', 'lessonSaveIsStorable', 'postgresIsUnavailable',
  'settleAccountLessonSaves', 'saveAccountLessonProgress'];
const queueParts = ast.statements.filter(node => ts.isFunctionDeclaration(node) && queueNames.includes(node.name?.text));
assert.equal(queueParts.length, queueNames.length);
const queueCode = ts.transpileModule([faultClass, ...queueParts].map(node => node.getText(ast)).join('\n'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText + '\nexports.parts = { saveAccountLessonProgress, AccountLessonSaveFault };';

// Runs the real queue against scripted transactions. The first save is held, so
// the saves that follow it form groups. `log` lists every write in order.
async function queued(saves, transaction, { limit = 30, complete = async () => ({ path: 'complete' }) } = {}) {
  const inputs = saves.map(save => typeof save === 'string' ? { userId: save } : save);
  const log = [], cleared = []; let release;
  const gate = new Promise(resolve => { release = resolve; });
  const context = { exports: {}, postgresLessonMutationQueue: Promise.resolve(), waitingAccountLessonSaves: [],
    maxAccountLessonSavesPerTransaction: limit, clearStudentDashboardCacheForUser: id => cleared.push(id),
    completeLessonProgressSave: async entry => { log.push(`complete ${entry.input.userId}`); return complete(entry, context.exports.parts); },
    mutateAccountLessonProgress: async entries => {
      const ids = entries.map(entry => entry.input.userId);
      if (ids[0] === 'first') { await gate; return [null]; }
      log.push(ids); return transaction(entries, context.exports.parts.AccountLessonSaveFault);
    } };
  vm.runInNewContext(queueCode, context);
  const { saveAccountLessonProgress } = context.exports.parts;
  const first = saveAccountLessonProgress({ input: { userId: 'first' } });
  await new Promise(resolve => setImmediate(resolve));
  const rest = Promise.allSettled(inputs.map(input => saveAccountLessonProgress({ input })));
  release(); await first;
  return { log, cleared, results: await rest };
}
const quick = saves => saves.map(entry => ({ path: 'quick', id: entry.input.userId }));
const many = count => Array.from({ length: count }, (_, index) => `s${index}`);

test('a busy or lost database rejects a group once and never repeats it for each save', async () => {
  for (const code of ['55P03', '57014', '53300', '08006', '40P01', 'CONNECTION_CLOSED', 'CONNECT_TIMEOUT', 'ECONNRESET']) {
    const busy = Object.assign(new Error(code), { code });
    const { log, results } = await queued(many(30), async () => { throw busy; });
    assert.deepEqual(log, [many(30)], code); assert.ok(results.every(result => result.reason === busy));
  }
});

test('a faulty save is rejected with its own error, and the others run again without it', async () => {
  const reason = new Error('locked account');
  const { log, cleared, results } = await queued(['a', 'b', 'a', 'c'], async (saves, Fault) => {
    if (saves.some(entry => entry.input.userId === 'a')) throw new Fault(entry => entry.input.userId === 'a', reason);
    return quick(saves);
  });
  assert.deepEqual(log, [['a', 'b', 'a', 'c'], ['b', 'c']]); assert.deepEqual(cleared, ['b', 'c']);
  assert.deepEqual(results.map(result => result.reason ?? result.value.id), [reason, 'b', reason, 'c']);
});

test('an error without a known owner is isolated by halving, so the other saves are stored', async () => {
  const errors = [Object.assign(new Error('refused'), { code: '22P05' }), Object.assign(new Error('raised'), { code: 'P0001' }), new TypeError('unreadable row')];
  for (const error of errors) {
    const { log, results } = await queued(many(16), async saves => {
      if (saves.some(entry => entry.input.userId === 's5')) throw error;
      return quick(saves);
    });
    assert.deepEqual(results.map(result => result.status === 'rejected'), many(16).map(name => name === 's5'));
    assert.equal(results[5].reason, error); assert.ok(log.length <= 9, `${log.length} writes`);
  }
});

test('a fault that matches no waiting save still settles every save with the original error', async () => {
  const reason = new Error('unmatched');
  const { results } = await queued(['a', 'b'], async (_, Fault) => { throw new Fault(() => false, reason); });
  assert.ok(results.every(result => result.reason === reason));
});

test('groups are bounded, and an undefined result sends only that save to the complete path', async () => {
  const { log, results } = await queued(['a', 'b', 'c'], async saves => quick(saves).map(value => value.id === 'b' ? undefined : value), { limit: 2 });
  assert.deepEqual(log, [['a', 'b'], 'complete b', ['c']]);
  assert.deepEqual(results.map(result => result.value.path), ['quick', 'complete', 'quick']);
});

test('a save with text that PostgreSQL cannot store never shares a write', async () => {
  for (const checklistState of [{ ['bad\u0000key']: true }, { ['lone\ud800']: true }]) {
    const { log } = await queued(['a', 'b', { userId: 'bad', checklistState }, 'c', { userId: 'fine', checklistState: { '好 😀': true } }], async saves => quick(saves));
    assert.deepEqual(log, [['a', 'b'], ['bad'], ['c', 'fine']]);
  }
});

test('one complete path repairs the cause before any of 70 waiting saves tries again', async () => {
  let repaired = false;
  const { log, results } = await queued(many(70), async saves => repaired ? quick(saves) : undefined,
    { complete: async () => { await new Promise(resolve => setImmediate(resolve)); repaired = true; return { path: 'complete' }; } });
  assert.deepEqual(log.map(entry => typeof entry === 'string' ? entry : entry.length), [30, 'complete s0', 29, 30, 10]);
  assert.deepEqual(results.map(result => result.value.path), many(70).map(name => name === 's0' ? 'complete' : 'quick'));
});

test('a cause that cannot be repaired, or a failing complete path, still settles every save in order', async () => {
  const never = await queued(['a', 'b', 'c'], async () => undefined);
  assert.deepEqual(never.log.filter(entry => typeof entry === 'string'), ['complete a', 'complete b', 'complete c']);
  const failure = new Error('complete path failed');
  const failed = await queued(['a', 'b'], async saves => saves.length === 2 ? undefined : quick(saves), { complete: async () => { throw failure; } });
  assert.equal(failed.results[0].reason, failure); assert.equal(failed.results[1].value.path, 'quick');
});
