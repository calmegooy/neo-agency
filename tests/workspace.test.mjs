import { spawn, execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'esbuild'
import { createRequire } from 'node:module'

async function load(file) {
  const result = await build({ entryPoints: [`src/workspace/${file}`], bundle: true, write: false,
    jsx: 'automatic', platform: 'node', packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent' })
  const mod = { exports: {} }
  new Function('module', 'require', result.outputFiles[0].text)(mod, createRequire(import.meta.url))
  return mod.exports
}

test('credentials stay in body; mutations carry session CSRF; API errors surface', async t => {
  const { request } = await load('api.ts')
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options])
    return Response.json(calls.length === 4 ? { ok:false, message:'Ditolak' } : { ok:true })
  })
  await request('session')
  await request('login', { password:'sensitive' })
  await request('logout', {}, 'csrf-token')
  assert.deepEqual(calls.map(([url]) => url), ['session','login','logout'].map(a => '/api/index.php?action=workspace_'+a))
  assert.equal(calls[0][1].method,'GET')
  assert.equal(calls[1][1].body, JSON.stringify({password:'sensitive'}))
  assert.equal(calls[2][1].headers['X-CSRF-Token'], 'csrf-token')
  await assert.rejects(request('data'), /Ditolak/)
})
const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const org = { id: 4, name: 'Organisasi A', benefits: 'Manfaat A', guide: 'Panduan A' }
const data = { organizations: [org, { ...org, id: 5, name: 'Organisasi B' }], users: [], cases: [], reports: {total:0, open:0, done:0} }
const user = { id: 3, name:'Pengguna', role:'employee', organization_id:4 }

test('employee sees only own benefits and guide, no management or reporting', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user, data})
  for (const text of [org.name, org.benefits, org.guide]) assert.ok(html.includes(text))
  assert.doesNotMatch(html, /Organisasi B|Laporan|Konsultasi|CMS|Kelola akun/)
})
const item = {id:7, ref:'REF-1', company:'Perusahaan', name:'Pemohon', status:'review', benefits:[], assigned_to:3, organization_id:4,
  created_at:'2026-01-01 17:00:00', updated_at:'2026-01-01 17:00:00', summary:'Dibagikan', history:[{status:'new', at:'2026-01-01 17:00:00', note:'Rahasia'}]}

test('HR sees linked cases and shared summaries, never private notes', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user:{...user,role:'hr'}, data:{...data,cases:[item,{...item,id:8,ref:'OTHER',organization_id:null}]}})
  assert.match(html, /REF-1/)
  assert.match(html, /Dibagikan/)
  assert.match(html, /href="\/konsultasi"/)
  assert.doesNotMatch(html, /OTHER|Rahasia|Penugasan|name="note"/)
})
test('only assigned consultant can edit and completion requires summary', async () => {
  const { Dashboard, filterCases } = await load('Dashboard.tsx')
  assert.deepEqual(filterCases([item], ' pERus ', 'review'), [item])
  assert.deepEqual(filterCases([item], 'ref', 'done'), [])
  const view = id => render(Dashboard, { user:{...user,role:'consultant',id}, data:{...data,cases:[{...item,status:'done'}]} })
  assert.ok(view(3).includes('name="note"'))
  assert.match(view(3), /<textarea[^>]*name="summary"[^>]*required/)
  assert.doesNotMatch(view(3), /Penugasan|CMS/)
  assert.doesNotMatch(view(9), /name="note"|Rahasia/)
})
test('admin has CMS, both assignment controls, and access management', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const admin = {...user,role:'admin'}
  const html = render(Dashboard, { user:admin, data:{...data,cases:[item]} })
  for (const text of ['href="/admin"','name="assigned_to"','name="organization_id"','Organisasi','Kelola akun']) assert.ok(html.includes(text), text)
  const { Accounts, Organizations } = await load('Management.tsx')
  const accounts = render(Accounts, {data:{...data,users:[{...user,active:1},admin]}})
  assert.match(accounts, /minLength="12"/i)
  assert.match(accounts, /Nonaktifkan/)
  assert.doesNotMatch(accounts, /value="admin"/)
  assert.match(render(Organizations, {data}), /name="guide"/)
})
test('standalone portal checks session and hides CMS access from visitors', async () => {
  const { Workspace, Login } = await load('Workspace.tsx')
  assert.match(render(Workspace), /Memeriksa sesi/)
  const html = render(Login)
  assert.ok(html.includes('Neo Agency'))
  assert.match(html, /aria-label="Akses tanpa akun"/)
  assert.doesNotMatch(html, /admin|\bcms\b/i)
  assert.match(html, /aria-label="Tampilkan kata sandi"/)
  for (const text of ['/lacak','/konsultasi','type="password"','type="email"','method="post"']) assert.ok(html.includes(text), text)
})
test('case uses public product and benefit labels instead of IDs', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user:{...user,role:'hr'},data:{...data,cases:[{...item,product:'prucorporate',benefits:['gigi']}]}})
  assert.ok(html.includes('PRUCorporate Medical') && html.includes('Perawatan gigi'))
})
test('new account form cannot fall back to sending credentials via GET', async () => {
  const { Accounts } = await load('Management.tsx')
  assert.ok(render(Accounts,{data}).includes('method="post"'))
})

