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
test('program publication follows current membership and audience', {skip:process.env.NEO_INTEGRATION !== '1'}, async t => {
  const work = await mkdtemp(join(process.env.TMPDIR || tmpdir(),'neo-resources-'));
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
  child.stderr.resume(); assert.ok(base, startup); await delay(60);
  function client(){
    let cookie='',csrf='';
    return async (action,body,expected=200,token=csrf)=>{
      const response=await fetch(base+'/api/index.php?action='+action,{method:body?'POST':'GET',
        headers:{cookie,'Content-Type':'application/json','X-CSRF-Token':token},body:body?JSON.stringify(body):undefined});
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      const data=await response.json();
      assert.equal(response.status,expected,`${action}: ${response.status} ${data.message??''}`);
      if(data.csrf)csrf=data.csrf;
      return data;
    };
  }
  const guest=client(), admin=client();
  await admin('login',{username:'test-admin',password,turnstileToken:'XXXX.DUMMY.TOKEN.XXXX'});
  assert.equal((await admin('workspace_session')).user.role,'admin');
  for(const name of ['Usaha Satu','Usaha Dua']) await admin('workspace_organization',{name,benefits:'Rawat inap',guide:'Baca panduan HR'});
  const initial=await admin('workspace_data');
  const company=initial.organizations.find(x=>x.name==='Usaha Satu').id;
  const other=initial.organizations.find(x=>x.name==='Usaha Dua').id;
  async function member(name,role,organization_id){
    const email=name+'@example.invalid';
    await admin('workspace_user',{email,name,role,organization_id,password});
    const call=client(); const session=await call('workspace_login',{email,password});
    assert.equal(session.user.role,role);
    return {call,id:session.user.id};
  }
  const staff=await member('staff','consultant',null),hr=await member('hr','hr',company), employee=await member('worker','employee',company), external=await member('other','hr',other);
  const program={kind:'program',title:'Manfaat',category:'Panduan',summary:'Rawat jalan',highlights:'A\nB',audience:'hr',organization_ids:[],status:'draft'}
  const read=async client=>(await client('resource_list')).items
  await guest('resource_list',undefined,401)
  await staff.call('resource_list',undefined,403)
  await hr.call('resource_save',program,403)
  await admin('resource_save',program,419,'')
  const {id}=await admin('resource_save',program)
  assert.equal((await read(admin))[0].id,id)
  assert.deepEqual(await read(hr.call),[])
  const published={...program,id,status:'published'}
  await admin('resource_save',published,400)
  await admin('resource_save',{...published,organization_ids:[999999]},400)
  await admin('resource_save',{...published,organization_ids:[company]})
  const [item]=await read(hr.call)
  assert.equal(item.summary,program.summary)
  assert.equal(item.organization_ids,undefined)
  assert.deepEqual(await read(employee.call),[])
  assert.deepEqual(await read(external.call),[])
  await admin('resource_save',{...published,organization_ids:[company,other],audience:'both'})
  assert.equal((await read(employee.call))[0].highlights,program.highlights)
  assert.equal((await read(external.call))[0].id,id)
  await admin('resource_save',{...published,organization_ids:[other]})
  assert.deepEqual(await read(hr.call),[])
  const faq={kind:'faq',title:'Apa syaratnya?',summary:'Bawa kartu.',category:'Klaim',status:'draft'}
  const publicItems=async ()=>(await client()('resource_faq')).items
  const created=await admin('resource_save',faq)
  assert.deepEqual(await publicItems(),[])
  await admin('resource_save',{...faq,id:created.id,status:'published'})
  assert.deepEqual(await publicItems(),[{title:faq.title,summary:faq.summary,category:faq.category}])
  await admin('resource_save',{...faq,id:created.id})
  assert.deepEqual(await publicItems(),[])
  await admin('resource_save',{...program,id})
  assert.deepEqual(await read(external.call),[])
  await admin('resource_save',{...published,id,organization_ids:[company],audience:'both',status:'archived'})
  assert.equal((await read(admin)).find(x=>x.id===id).status,'archived')
  assert.deepEqual(await read(hr.call),[])
  assert.deepEqual(await read(employee.call),[])
})

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'esbuild'
import { createRequire } from 'node:module'

test('only admins see publication controls; contact page offers FAQ', async () => {
  const result = await build({ entryPoints: ['src/workspace/Resources.tsx'], bundle: true, write: false,
    jsx: 'automatic', platform: 'node', packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent' })
  const mod = { exports: {} }
  new Function('module', 'require', result.outputFiles[0].text)(mod, createRequire(import.meta.url))
  const { Resources, PublicFaq } = mod.exports
  const view = role => renderToStaticMarkup(createElement(Resources, {user:{role}, data:{organizations:[]}, csrf:'token'}))
  assert.match(view('admin'), /Tambah program/)
  assert.match(view('admin'), /Tambah FAQ/)
  for (const role of ['hr','employee']) {
    const html = renderToStaticMarkup(createElement(Resources, {user:{role}, data:{organizations:[]}, csrf:'token'}))
    assert.match(html, /Program kesehatan/)
    assert.doesNotMatch(html, /Tambah|Draf|Terbitkan|Diarsipkan|Arsipkan/)
  }
  assert.equal(view('consultant'),'')
  assert.match(renderToStaticMarkup(createElement(PublicFaq)), /Pertanyaan yang sering diajukan/)
})
