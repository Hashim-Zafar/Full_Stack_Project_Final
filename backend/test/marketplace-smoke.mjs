// Run against a fresh migrated, seeded local database and a running API.
// DEMO_SEED_PASSWORD must match the seed password.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = process.env.API_BASE ?? 'http://localhost:3000/api';
const password = process.env.DEMO_SEED_PASSWORD;
if (!password) throw new Error('Set DEMO_SEED_PASSWORD');
let checks = 0;
async function call(path, method = 'GET', body, token, status = 200) {
  const multipart = body instanceof FormData;
  const res = await fetch(base + path, {
    method,
    headers: { ...(multipart ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
  });
  const raw = await res.text();
  let result;
  try { result = JSON.parse(raw); } catch { result = raw; }
  assert.equal(res.status, status, `${method} ${path}: ${raw}`);
  checks++;
  return result;
}
async function login(email) {
  return (await call('/auth/login','POST',{email,password},undefined,201)).accessToken;
}
const admin = await login('admin@example.test');
const customer = await login('customer@example.test');
const provider = await login('plumber@example.test');
await call('/health');
await call('/admin/dashboard','GET',undefined,customer,403);
const categories = await call('/categories');
assert.ok(categories.items.length > 0);
const services = await call('/services');
const plumbing = services.items.find(item => item.name === 'Plumbing');
assert.ok(plumbing);
const me = await call('/providers/me','GET',undefined,provider);
assert.equal(me.verificationStatus,'APPROVED');
const list = await call('/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04');
assert.ok(list.items.some(p=>p.id===me.id));
assert.ok(!('user' in list.items[0]));
const rank = await call('/recommendations/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04&budget=100000', 'GET', undefined, customer);
assert.ok(rank.items.some(p=>p.id===me.id));
assert.ok(rank.items.every(p=>p.matchScore>=0&&p.matchScore<=100));
const address=await call('/addresses','POST',{label:'Demo family address',address:'Fictional service location',city:'ISLAMABAD',latitude:33.69,longitude:73.04},customer,201);
await call('/addresses/'+address.id,'PATCH',{label:'Demo updated'},customer);
await call('/addresses/'+address.id,'DELETE',undefined,customer);
const reg=await call('/auth/register','POST',{name:'Fictional new provider', email:randomUUID()+'@example.test', password, role:'PROVIDER'},undefined,201);
const token=reg.accessToken;
const newProfile=await call('/providers/me','GET',undefined,token);
await call('/providers/'+newProfile.id,'GET',undefined,undefined,404);
await call('/providers/me/availability-status','PATCH',{isOnline:true},token,409);
await call('/providers/me','PATCH',{city:'ISLAMABAD',latitude:33.70,longitude:73.05,experienceYears:3,description:'Fictional test account'},token);
await call('/providers/me/services','POST',{serviceId:plumbing.id,inspectionFee:30000,minPrice:30000,maxPrice:100000},token,201);
await call('/providers/me/availability','PUT',{slots:[{dayOfWeek:1,startTime:'08:00',endTime:'20:00'}]},token);
await call('/providers/me/availability','PUT',{slots:[{dayOfWeek:1,startTime:'08:00',endTime:'12:00'},{dayOfWeek:1,startTime:'11:00',endTime:'13:00'}]},token,400);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'APPROVED'},admin,409);
const docForm=new FormData();
docForm.set('documentType','DEMO_ID');
docForm.set('file',new Blob(['%PDF-1.4\nFictional demo verification only\n%%EOF'],{type:'application/pdf'}),'demo.pdf');
const doc=await call('/providers/me/documents','POST',docForm,token,201);
assert.ok(!('filePath' in doc));
await call('/provider-documents/'+doc.id+'/download','GET',undefined,customer,403);
await call('/provider-documents/'+doc.id+'/download','GET',undefined,provider,404);
await call('/provider-documents/'+doc.id+'/download','GET',undefined,admin);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'APPROVED'},admin);
await call('/providers/me/availability-status','PATCH',{isOnline:true},token);
const discovered=await call('/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04&onlineOnly=true');
assert.ok(discovered.items.some(p=>p.id===newProfile.id));
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'SUSPENDED',note:'Smoke test'},admin);
await call('/providers/'+newProfile.id,'GET',undefined,undefined,404);
const dash=await call('/admin/dashboard','GET',undefined,admin);
assert.equal(dash.currency,'PKR');
assert.ok((await call('/admin/audit-logs','GET',undefined,admin)).total>0);
console.log('Marketplace API smoke checks passed:',checks);