test('SQLite: verification, sharing, duplicate review and isolation', {skip:process.env.NEO_INTEGRATION !== '1'}, async t => {
  const work = await mkdtemp(join(process.env.TMPDIR || tmpdir(),'neo-workspace-'));
  const password = randomUUID();
  const local = join(process.env.LOCALAPPDATA || '.', 'Programs','NeoPHP84','php.exe');
  const php = process.env.PHP_BIN || (existsSync(local) ? local : 'php');
  const options = php === local ? ['-d',`extension_dir=${dirname(local)}/ext`,...['mbstring','pdo_sqlite'].flatMap(x=>['-d',`extension=${x}`])] : [];
  const child = spawn(php,[...options,'-S','127.0.0.1:0','scripts/router.php'],{env:{...process.env,
    NEO_AGENCY_DB_DSN:`sqlite:${work}/data.sqlite`,NEO_AGENCY_SESSION_PATH:work,
    NEO_AGENCY_ADMIN_USERNAME:'test-admin',NEO_AGENCY_ADMIN_PASSWORD:password}});
  t.after(async()=>{ if(child.exitCode===null){child.kill(); await once(child,'exit')} await rm(work,{recursive:true,force:true}); });
  const startup = String((await once(child.stderr,'data'))[0]);
  const base = startup.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base, startup); child.stderr.resume();
  function client(cookie=''){
    let csrf='';
    return async (action,body,expected=200)=>{
      const response=await fetch(base+'/api/index.php?action='+action,{method:body?'POST':'GET',
        headers:{cookie,'Content-Type':'application/json','X-CSRF-Token':csrf},body:body?JSON.stringify(body):undefined});
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      const data=await response.json();
      assert.equal(response.status,expected,`${action}: ${response.status} ${data.message??''}`);
      if(data.csrf)csrf=data.csrf;
      return data;
    };
  }
  const brief={key:randomUUID(),company:'Usaha Satu',name:'HR Uji',email:'hr@example.invalid',product:'pruworks',benefits:['rawat-jalan'],consent:true};
  const guest=client()
  await guest('workspace_session')
  // Seed only the disposable session; workspace tests do not depend on Cloudflare.
  const sid=execFileSync(php,[...options,'-r',`
    $db=new PDO('sqlite:'.$argv[1].'/data.sqlite');
    $admin=$db->query('SELECT * FROM admins LIMIT 1')->fetch();
    session_save_path($argv[1]); session_start();
    $_SESSION=['admin_id'=>$admin['id'],'admin_username'=>$admin['username'],
      'password_version'=>hash('sha256',$admin['password_hash']),'login_at'=>time(),'last_activity'=>time()];
    echo session_id();`,work],{encoding:'utf8'})
  const admin=client('NEOAGENCYSESSID='+sid)
  assert.equal((await admin('workspace_session')).user.role,'admin')
  for(const name of ['A','B']) await admin('workspace_organization',{name})
  const [a,b]=(await admin('workspace_data')).organizations
  assert.equal(a.verification,'unverified')
  await admin('workspace_verify',{id:a.id,verification:'fake'},400)
  await admin('workspace_verify',{id:a.id,verification:'verified'})
  assert.equal((await admin('workspace_data')).organizations[0].verification,'verified')
  async function member(name,role,organization_id){
    const email=name+'@example.invalid';
    await admin('workspace_user',{email,name,role,organization_id,password});
    const call=client(); const session=await call('workspace_login',{email,password});
    assert.equal(session.user.role,role);
    return {call,id:session.user.id};
  }
  const hr=await member('hr','hr',a.id), other=await member('other','hr',b.id)
  const worker=await member('employee','employee',a.id), staff=await member('staff','consultant',null)
  const receipt=await guest('brief_create',{...brief,organization_id:a.id,shared:true})
  const cases=async call=>(await call('workspace_data')).cases
  const [{id}]=await cases(admin)
  const assign={id,assigned_to:staff.id,organization_id:a.id}
  await admin('workspace_assign',{...assign,assigned_to:worker.id},400)
  await admin('workspace_assign',assign)
  assert.deepEqual(await cases(hr.call),[])
  const share={id,organization_id:a.id,shared:true,note:'Verifikasi internal'}
  await admin('workspace_share',{...share,organization_id:b.id},409)
  await admin('workspace_share',share)
  await staff.call('workspace_update',{id,status:'review',note:'Catatan rahasia'})
  const visible=await cases(hr.call)
  assert.equal(visible[0].ref,receipt.ref)
  assert.doesNotMatch(JSON.stringify(visible),/Verifikasi internal|Catatan rahasia|review_flag/)
  assert.deepEqual(await cases(other.call),[])
  assert.deepEqual(await cases(worker.call),[])
  await admin('workspace_assign',{...assign,organization_id:b.id},409)
  await admin('workspace_share',{...share,shared:false})
  assert.deepEqual(await cases(hr.call),[])
  await admin('workspace_assign',{...assign,organization_id:b.id})
  await admin('workspace_share',{...share,organization_id:b.id},409)
  const own=await hr.call('brief_create',{...brief,key:randomUUID(),organization_id:b.id})
  const [mine]=await cases(hr.call)
  assert.equal(mine.ref,own.ref)
  await admin('workspace_assign',{...assign,id:mine.id,organization_id:null},409)
  await admin('workspace_share',{...share,id:mine.id,shared:false},409)
  assert.equal((await cases(hr.call))[0].ref,own.ref)
  for(const {call} of [hr,worker,staff]) {
    for(const action of ['verify','assign','share','review']) await call('workspace_'+action,share,403)
    assert.deepEqual((await call('workspace_data')).users,[])
  }
  const duplicate=async()=> (await cases(admin)).find(c=>c.id===mine.id)
  assert.equal((await duplicate()).review_flag,'possible')
  assert.equal((await duplicate()).duplicate_of,id)
  const review={id:mine.id,duplicate_of:id,review_flag:'reviewed',note:'Keputusan internal'}
  await admin('workspace_review',review)
  assert.equal((await duplicate()).review_flag,'reviewed')
  await admin('workspace_review',{...review,review_flag:'closed'},409)
  await admin('workspace_review',{...review,review_flag:'possible',duplicate_of:mine.id},400)
  await admin('workspace_review',{...review,review_flag:'possible'})
  await admin('workspace_review',{...review,review_flag:'closed'})
  const closed=await duplicate()
  assert.equal(closed.status,'done')
  assert.equal(closed.review_flag,'closed')
  assert.equal(closed.review_note,review.note)
  const track=await client()('brief_track',own)
  assert.equal(track.status,'done')
  assert.doesNotMatch(JSON.stringify([track,await cases(hr.call),await cases(staff.call)]),/Keputusan internal|review_flag|duplicate_of/)
  assert.ok(!JSON.stringify(track).includes(receipt.ref))
  await admin('workspace_update',{id:mine.id,status:'new'},409)
  await admin('workspace_assign',assign)
  await admin('workspace_share',share)
  await admin('workspace_verify',{id:a.id,verification:'unverified'})
  await admin('workspace_verify',{id:a.id,verification:'verified'})
  assert.deepEqual((await cases(hr.call)).map(c=>c.ref),[mine.ref])
  await admin('workspace_share',share)
  await admin('workspace_organization',{id:a.id,name:'Nama Baru'})
  assert.equal((await cases(admin)).find(c=>c.id===id).shared,0)
  await admin('workspace_share',share,409)
  await admin('workspace_verify',{id:a.id,verification:'suspended'})
  await admin('workspace_share',share,409)
  await admin('workspace_access',{id:staff.id,active:false},409)
  await admin('workspace_access',{id:staff.id,active:false,release_open:true})
  assert.equal((await cases(admin)).find(c=>c.id===id).assigned_to,null,'disabled consultants release open requests')
  await admin('workspace_assign',assign,400)
  await staff.call('workspace_data',undefined,401)
  await client('NEOAGENCYSESSID='+sid)('workspace_verify',{id:a.id,verification:'verified'},419)
})

