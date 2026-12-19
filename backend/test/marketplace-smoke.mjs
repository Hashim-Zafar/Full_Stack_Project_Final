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
await call('/providers?sort=distance','GET',undefined,undefined,400);
await call('/providers?scheduledAt=2029-01-01','GET',undefined,undefined,400);
await call('/users/me','PATCH',{name:'   '},customer,400);
await call('/auth/register','POST',{name:'   ',email:randomUUID()+'@example.test',password,role:'CUSTOMER'},undefined,400);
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
await call('/addresses/'+address.id,'PATCH',{latitude:33.70},customer,400);
await call('/addresses/'+address.id,'DELETE',undefined,customer);
const applicantEmail=randomUUID()+'@example.test';
await call('/auth/register','POST',{name:'Fictional new provider',email:applicantEmail,password,role:'PROVIDER'},undefined,400);
const form=new FormData();
form.set('data', JSON.stringify({
 name:'Fictional new provider',email:applicantEmail,password,phone:'0300-0000000',
 businessType:'INDEPENDENT',businessAddress:'Fictional test location',description:'Fictional test account',
 city:'ISLAMABAD',latitude:33.70,longitude:73.05,experienceYears:3,serviceRadiusKm:20,
 services:[{serviceId:plumbing.id,inspectionFee:30000,minPrice:30000,maxPrice:100000}],
 workingHours:[{dayOfWeek:1,startTime:'08:00',endTime:'20:00'}],documentTypes:['DEMO_ID']
}));
form.append('files',new Blob(['%PDF-1.4\nFictional application document\n%%EOF'],{type:'application/pdf'}),'demo.pdf');
const application=await call('/provider-applications','POST',form,undefined,201);
await call('/auth/login','POST',{email:applicantEmail,password},undefined,401);
await call('/admin/provider-applications/'+application.id+'/decision','PATCH',{status:'APPROVED'},admin);
const reg=await call('/auth/login','POST',{email:applicantEmail,password},undefined,201);
const token=reg.accessToken;
const newProfile=await call('/providers/me','GET',undefined,token);
assert.equal(newProfile.verificationStatus,'APPROVED');
assert.equal(newProfile.isOnline,false);
await call('/providers/me','PATCH',{longitude:73.06},token,400);
await call('/providers/me/availability','PUT',{slots:[{dayOfWeek:1,startTime:'08:00',endTime:'20:00'}]},token);
await call('/providers/me/availability','PUT',{slots:[{dayOfWeek:1,startTime:'08:00',endTime:'12:00'},{dayOfWeek:1,startTime:'11:00',endTime:'13:00'}]},token,400);
const docForm=new FormData();
docForm.set('documentType','DEMO_ID');
docForm.set('file',new Blob(['%PDF-1.4\nFictional demo verification only\n%%EOF'],{type:'application/pdf'}),'demo.pdf');
const doc=await call('/providers/me/documents','POST',docForm,token,201);
assert.ok(!('filePath' in doc));
await call('/provider-documents/'+doc.id+'/download','GET',undefined,customer,403);
await call('/provider-documents/'+doc.id+'/download','GET',undefined,provider,404);
await call('/provider-documents/'+doc.id+'/download','GET',undefined,admin);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'REJECTED',note:'Demo document rejected'},admin);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'APPROVED'},admin,409);
const newDocForm=new FormData();
newDocForm.set('documentType','DEMO_ID');
newDocForm.set('file',new Blob(['%PDF-1.4\nRevised fictional demo verification\n%%EOF'],{type:'application/pdf'}),'revised-demo.pdf');
await call('/providers/me/documents','POST',newDocForm,token,201);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'APPROVED'},admin);
await call('/providers/me/availability-status','PATCH',{isOnline:true},token);
const discovered=await call('/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04&onlineOnly=true');
assert.ok(discovered.items.some(p=>p.id===newProfile.id));
const tooLittle=await call('/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04&budget=50000');
assert.ok(!tooLittle.items.some(p=>p.id===newProfile.id),'Fee plus minimum estimate should exceed 50000');
const enough=await call('/providers?serviceId='+plumbing.id+'&latitude=33.69&longitude=73.04&budget=60000');
assert.ok(enough.items.some(p=>p.id===newProfile.id));
await call('/admin/users/'+reg.user.id+'/status','PATCH',{accountStatus:'SUSPENDED',note:'Smoke test suspension'},admin);
await call('/providers/me','GET',undefined,token,401);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'APPROVED'},admin,409);
await call('/admin/users/'+reg.user.id+'/status','PATCH',{accountStatus:'ACTIVE'},admin);
const off=await call('/providers/me','GET',undefined,token);
assert.equal(off.isOnline,false);
await call('/admin/providers/'+newProfile.id+'/verification','PATCH',{verificationStatus:'SUSPENDED',note:'Smoke test'},admin);
await call('/providers/'+newProfile.id,'GET',undefined,undefined,404);
const dash=await call('/admin/dashboard','GET',undefined,admin);
assert.equal(dash.currency,'PKR');
assert.ok('averageResponseMinutes' in dash && 'cityDemand' in dash && 'completionRate' in dash);
if(process.env.EXPECT_DASHBOARD_FIXTURE==='1'){
 assert.equal(dash.totalRequests,1);
 assert.equal(dash.cityDemand.ISLAMABAD,1);
 assert.equal(dash.averageResponseMinutes,5);
 assert.equal(dash.completionRate,100);
 assert.equal(dash.commission,5000);
 assert.equal(dash.settledGross,100000);
 assert.equal(dash.providerEarnings,95000);
 assert.ok(dash.monthly.some(row=>row.commission===5000&&row.gross===100000));
}
const newCategory=await call('/categories','POST',{name:'Smoke category '+randomUUID()},admin,201);
const newService=await call('/services','POST',{name:'Smoke service',categoryId:newCategory.id},admin,201);
await call('/categories/'+newCategory.id,'DELETE',undefined,admin);
const catalog=await call('/services?categoryId='+newCategory.id);
assert.equal(catalog.total,0);
await call('/categories/'+newCategory.id,'PATCH',{isActive:true},admin);
const restored=await call('/services?categoryId='+newCategory.id);
assert.equal(restored.items[0].id,newService.id);
await call('/services/'+plumbing.id,'DELETE',undefined,admin);
const afterDisable=await call('/admin/dashboard','GET',undefined,admin);
assert.ok(afterDisable.onlineProviders<dash.onlineProviders,'Disabling the last active offering should remove it from online provider count');
await call('/services/'+plumbing.id,'PATCH',{isActive:true},admin);
assert.ok((await call('/admin/audit-logs','GET',undefined,admin)).total>0);
console.log('Marketplace API smoke checks passed:',checks);
