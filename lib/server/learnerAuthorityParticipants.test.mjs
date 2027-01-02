import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const url=process.env.MAIS_LEARNER_AUTHORITY_TEST_URL;
if(url){const target=new URL(url);assert.equal(target.hostname,'127.0.0.1');assert.equal(target.port,'55461');assert.equal(target.pathname,'/mais_authority_tests');}
const load=async path=>{const value=await import(path);return value.default??value;};
// About 30 seconds on a laptop; GitHub runners have been over six times slower.
test('actual authority request participants, queue revocation, clear and account reuse',{skip:!url,timeout:360000},async t=>{
 process.env.HK_MATH_LEARNER_AUTHORITY='independent';
 process.env.AI_MEDIA_OBJECT_STORE_DIR=process.env.TMPDIR+'/authority-media';
 const root=await load('./userStore.ts'),practice=await load('./practiceAttemptStore.ts'),auth=await load('./auth.ts'),session=await load('../session.ts');
 const register=await load('../../app/api/auth/register/route.ts'),login=await load('../../app/api/auth/login/route.ts');
 const sql=postgres(url,{max:3,prepare:false,idle_timeout:1});
 t.after(async()=>{await practice.__practiceAttemptStoreTestHooks.closePostgresClient();await root.__userStoreAiTutorPostgresTestHooks.closePostgresClients();await sql.end({timeout:3});});
 const username='authority-participant-'+randomUUID().slice(0,8),password='Synthetic-only-participant-password';
 const request=(path,body,headers={},method='POST')=>new Request('http://localhost'+path,{method,headers:{'content-type':'application/json',...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const registered=await register.POST(request('/api/auth/register',{name:'Synthetic participant',username,password,role:'student',grade:'P1',curriculumProfile:{region:'HK',publisher:'HK_UNITED_PRIME_MIA'},language:'en',theme:'light',parentalConsent:{acknowledged:true,guardianName:'Synthetic guardian',relationship:'parent'}}));
 assert.ok([200,201].includes(registered.status));const registration=await registered.json(),id=registration.user.id;
 const oldCookie=registered.headers.get('set-cookie').split(';')[0];let cookie=oldCookie;
 const headers=()=>({cookie,'X-MAIS-Expected-User-Id':id});
 await t.test('registration and password login bind the authenticated generation into the cookie',async()=>{
  const response=await login.POST(request('/api/auth/login',{username,password,grade:'P1',language:'en',theme:'light'}));assert.equal(response.status,200);
  cookie=response.headers.get('set-cookie').split(';')[0];
  const payload=await session.verifySessionToken(decodeURIComponent(cookie.slice(cookie.indexOf('=')+1)));assert.ok(payload);
  assert.equal(payload.ag,await root.getLearnerAuthoritySessionGeneration(id));assert.equal(payload.sr,1);
 });
 const events=await load('../../app/api/learning-events/route.ts');
 await t.test('learning-event route persists through the canonical authority writer and clears with an epoch',async()=>{
  const response=await events.POST(request('/api/learning-events',{events:[{id:randomUUID(),type:'page-view',source:'dashboard',grade:'P1',topicId:'synthetic-topic',timestamp:new Date().toISOString()}]},headers()));
  assert.equal(response.status,200);assert.equal((await response.json()).accepted,1);
  let [row]=await sql`SELECT payload,reset_epoch FROM learner_authority.states WHERE user_id=${id}`;assert.equal(row.payload.learning_events.length,1);const epoch=Number(row.reset_epoch);
  const cleared=await events.DELETE(request('/api/learning-events',undefined,headers(),'DELETE'));assert.equal(cleared.status,200);
  [row]=await sql`SELECT payload,reset_epoch FROM learner_authority.states WHERE user_id=${id}`;assert.equal(row.payload.learning_events.length,0);assert.equal(Number(row.reset_epoch),epoch+1);
 });
 await t.test('password change and reset issue a current generation cookie after the committed revision',async()=>{
  const change=await load('../../app/api/auth/password-change/handler.ts');
  let response=await change.handlePasswordChange(request('/api/auth/password-change',{currentPassword:password,password:'Synthetic-only-changed-password'},headers()));
  assert.equal(response.status,200);cookie=response.headers.get('set-cookie').split(';')[0];
  let payload=await session.verifySessionToken(decodeURIComponent(cookie.slice(cookie.indexOf('=')+1)));assert.equal(payload.sr,2);assert.equal(payload.ag,await root.getLearnerAuthoritySessionGeneration(id));
  const reset=await root.createPasswordResetRequest(username);assert.equal(typeof reset?.token,'string');
  const confirm=await load('../../app/api/auth/password-reset/confirm/handler.ts');
  response=await confirm.handlePasswordResetConfirm(request('/api/auth/password-reset/confirm',{token:reset.token,password:'Synthetic-only-reset-password'}));assert.equal(response.status,200);
  cookie=response.headers.get('set-cookie').split(';')[0];payload=await session.verifySessionToken(decodeURIComponent(cookie.slice(cookie.indexOf('=')+1)));assert.equal(payload.sr,3);assert.equal(payload.ag,await root.getLearnerAuthoritySessionGeneration(id));
 });
 await t.test('a teacher request revoked while parsing cannot award points after acquiring its transaction',async()=>{
  const [teacher]=await sql`SELECT id,session_revision FROM public.auth_users WHERE role='teacher' LIMIT 1`;assert.ok(teacher);
  const generation=await root.getLearnerAuthoritySessionGeneration(teacher.id);
  const token=await session.createSessionToken({userId:teacher.id,sessionRevision:teacher.session_revision,accountGeneration:generation});
  const awards=await load('../../app/api/teacher/rewards/award/route.ts');
  let entered,release;const enteredSignal=new Promise(r=>entered=r),gate=new Promise(r=>release=r);
  const pending=request('/api/teacher/rewards/award',{}, {cookie:`${session.SESSION_COOKIE_NAME}=${token}`});
  Object.defineProperty(pending,'json',{value:async()=>{entered();await gate;return {studentId:id,reasonPresetId:'great-effort',amount:10};}});
  const before=(await sql`SELECT payload FROM learner_authority.states WHERE user_id=${id}`)[0].payload;
  const result=awards.POST(pending);await enteredSignal;await root.revokeAllUserSessions(teacher.id);release();
  assert.equal((await result).status,401);assert.deepEqual((await sql`SELECT payload FROM learner_authority.states WHERE user_id=${id}`)[0].payload,before);
 });
 await t.test('special parent, reminder and AI rate writers revalidate the admitted actor and keep the authority seal current',async()=>{
  await root.__userStoreTeacherNoticeEmailOutboxPostgresTestHooks.migrateSchema();
  const [parent]=await sql`SELECT id,session_revision FROM public.auth_users WHERE role='parent' LIMIT 1`;assert.ok(parent);
  const [teacher]=await sql`SELECT id,session_revision FROM public.auth_users WHERE role='teacher' LIMIT 1`;assert.ok(teacher);
  const context=async(user,role)=>({user:{id:user.id,role},sessionRevision:user.session_revision,accountGeneration:await root.getLearnerAuthoritySessionGeneration(user.id)});
  const parentActor=await context(parent,'parent'),teacherActor=await context(teacher,'teacher');
  const shared=(await sql`SELECT shared_payload FROM learner_authority.control`)[0].shared_payload;
  const classroom=shared.teacher_classes.find(row=>row.teacher_id===teacher.id);assert.ok(classroom);
  const created=await root.createTeacherNotice({teacherId:teacher.id,classId:classroom.id,audience:'students',subject:'Synthetic no-email notice',body:'Local synthetic fixture'});
  assert.equal(created.status,'created');
  const sealBefore=await sql`SELECT content_epoch,attested_epoch,state_revision,shared_payload FROM learner_authority.control`;
  const noRecipients=await root.withAuthenticatedMutation(teacherActor,()=>root.__userStoreTeacherNoticeEmailOutboxPostgresTestHooks.queueNoticeEmailForAtomicityProbe({teacherId:teacher.id,noticeId:created.notice.id}));
  assert.equal(noRecipients.status,'no-eligible');assert.deepEqual(await sql`SELECT content_epoch,attested_epoch,state_revision,shared_payload FROM learner_authority.control`,sealBefore);
  const notice=()=>root.acknowledgeParentNotice({parentId:parent.id,recipientId:'synthetic-absent-recipient'});
  const message=()=>root.createParentMessageThread({parentId:parent.id,studentId:id,classId:'synthetic-absent-class',idempotencyKey:randomUUID(),subject:'Synthetic check',body:'Local synthetic fixture'});
  assert.equal((await root.withAuthenticatedMutation(parentActor,notice)).status,'not-found');
  assert.equal((await root.withAuthenticatedMutation(parentActor,message)).status,'forbidden','the unrelated learner remains outside this parent scope');
  await root.revokeAllUserSessions(parent.id);
  await assert.rejects(root.withAuthenticatedMutation(parentActor,notice),/authority-actor-rejected/);
  await assert.rejects(root.withAuthenticatedMutation(parentActor,message),/authority-actor-rejected/);
  await root.revokeAllUserSessions(teacher.id);
  await assert.rejects(root.withAuthenticatedMutation(teacherActor,()=>root.runTeacherMissingWorkReminders({teacherId:teacher.id,classId:'synthetic-absent-class'})),/authority-actor-rejected/);
  const currentUser=(await sql`SELECT id,session_revision FROM public.auth_users WHERE id=${id}`)[0];
  const old=await context(currentUser,'student');await root.revokeAllUserSessions(id);
  const before=(await sql`SELECT count(*)::int AS count FROM public.ai_governance_rate_limit_events WHERE user_id=${id}`)[0].count;
  await assert.rejects(root.withAuthenticatedMutation(old,()=>root.consumeAiCapabilityRateLimit({capability:'ai-tutor-chat',userId:id,rules:[{name:'synthetic',windowMs:60000,limit:10}]})),/authority-actor-rejected/);
  assert.equal((await sql`SELECT count(*)::int AS count FROM public.ai_governance_rate_limit_events WHERE user_id=${id}`)[0].count,before);
  assert.equal((await sql`SELECT attested_epoch=content_epoch AND state_revision=(SELECT revision FROM public.app_state WHERE id='primary') AS valid FROM learner_authority.control`)[0].valid,true);
 });
 await t.test('erasure removes operation history and stale normal/AI cookies or deletion commands cannot target reused IDs',async()=>{
  const old=await root.getLearnerAuthoritySaveIdentity(id);
  const [record]=await sql`SELECT to_jsonb(actor) AS value FROM public.auth_users actor WHERE id=${id}`;
  const deleted=await root.deleteUserAccount(id,{expectedGeneration:old.generation});assert.equal(deleted.status,'deleted');
  for(const table of ['states','receipts','journal','invalidations'])assert.equal((await sql.unsafe(`SELECT count(*)::int AS count FROM learner_authority.${table} WHERE user_id=$1`,[id]))[0].count,0);
  assert.equal((await sql`SELECT count(*)::int AS count FROM learner_authority.claims WHERE owner=${id}`)[0].count,0);
  await root.__userStoreScopedLessonTestHooks.fullMutate(db=>{
   db.users.push({...record.value,created_at:new Date().toISOString(),session_revision:1,disabled_at:null});
   db.student_profiles.push({user_id:id,name:'Replacement synthetic account',grade:'P1',curriculum_track:'HK',curriculum_region:'HK',textbook_publisher:'HK_UNITED_PRIME_MIA'});
   db.user_settings.push({user_id:id,language:'en',theme:'light',selected_grade:'P1',updated_at:new Date().toISOString()});
  });
  const fresh=await root.getLearnerAuthoritySaveIdentity(id);assert.notEqual(fresh.generation,old.generation);
  const oldToken=decodeURIComponent(oldCookie.slice(oldCookie.indexOf('=')+1));
  assert.equal(await auth.getAuthenticatedUserFromToken(oldToken),null);
  assert.equal(await auth.getAiTutorAuthenticatedUserFromToken(oldToken,new AbortController().signal),null);
  await assert.rejects(root.deleteUserAccount(id,{expectedGeneration:old.generation}),/authority-subject-changed/);
  assert.equal((await root.getLearnerAuthoritySaveIdentity(id)).generation,fresh.generation);
  const exported=await root.exportUserAccountData(id);assert.equal(exported.tables['learner_authority.receipts']?.length??0,0);
 });
});