test('SQLite: 24h confirmed duplicate, optimistic lock, closed final state, shared follow-up, share audit and suspended org block', {skip:process.env.NEO_INTEGRATION !== '1'}, async t => {
  const work = await mkdtemp(join(process.env.TMPDIR || tmpdir(),'neo-br-'));
  const password = randomUUID();
  const local = join(process.env.LOCALAPPDATA || '.', 'Programs','NeoPHP84','php.exe');
  const php = process.env.PHP_BIN || (existsSync(local) ? local : 'php');
  const options = php === local ? ['-d',`extension_dir=${dirname(local)}/ext`,...['mbstring','pdo_sqlite'].flatMap(x=>['-d',`extension=${x}`])] : [];
  const child = spawn(php,[...options,'-S','127.0.0.1:0','scripts/router.php'],{env:{...process.env,
    NEO_AGENCY_DB_DSN:`sqlite:${work}/data.sqlite`,NEO_AGENCY_SESSION_PATH:work,
    NEO_AGENCY_ADMIN_USERNAME:'test-admin',NEO_AGENCY_ADMIN_PASSWORD:password}});
  t.after(async()=>{ if(child.exitCode===null){child.kill(); await once(child,'exit')} await rm(work,{recursive:true,force:true}); });
  const startup = String((await once(child.stderr,'data'))[0]);
  const base = startup.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base, startup); child.stderr.resume();
  function client(cookie=''){
    let csrf='';
    return async (action,body,expected=200)=>{
      const response=await fetch(base+'/api/index.php?action='+action,{method:body?'POST':'GET',
        headers:{cookie,'Content-Type':'application/json','X-CSRF-Token':csrf},body:body?JSON.stringify(body):undefined});
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      const data=await response.json();
      assert.equal(response.status,expected,`${action}: ${response.status} ${data.message??''}`);
      if(data.csrf)csrf=data.csrf;
      return data;
    };
  }
  const guest=client();
  await guest('workspace_session');
  const sid=execFileSync(php,[...options,'-r',`
    $db=new PDO('sqlite:'.$argv[1].'/data.sqlite');
    $admin=$db->query('SELECT * FROM admins LIMIT 1')->fetch();
    session_save_path($argv[1]); session_start();
    $_SESSION=['admin_id'=>$admin['id'],'admin_username'=>$admin['username'],
      'password_version'=>hash('sha256',$admin['password_hash']),'login_at'=>time(),'last_activity'=>time()];
    echo session_id();`,work],{encoding:'utf8'});
  const admin=client('NEOAGENCYSESSID='+sid);
  await admin('workspace_session');
  await admin('workspace_organization',{name:'PT Tiga Matakuliah',business_email:'hr@tigamatkul.id',contact_phone:'024-7600111',benefits:'Rawat inap',guide:'Panduan'});
  const [org]=(await admin('workspace_data')).organizations;
  assert.equal(org.business_email,'hr@tigamatkul.id');
  assert.equal(org.contact_phone,'024-7600111');
  await admin('workspace_verify',{id:org.id,verification:'verified'});
  await admin('workspace_user',{email:'hr3@tigamatkul.id',name:'HR Tiga',role:'hr',organization_id:org.id,password});
  const hr=client();
  await hr('workspace_login',{email:'hr3@tigamatkul.id',password});

  // Confirmed duplicate vs possible duplicate
  const baseBrief={company:'PT Tiga Matakuliah',name:'Budi',email:'budi@tigamatkul.id',product:'prucorporate',benefits:['rawat-inap'],message:'Butuh proteksi   rawat inap 50 karyawan',consent:true};
  const first=await guest('brief_create',{...baseBrief,key:randomUUID()});
  await guest('brief_create',{...baseBrief,key:randomUUID(),message:'  butuh PROTEKSI rawat inap 50 karyawan '},409);
  const second=await guest('brief_create',{...baseBrief,key:randomUUID(),message:'Cabang Surabaya 25 karyawan tambahan'});
  const allCases=(await admin('workspace_data')).cases;
  assert.equal(allCases.length,2);
  const firstCase=allCases.find(c=>c.ref===first.ref);
  const secondCase=allCases.find(c=>c.ref===second.ref);
  assert.equal(secondCase.review_flag,'possible');
  assert.equal(secondCase.duplicate_of,firstCase.id);

  // Share audit + shared vs internal follow-up
  await admin('workspace_assign',{id:firstCase.id,assigned_to:null,organization_id:org.id,version:firstCase.version});
  await admin('workspace_share',{id:firstCase.id,organization_id:org.id,shared:true,note:'Konfirmasi HR via email domain'});
  const sharedAdminCase=(await admin('workspace_data')).cases.find(c=>c.id===firstCase.id);
  assert.equal(sharedAdminCase.share_approved_by,'test-admin');
  assert.ok(sharedAdminCase.share_approved_at);
  await admin('workspace_update',{id:firstCase.id,status:'review',note:'Catatan internal rahasia',visibility:'internal',summary:'',version:sharedAdminCase.version});
  const afterInternal=(await admin('workspace_data')).cases.find(c=>c.id===firstCase.id);
  await admin('workspace_update',{id:firstCase.id,status:'consulting',note:'Jadwal meeting Kamis 10:00 WIB',visibility:'shared',summary:'Konsultasi berjalan',version:afterInternal.version});
  // Stale version fails 409
  await admin('workspace_update',{id:firstCase.id,status:'done',note:'',summary:'Selesai',version:afterInternal.version},409);
  await admin('workspace_assign',{id:firstCase.id,assigned_to:null,organization_id:org.id,version:afterInternal.version},409);

  const hrCases=(await hr('workspace_data')).cases;
  assert.equal(hrCases.length,1);
  assert.ok(JSON.stringify(hrCases).includes('Jadwal meeting Kamis 10:00 WIB'));
  assert.doesNotMatch(JSON.stringify(hrCases),/Catatan internal rahasia|share_approved_by|Konfirmasi HR via email domain/);

  // Soft-revoke preserves audit trail for admin and removes HR access
  await admin('workspace_share',{id:firstCase.id,organization_id:org.id,shared:false});
  assert.equal((await hr('workspace_data')).cases.length,0);
  const revokedCase=(await admin('workspace_data')).cases.find(c=>c.id===firstCase.id);
  assert.equal(revokedCase.shared,0);
  assert.equal(revokedCase.share_revoked_by,'test-admin');
  assert.ok(revokedCase.share_revoked_at);

  // Final closed status requires non-empty reason and locks further edits
  await admin('workspace_update',{id:firstCase.id,status:'closed',note:'',summary:'',version:revokedCase.version},400);
  await admin('workspace_update',{id:firstCase.id,status:'closed',note:'Ditutup karena perubahan anggaran klien',visibility:'shared',summary:'',version:revokedCase.version});
  const closedCase=(await admin('workspace_data')).cases.find(c=>c.id===firstCase.id);
  assert.equal(closedCase.status,'closed');
  assert.equal(closedCase.history.at(-1).visibility,'internal');
  await admin('workspace_update',{id:firstCase.id,status:'done',note:'',summary:'Reopen',version:closedCase.version},409);
  await admin('workspace_assign',{id:firstCase.id,assigned_to:null,organization_id:org.id,version:closedCase.version},409);

  // Suspended org invalidates active HR session and blocks re-login
  await admin('workspace_verify',{id:org.id,verification:'suspended'});
  await hr('workspace_data',undefined,401);
  await client()('workspace_login',{email:'hr3@tigamatkul.id',password},401);
})

