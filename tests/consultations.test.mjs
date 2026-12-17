import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

// Run against a disposable PHP process, never an existing site or database.
test('company consultation lifecycle and role boundaries', {skip:process.env.NEO_INTEGRATION !== '1'}, async t => {
  const work = await mkdtemp(join(tmpdir(),'neo-case-'));
  const password = randomUUID();
  const local = join(process.env.LOCALAPPDATA || '.', 'Programs','NeoPHP84','php.exe');
  const php = process.env.PHP_BIN || (existsSync(local) ? local : 'php');
  const options = php === local ? ['-d',`extension_dir=${dirname(local)}/ext`,'-d',`curl.cainfo=${dirname(local)}/ca-bundle.pem`,...['curl','mbstring','pdo_sqlite'].flatMap(x=>['-d',`extension=${x}`])] : [];
  const child = spawn(php,[...options,'-S','127.0.0.1:0','scripts/router.php'],{env:{...process.env,
    NEO_AGENCY_DB_DSN:`sqlite:${work}/data.sqlite`,NEO_AGENCY_SESSION_PATH:work,NEO_AGENCY_TURNSTILE_TEST:'1',
    NEO_AGENCY_ADMIN_USERNAME:'test-admin',NEO_AGENCY_ADMIN_PASSWORD:password}});
  t.after(async()=>{ if(child.exitCode===null){child.kill(); await once(child,'exit')} await rm(work,{recursive:true,force:true}); });
  const startup = String((await once(child.stderr,'data'))[0]);
  const base = startup.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base, startup); await delay(60);
  function client(){
    let cookie='',csrf='';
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
  const guest=client(), admin=client();
  const brief={key:randomUUID(),company:'Usaha Satu',name:'HR Uji',email:'hr@example.invalid',product:'pruworks',benefits:['rawat-jalan'],consent:true};
  const receipt=await guest('brief_create',brief);
  assert.ok(receipt.ref && receipt.token);
  assert.deepEqual(await guest('brief_create',brief),receipt);
  await guest('brief_create',{...brief,company:'Berubah'},409);
  await guest('brief_create',{...brief,consent:false},400);
  await guest('brief_track',{ref:receipt.ref,token:randomUUID()},404);
  await guest('workspace_data',undefined,401);
  await admin('login',{username:'test-admin',password,turnstileToken:'XXXX.DUMMY.TOKEN.XXXX'});
  assert.equal((await admin('workspace_session')).user.role,'admin');
  for(const name of ['Usaha Satu','Usaha Dua']) await admin('workspace_organization',{name,benefits:'Rawat inap',guide:'Baca panduan HR'});
  const initial=await admin('workspace_data');
  assert.equal(initial.cases.length,1);
  const id=initial.cases[0].id;
  const company=initial.organizations.find(x=>x.name==='Usaha Satu').id;
  const other=initial.organizations.find(x=>x.name==='Usaha Dua').id;
  async function member(name,role,organization_id){
    const email=name+'@example.invalid';
    await admin('workspace_user',{email,name,role,organization_id,password,position:'Koordinator'});
    const call=client(); const session=await call('workspace_login',{email,password});
    assert.equal(session.user.role,role);
    return {call,id:session.user.id};
  }
  const staff=await member('staff','consultant',null),hr=await member('hr','hr',company), employee=await member('worker','employee',company), external=await member('other','hr',other);
  const directory=await admin('workspace_data');
  assert.equal(directory.users.find(u=>u.id===staff.id).position,'Koordinator');
  await admin('workspace_user',{email:'long@example.invalid',name:'Too long',role:'consultant',password,position:'x'.repeat(121)},400);
  assert.ok(!(await admin('workspace_data')).users.some(u=>u.name==='Too long'));
  const peer=await member('peer','employee',company);
  await guest('benefit_questions',undefined,401);
  await employee.call('benefit_ask',{question:' '},400);
  await employee.call('benefit_ask',{question:'Bagaimana cara melihat panduan?',topic:'Prosedur Cashless & RS Rekanan',subject:'Kartu peserta'});
  const [question]=(await admin('benefit_questions')).items;
  assert.equal(question.organization,'Usaha Satu');
  assert.equal(question.topic,'Prosedur Cashless & RS Rekanan');
  assert.equal(question.subject,'Kartu peserta');
  assert.deepEqual((await peer.call('benefit_questions')).items,[]);
  await external.call('benefit_questions',undefined,403);
  await employee.call('benefit_answer',{id:question.id,answer:'tidak'},403);
  await admin('benefit_answer',{id:question.id,answer:'Lihat menu manfaat.'});
  assert.equal((await employee.call('benefit_questions')).items[0].answer,'Lihat menu manfaat.');
  assert.equal((await hr.call('workspace_data')).cases.length,0);
  await staff.call('workspace_update',{id,status:'review'},404);
  await hr.call('workspace_assign',{id,assigned_to:staff.id,organization_id:company},403);
  await admin('workspace_assign',{id,assigned_to:staff.id,organization_id:company});
  assert.deepEqual((await hr.call('workspace_data')).cases,[]);
  await admin('workspace_verify',{id:company,verification:'verified'});
  await admin('workspace_share',{id,organization_id:company,shared:true,note:'Identitas HR dikonfirmasi'});
  await staff.call('workspace_update',{id,status:'done',summary:''},400);
  await staff.call('workspace_update',{id,status:'review',note:'INTERNAL_ONLY',summary:''});
  await staff.call('workspace_update',{id,status:'done',note:'',summary:'Tinjau rawat jalan'});
  assert.ok(JSON.stringify(await staff.call('workspace_data')).includes('INTERNAL_ONLY'));
  const version=(await admin('workspace_data')).cases.find(c=>c.id===id).version;
  const decision={id,version,outcome:'won'};
  await staff.call('workspace_outcome',decision,403);
  await admin('workspace_outcome',{...decision,outcome:'other'},400);
  await admin('workspace_outcome',decision);
  await admin('workspace_outcome',decision,409);
  assert.equal((await admin('workspace_data')).cases.find(c=>c.id===id).outcome,'won');
  assert.ok(!('outcome' in (await staff.call('workspace_data')).cases[0]));
  const view=await hr.call('workspace_data');
  assert.ok(!('outcome' in view.cases[0]));
  assert.equal(view.cases[0].summary,'Tinjau rawat jalan');
  assert.ok(!JSON.stringify(view).includes('INTERNAL_ONLY'));
  assert.equal((await external.call('workspace_data')).cases.length,0);
  const worker=await employee.call('workspace_data');
  assert.equal(worker.cases.length,0);assert.equal(worker.organizations.length,1);assert.equal(worker.organizations[0].benefits,'Rawat inap');
  await employee.call('workspace_update',{id,status:'review'},403);
  const tracked=await client()('brief_track',{ref:receipt.ref,token:receipt.token});
  assert.equal(tracked.status,'done');assert.equal(tracked.history.length,3);
  for(const hidden of ['INTERNAL_ONLY',brief.email,brief.company,receipt.token]) assert.ok(!JSON.stringify(tracked).includes(hidden));
  assert.equal((await admin('workspace_data')).reports.done,1);
  await admin('workspace_access',{id:staff.id,active:false});
  assert.equal((await admin('workspace_data')).cases.find(c=>c.id===id).assigned_to,staff.id);
  await staff.call('workspace_data',undefined,401);
  const own=await hr.call('brief_create',{...brief,key:randomUUID()});
  assert.ok((await hr.call('workspace_data')).cases.some(row=>row.ref===own.ref));
  await hr.call('workspace_logout',{});await hr.call('workspace_data',undefined,401);
});