// Node smoke test for demoStore (browser stubs)
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { handle, resetDemoData } = await import(new URL('../frontend/src/lib/demoStore.js', import.meta.url));
const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exitCode = 1; } else console.log('ok:', m); };

let r = await handle('/auth/login', { method: 'POST', body: { enrollment_no: 'A021142924042', name: 'Rohan Kapoor', password: 'demo123', role: 'student' } });
assert(r.ok && r.data.user.name === 'Rohan Kapoor' && r.data.message.includes('Password set'), 'first login sets password');

r = await handle('/auth/login', { method: 'POST', body: { enrollment_no: 'A021142924042', password: 'demo123', role: 'student' } });
assert(r.ok, 'login with correct password');

r = await handle('/auth/login', { method: 'POST', body: { enrollment_no: 'A021142924042', password: 'nope123', role: 'student' } });
assert(!r.ok && r.status === 401, 'wrong password rejected');

r = await handle('/auth/login', { method: 'POST', body: { enrollment_no: 'BAD', password: 'demo123', role: 'student' } });
assert(!r.ok && r.status === 400, 'bad enrollment rejected');

r = await handle('/auth/login', { method: 'POST', body: { enrollment_no: 'A021142924099', name: 'New Student', password: 'demo123', role: 'student' } });
assert(r.ok && r.status === 201, 'registration works');

r = await handle('/jobs');
assert(r.ok && r.data.jobs.length === 6 && r.data.jobs[0].poster_role === 'faculty', 'feed seeds 6 jobs, faculty first');

r = await handle('/jobs?type=freelance');
assert(r.ok && r.data.jobs.length === 1 && r.data.jobs[0].id === 2, 'type filter works');

r = await handle('/jobs', { method: 'POST', auth: 'A021142924042', body: { title: 'Demo Job', description: 'x', type: 'project', compensation_type: 'paid', compensation_amount: 500 } });
assert(r.ok && r.status === 201 && r.data.job.id === 7, 'create job');

r = await handle('/jobs/7/apply', { method: 'POST', auth: 'A021142924042', body: { proposal_text: 'mine' } });
assert(!r.ok && r.status === 400, 'cannot apply to own job');

r = await handle('/jobs/1/apply', { method: 'POST', auth: 'A021142924042', body: { proposal_text: 'I can help', bid_amount: 2500 } });
assert(r.ok && r.status === 201 && r.data.application.status === 'pending', 'apply to job');

r = await handle('/jobs/1/apply', { method: 'POST', auth: 'A021142924042', body: { proposal_text: 'again' } });
assert(!r.ok && r.status === 409, 'duplicate apply rejected');

r = await handle('/applications/mine', { auth: 'A021142924042' });
assert(r.ok && r.data.applications.length === 1 && r.data.applications[0].job_title.includes('NLP'), 'my applications');

r = await handle('/jobs/1', { auth: 'A021142924042' });
assert(r.ok && r.data.job.title && r.data.applicants.length === 0, 'detail: non-poster sees no applicants');

r = await handle('/jobs/1', { auth: 'A021142924001' });
assert(r.ok && r.data.applicants.length === 1, 'detail: poster sees applicants');

r = await handle('/applications/1', { method: 'PATCH', auth: 'A021142924001', body: { status: 'accepted' } });
assert(r.ok && r.data.application.status === 'accepted', 'poster accepts application');

r = await handle('/applications/1', { method: 'PATCH', auth: 'A021142924099', body: { status: 'rejected' } });
assert(!r.ok && r.status === 403, 'non-poster cannot moderate');

r = await handle('/jobs');
assert(r.ok && r.data.jobs.find((j) => j.id === 1).applicant_count === 1, 'applicant_count reflected in feed');

const persisted = JSON.parse(store.get('amity_demo_db_v1'));
assert(persisted.users.length === 4 && persisted.applications.length === 1, 'state persisted to localStorage');

resetDemoData();
r = await handle('/jobs');
assert(r.ok && r.data.jobs.length === 6 && !r.data.jobs.find((j) => j.id === 7), 'reset restores seed');