test('SQLite: workspace_seed_demo provisions empty install with 3 role accounts and refuses duplicate seeding', {skip:process.env.NEO_INTEGRATION !== '1'}, async t => {
  const work = await mkdtemp(join(process.env.TMPDIR || tmpdir(),'neo-seed-'));
  const password = randomUUID();
  const demoPassword = 'DemoStrongPassword123!';
  const local = join(process.env.LOCALAPPDATA || '.', 'Programs','NeoPHP84','php.exe');
  const php = process.env.PHP_BIN || (existsSync(local) ? local : 'php');
  const options = php === local ? ['-d',`extension_dir=${dirname(local)}/ext`,...['mbstring','pdo_sqlite'].flatMap(x=>['-d',`extension=${x}`])] : [];
  const child = spawn(php,[...options,'-S','127.0.0.1:0','scripts/router.php'],{env:{...process.env,
    NEO_AGENCY_DB_DSN:`sqlite:${work}/data.sqlite`,NEO_AGENCY_SESSION_PATH:work,
    NEO_AGENCY_ADMIN_USERNAME:'test-admin',NEO_AGENCY_ADMIN_PASSWORD:password}});
  t.after(async()=>{ if(child.exitCode===null){child.kill(); await once(child,'exit')} await rm(work,{recursive:true,force:true}); });
  const startup = String((await once(child.stderr,'data'))[0]);
  const base = startup.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base, startup); child.stderr.resume();
  function client(cookie=''){
    let csrf='';
    return async (action,body,expected=200)=>{
      const response=await fetch(base+'/api/index.php?action='+action,{method:body?'POST':'GET',
        headers:{cookie,'Content-Type':'application/json','X-CSRF-Token':csrf},body:body?JSON.stringify(body):undefined});
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      const data=await response.json();
      assert.equal(response.status,expected,`${action}: ${response.status} ${data.message??''}`);
      if(data.csrf)csrf=data.csrf;
      return data;
    };
  }
  await client()('workspace_session');
  const sid=execFileSync(php,[...options,'-r',`
    $db=new PDO('sqlite:'.$argv[1].'/data.sqlite');
    $admin=$db->query('SELECT * FROM admins LIMIT 1')->fetch();
    session_save_path($argv[1]); session_start();
    $_SESSION=['admin_id'=>$admin['id'],'admin_username'=>$admin['username'],
      'password_version'=>hash('sha256',$admin['password_hash']),'login_at'=>time(),'last_activity'=>time()];
    echo session_id();`,work],{encoding:'utf8'});
  const admin=client('NEOAGENCYSESSID='+sid);
  await admin('workspace_session');
  await admin('workspace_seed_demo',{password:'short'},400);
  const seeded=await admin('workspace_seed_demo',{password:demoPassword});
  assert.equal(seeded.seeded.members,3);
  assert.equal(seeded.seeded.consultations,4);
  await admin('workspace_seed_demo',{password:demoPassword},409);
  for (const [email,role] of [['konsultan@neoagency.test','consultant'],['hr@neoagency.test','hr'],['karyawan@neoagency.test','employee']]) {
    const member=client();
    const login=await member('workspace_login',{email,password:demoPassword});
    assert.equal(login.user.role,role);
    if (role==='hr') {
      await member('workspace_seed_demo',{password:demoPassword},403);
      await member('workspace_audit',undefined,403);
      const hrData=await member('workspace_data');
      assert.deepEqual(hrData.users,[]);
      assert.equal(hrData.organizations[0].org_code,'KSU');
      assert.equal(hrData.org_members.length,2);
      assert.equal(hrData.cases[0].assigned_name,'Raka Pratama');
    }
  }
  const auditRes=await admin('workspace_audit');
  assert.ok(auditRes.logs.length>=1);
  assert.equal(auditRes.logs[0].action,'workspace_seed_demo');
  assert.equal((await client()('resource_faq')).items.length,2);
  assert.equal((await admin('benefit_questions')).items.length,2);
})

