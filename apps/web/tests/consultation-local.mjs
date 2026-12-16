import assert from 'node:assert/strict';
import test from 'node:test';
const base = 'http://127.0.0.1:3187/api/consultations';
const post = (url, data) => fetch(url, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
// Run only against a local server with a disposable NEO_DATA_DIR.
test('tracking across sessions exposes only status and timestamps', {skip:process.env.NEO_LOCAL_TEST !== '1'}, async () => {
 const email='test@example.invalid';
 const created=await post(base,{serviceId:'SRV-PACKAGE-5',serviceName:'Paket',requesterName:'Demo Uji',requesterPhone:'081234567890',requesterEmail:email,companyName:'Perusahaan Uji',subject:'Program kesehatan',message:'Simulasi konsultasi paket kesehatan untuk perusahaan.',consent:true});
 const body=await created.json();
 assert.ok(created.ok,body.error);
 const ref=body.consultation.id;
 const res=await post(base+'/track',{ref,email});
 assert.equal(res.status,200);
 const {consultation}=await res.json();
 assert.deepEqual(Object.keys(consultation).sort(),['createdAt','id','status','statusHistory','updatedAt']);
 assert.equal(consultation.id,ref);
 assert.equal(consultation.status,'NEW');
 assert.deepEqual(Object.keys(consultation.statusHistory[0]).sort(),['changedAt','newStatus']);
 assert.equal((await post(base+'/track',{ref,email:'other@example.invalid'})).status,404);

});
const example = {serviceId:'SRV-PACKAGE-5',serviceName:'Paket terstruktur',requesterName:'Demo HR',
 requesterEmail:'uji@example.invalid',subject:'Manfaat opsional',message:'Simulasi kebutuhan rawat jalan perusahaan.',requesterPhone:'081234567890',companyName:'Demo Fiktif'};
const local = {skip: process.env.NEO_LOCAL_TEST !== '1'};
test('public lookup does not accept URL parameters',local,async()=>{
  assert.equal((await fetch(base)).status,405);
});
test('matching email and subject do not disclose duplicate flags',local,async()=>{
  const data={...example,consent:true};
  await post(base,data);
  assert.equal((await (await post(base,data)).json()).kind,'accepted');
});
test('a changed brief cannot replay a previous receipt',local,async()=>{
  const headers={'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()};
  const send=message=>fetch(base,{method:'POST',headers,body:JSON.stringify({...example,message,consent:true})});
  assert.equal((await send(example.message)).status,200);
  assert.equal((await send('Perubahan kebutuhan simulasi untuk manfaat gigi.')).status,409);
});
test('demo requires explicit consent, not a truthy string',local,async()=>{
  for (const consent of [undefined, false, 'false']) {
    const res=await post(base,{...example,consent});
    assert.equal(res.status,400);
    assert.ok((await res.json()).fields.consent);
  }
});
test('receipt and repeat submission return only the reference and no contact data',local, async()=>{
  const key=crypto.randomUUID();
  let ref;
  for(const pass of [1,2]) {
    const res=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({...example,consent:true})});
    const {consultation}=await res.json();
    assert.deepEqual(Object.keys(consultation),['id']);
    if(pass===1) ref=consultation.id;
    else assert.equal(consultation.id,ref);
  }
});
