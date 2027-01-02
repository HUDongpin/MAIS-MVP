import assert from 'node:assert/strict';
import test from 'node:test';
import postgres from 'postgres';
const url=process.env.MAIS_LEARNER_AUTHORITY_TEST_URL;
if(url){const target=new URL(url);assert.equal(target.hostname,'127.0.0.1');assert.equal(target.port,'55461');assert.equal(target.pathname,'/mais_authority_tests');}
// About 30 seconds on a laptop; GitHub runners have been over six times slower.
test('actual lossless activation of legacy duplicates and custom lesson definitions',{skip:!url,timeout:360000},async t=>{
 delete process.env.HK_MATH_LEARNER_AUTHORITY;
 const m=await import('./userStore.ts'),root=m.default??m;
 const p=await import('./practiceAttemptStore.ts'),practice=p.default??p;
 const hooks=root.__userStoreScopedLessonTestHooks;
 const sql=postgres(url,{max:2,prepare:false,idle_timeout:1});
 t.after(async()=>{await practice.__practiceAttemptStoreTestHooks.closePostgresClient();await root.__userStoreAiTutorPostgresTestHooks.closePostgresClients();await sql.end({timeout:3});});
 await root.__userStoreAiTutorPostgresTestHooks.ensureSchema();
 await hooks.fullMutate(database=>{
  const name='authority-migration';const normalized=hooks.normalize({users:[{id:name,username:name,role:'student',password_hash:'synthetic',password_salt:'synthetic',created_at:'2026-10-19T00:00:00Z',session_revision:1,disabled_at:null,password_must_change:false}],student_profiles:[{user_id:name,name,grade:'P1',curriculum_track:'HK'}],user_settings:[{user_id:name,language:'en',theme:'light',selected_grade:'P1',updated_at:'2026-10-19T00:00:00Z'}]});
  for(const key of ['users','student_profiles','user_settings'])database[key].push(...normalized[key].filter(row=>row.id===name||row.user_id===name));
 });
 const [{payload}]=await sql`SELECT payload FROM public.app_state WHERE id='primary'`;
 const baseline=hooks.normalizeSeedOnly(payload),lesson=baseline.lessons.find(record=>record.grade==='P1'&&baseline.topics.some(topic=>topic.id===record.topic_id&&topic.curriculum_track==='HK'));assert.ok(lesson);
 const progress=baseline.lesson_progress.find(row=>row.user_id==='authority-migration'&&row.topic_id===lesson.topic_id);assert.ok(progress);
 if(!payload.lesson_progress.some(row=>row.user_id==='authority-migration'&&row.topic_id===lesson.topic_id))payload.lesson_progress.push({...progress});
 payload.lesson_progress.push({...progress,lesson_slug:'legacy-alias',mastery:17});
 payload.adaptive_skill_state.push(...[0.2,0.8].map(p_mastery=>({user_id:'authority-migration',skill_id:'legacy-duplicate',p_mastery,attempt_count:1,correct_streak:0,wrong_streak:0,last_practiced_at:null,next_review_at:null,hint_count:0,misconception_tags:[],updated_at:'2026-10-19T00:00:00Z'})));
 payload.reward_point_ledger.push(...[1,2].map(amount=>({id:'legacy-duplicate-ledger',student_id:'authority-migration',amount,source_key:'',reason:'lesson-complete',label_en:'synthetic',label_zh:'synthetic',created_at:'2026-10-19T00:00:00Z'})));
 const custom={...lesson,slug:'authority-custom-lesson',title_en:'Canonical custom lesson',title_zh:'自訂課節'};payload.lessons.push(custom);
 await sql`UPDATE public.app_state SET payload=${sql.json(payload)},revision=revision+1 WHERE id='primary'`;
 await root.__userStorePostgresStorageReadinessTestHooks.reattestCurrentSnapshot();
 process.env.HK_MATH_LEARNER_AUTHORITY='independent';
 const identity=await root.getLearnerAuthoritySaveIdentity('authority-migration');assert.ok(identity);
 const [first]=await sql`SELECT payload FROM learner_authority.states WHERE user_id='authority-migration'`;
 assert.deepEqual(first.payload.adaptive_skill_state.filter(row=>row.skill_id==='legacy-duplicate').map(row=>row.p_mastery),[0.2,0.8]);
 assert.deepEqual(first.payload.reward_point_ledger.filter(row=>row.id==='legacy-duplicate-ledger').map(row=>row.amount),[1,2]);
 assert.equal(first.payload.lesson_progress.filter(row=>row.topic_id===lesson.topic_id).length,2);
 await hooks.fullMutate(()=>{});
 const [unchanged]=await sql`SELECT payload FROM learner_authority.states WHERE user_id='authority-migration'`;assert.deepEqual(unchanged.payload,first.payload);
 const saved=await root.updateLessonProgress({userId:'authority-migration',expectedSessionRevision:1,slug:custom.slug,action:'complete',curriculumTrack:'HK',authority:{...identity,operationId:'custom-completion',expiresAt:Date.now()+10000}});
 assert.equal(saved?.slug,custom.slug);assert.equal(saved?.title.en,custom.title_en);
 const beforePublication=(await sql`SELECT publication_id FROM learner_authority.control`)[0].publication_id;
 await hooks.fullMutate(db=>{db.lessons.find(row=>row.slug===custom.slug).title_en='Published update';});
 assert.notEqual((await sql`SELECT publication_id FROM learner_authority.control`)[0].publication_id,beforePublication);
 const next=await root.getLearnerAuthoritySaveIdentity('authority-migration');
 const updated=await root.updateLessonProgress({userId:'authority-migration',expectedSessionRevision:1,slug:custom.slug,action:'update',curriculumTrack:'HK',authority:{...next,operationId:'custom-updated',expiresAt:Date.now()+10000}});
 assert.equal(updated?.title.en,'Published update');
 for(const name of ['projection_lesson_progress','projection_reward_point_ledger','projection_gamification_events'])assert.equal(Number((await sql.unsafe(`SELECT count(*) FROM public.${name}`))[0].count),0);
});