test('admin verification and assignment keep HR disclosure separate', async () => {
  const {Organizations,Assignment}=await load('Management.tsx')
  assert.match(render(Organizations,{data}),/Verifikasi organisasi/)
  assert.match(render(Assignment,{item,data}),/tidak otomatis/)
  assert.doesNotMatch(render(Assignment,{item:{...item,origin:'hr'},data}),/name="organization_id"/)
})

test('admin review compares cases, supports revocation and protects HR ownership',async()=>{
  const {Review,CaseReview}=await load('Review.tsx')
  const suspect={...item,id:8,ref:'REF-2',review_flag:'possible',duplicate_of:7,origin:'public'}
  const props={data:{...data,cases:[suspect,item],organizations:[{...org,verification:'verified'}]}}
  const html=render(Review,props)
  for (const value of ['REF-1','REF-2','Tutup sebagai duplikat','Bukan duplikat']) assert.ok(html.includes(value), value)
  const view=extra=>render(CaseReview,{...props,item:{...suspect,...extra}})
  assert.match(view({}),/Bagikan ke HR/)
  assert.match(view({shared:1}),/Cabut akses HR/)
  assert.doesNotMatch(view({origin:'hr'}),/Cabut akses HR|Bagikan ke HR/)
  assert.match(view({review_flag:'none'}),/Tandai kemungkinan duplikat/)
})

test('corporate org profile fields and HR company directory render cleanly', async () => {
  const { Organizations } = await load('Management.tsx')
  const { HrCompanyDirectory, ServiceCatalogPanel } = await load('OperationalPanels.tsx')
  const richOrg = { ...org, org_code: 'KSU', contact_name: 'Nadia Putri', employee_estimate: '62 karyawan', verification: 'verified' }
  const orgHtml = render(Organizations, { data: { ...data, organizations: [richOrg] } })
  for (const text of ['KSU', 'Nadia Putri', '62 karyawan', 'name="org_code"', 'name="contact_name"', 'name="employee_estimate"']) {
    assert.ok(orgHtml.includes(text), text)
  }
  const dirHtml = render(HrCompanyDirectory, {
    user: { id: 4, name: 'Nadia', role: 'hr', organization_id: 4 },
    data: { ...data, organizations: [richOrg], org_members: [
      { id: 4, name: 'Nadia Putri', email: 'hr@neoagency.test', role: 'hr', active: 1, position: 'HR Manager' },
      { id: 5, name: 'Dimas Prakoso', email: 'emp@neoagency.test', role: 'employee', active: 1, position: 'Staff' },
    ] },
  })
  for (const text of ['Direktori akun perusahaan', 'hr@neoagency.test', 'emp@neoagency.test', 'Kode: KSU']) {
    assert.ok(dirHtml.includes(text), text)
  }
  const catHtml = render(ServiceCatalogPanel, { data: { ...data, cases: [item] } })
  assert.ok(catHtml.includes('Katalog skema konsultasi korporat'))
})