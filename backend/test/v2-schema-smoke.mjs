import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { DataSource } = require('typeorm');
const { databaseOptions } = require('../dist/database/database-options');
const {
  InitialSchema1760000000000,
} = require('../dist/database/migrations/1760000000000-InitialSchema');
const {
  ProviderApplication,
  ProviderApplicationDocument,
  ProviderEmployee,
  ServiceRequest,
  EmailOutbox,
} = require('../dist/database/entities');

const url = process.env.V2_SCHEMA_TEST_DATABASE_URL;
const mode = process.argv[2];
if (!url || !['fresh', 'upgrade'].includes(mode)) {
  throw new Error('Use V2_SCHEMA_TEST_DATABASE_URL and argument fresh|upgrade');
}
const parsed = new URL(url);
if (
  !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) ||
  !parsed.pathname.endsWith('_test')
) {
  throw new Error('Use a new, disposable localhost database ending in _test');
}
process.env.DATABASE_URL = url;
const options = databaseOptions();
let db = new DataSource({ ...options, migrations: [InitialSchema1760000000000], entities: [] });
async function row(sql, params = []) {
  return (await db.query(sql, params))[0];
}
async function code(promise, expected) {
  await assert.rejects(promise, (e) => e.driverError?.code === expected || e.code === expected);
}
async function fixtures() {
  const admin = await row(
    "INSERT INTO users(email,password_hash,name,role) VALUES('fixture-admin@example.test','demo-hash','Demo Admin','ADMIN') RETURNING id",
  );
  const customer = await row(
    "INSERT INTO users(email,password_hash,name,role) VALUES('fixture-customer@example.test','demo-hash','Demo Customer','CUSTOMER') RETURNING id",
  );
  const p1 = await row(
    "INSERT INTO users(email,password_hash,name,role) VALUES('fixture-provider1@example.test','demo-hash','Demo Provider 1','PROVIDER') RETURNING id",
  );
  const p2 = await row(
    "INSERT INTO users(email,password_hash,name,role) VALUES('fixture-provider2@example.test','demo-hash','Demo Provider 2','PROVIDER') RETURNING id",
  );
  const profile1 = await row(
    "INSERT INTO provider_profiles(user_id,city,latitude,longitude,verification_status) VALUES($1,'ISLAMABAD',33.69,73.04,'APPROVED') RETURNING id",
    [p1.id],
  );
  const profile2 = await row(
    "INSERT INTO provider_profiles(user_id,city,latitude,longitude,verification_status) VALUES($1,'RAWALPINDI',33.6,73.07,'APPROVED') RETURNING id",
    [p2.id],
  );
  const category = await row(
    "INSERT INTO service_categories(name) VALUES('Fixture category') RETURNING id",
  );
  const service = await row(
    "INSERT INTO services(category_id,name) VALUES($1,'Fixture service') RETURNING id",
    [category.id],
  );
  const request = await row(
    "INSERT INTO service_requests(customer_id,provider_id,service_id,recipient_name,service_address,city,latitude,longitude,description,request_type,status) VALUES($1,$2,$3,'Demo Recipient','Fictional demo address','ISLAMABAD',33.69,73.04,'Demo request','IMMEDIATE','REQUESTED') RETURNING id",
    [customer.id, profile1.id, service.id],
  );
  return { admin, p1, p2, profile1, profile2, service, request };
}
try {
  await db.initialize();
  const count = await row(
    "SELECT COUNT(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
  );
  assert.equal(count.n, 0, 'test DB must be blank; this script never drops existing tables');
  let data;
  if (mode === 'upgrade') {
    assert.equal((await db.runMigrations()).length, 1);
    data = await fixtures();
  }
  await db.destroy();
  db = new DataSource(options);
  await db.initialize();
  const applied = await db.runMigrations();
  assert.equal(applied.length, mode === 'upgrade' ? 3 : 4);
  assert.equal((await db.runMigrations()).length, 0, 'migration re-run should do nothing');
  if (!data) data = await fixtures();
  const { admin, p1, profile1, profile2, service, request } = data;
  const legacy = await row(
    'SELECT business_type,business_name FROM provider_profiles WHERE id=$1',
    [profile1.id],
  );
  assert.equal(legacy.business_type, 'INDEPENDENT');
  assert.equal(legacy.business_name, null);
  const oldRequest = await db.getRepository(ServiceRequest).findOneByOrFail({ id: request.id });
  assert.equal(oldRequest.assignedEmployeeId, null);
  assert.equal(oldRequest.status, 'REQUESTED');
  const appRepo = db.getRepository(ProviderApplication);
  const input = {
    email: 'application@example.test',
    passwordHash: 'fictional-fixture-hash',
    name: 'Demo applicant',
    phone: '00000000000',
    businessType: 'TEAM',
    businessName: 'Demo team',
    businessAddress: 'Fictional demo address',
    description: 'Fictional demo provider',
    experienceYears: 2,
    city: 'ISLAMABAD',
    latitude: 33.69,
    longitude: 73.04,
    serviceRadiusKm: 10,
    services: [{ serviceId: service.id, inspectionFee: 10000 }],
    workingHours: [{ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }],
  };
  const app = await appRepo.save({ ...input });
  assert.equal(app.status, 'PENDING');
  assert.equal((await appRepo.findOneByOrFail({ id: app.id })).passwordHash, undefined);
  const selected = await appRepo
    .createQueryBuilder('app')
    .addSelect('app.passwordHash')
    .where('app.id = :id', { id: app.id })
    .getOneOrFail();
  assert.equal(selected.passwordHash, 'fictional-fixture-hash');
  await code(appRepo.save({ ...input }), '23505');
  await code(appRepo.update(app.id, { status: 'APPROVED' }), '23514');
  const docs = db.getRepository(ProviderApplicationDocument);
  const document = await docs.save({
    applicationId: app.id,
    documentType: 'DEMO_ID',
    filePath: 'fictional-demo.pdf',
    originalName: 'demo.pdf',
    contentType: 'application/pdf',
  });
  assert.equal((await docs.findOneByOrFail({ id: document.id })).filePath, undefined);
  await appRepo.update(app.id, {
    status: 'REJECTED',
    passwordHash: null,
    reviewedById: admin.id,
    reviewedAt: new Date(),
    decisionNote: 'Fictional rejection',
  });
  const resubmitted = await appRepo.save({ ...input });
  assert.notEqual(resubmitted.id, app.id);
  await appRepo.update(resubmitted.id, {
    status: 'APPROVED',
    passwordHash: null,
    reviewedById: admin.id,
    reviewedAt: new Date(),
    approvedUserId: p1.id,
    approvedProviderId: profile1.id,
  });
  await db.query(
    "UPDATE provider_profiles SET business_type='TEAM',business_name='Fictional team' WHERE id=$1",
    [profile1.id],
  );
  const employees = db.getRepository(ProviderEmployee);
  const own = await employees.save({ providerId: profile1.id, name: 'Demo employee' });
  const other = await employees.save({ providerId: profile2.id, name: 'Other demo employee' });
  assert.equal(own.status, 'ACTIVE');
  assert.equal(own.isAvailableNow, false);
  await code(employees.update(own.id, { status: 'INACTIVE', isAvailableNow: true }), '23514');
  await code(
    db.query('UPDATE service_requests SET assigned_employee_id=$1 WHERE id=$2', [
      other.id,
      request.id,
    ]),
    '23503',
  );
  await db.getRepository(ServiceRequest).update(request.id, { assignedEmployeeId: own.id });
  const assigned = await db.getRepository(ServiceRequest).findOneOrFail({
    where: { id: request.id },
    relations: { assignedEmployee: true, provider: true },
  });
  assert.equal(assigned.assignedEmployee.id, own.id);
  assert.equal(assigned.provider.id, profile1.id);
  await db.query('INSERT INTO employee_services(employee_id,service_id) VALUES($1,$2)', [
    own.id,
    service.id,
  ]);
  await code(
    db.query('INSERT INTO employee_services(employee_id,service_id) VALUES($1,$2)', [
      own.id,
      service.id,
    ]),
    '23505',
  );
  await code(
    db.query(
      "INSERT INTO employee_availability(employee_id,day_of_week,start_time,end_time) VALUES($1,8,'09:00','17:00')",
      [own.id],
    ),
    '23514',
  );
  await code(
    db.query(
      "INSERT INTO employee_time_off(employee_id,starts_at,ends_at) VALUES($1,'2027-01-02T09:00:00Z','2027-01-01T09:00:00Z')",
      [own.id],
    ),
    '23514',
  );
  const emails = db.getRepository(EmailOutbox);
  const outbox = {
    eventType: 'APPLICATION_APPROVED',
    recipientEmail: 'application@example.test',
    applicationId: resubmitted.id,
    eventKey: 'fixture-application-approval',
    templatePayload: { applicationId: resubmitted.id },
  };
  assert.equal((await emails.save({ ...outbox })).status, 'PENDING');
  await code(emails.save({ ...outbox }), '23505');
  console.log(
    'PASS',
    mode,
    'additive schema, migration idempotence, legacy data, application review, hidden fields, employee ownership, schedule checks and outbox uniqueness',
  );
  // Only after checking the DB was initially blank, demonstrate all three additive migrations can be reverted and re-applied.
  await db.undoLastMigration();
  await db.undoLastMigration();
  await db.undoLastMigration();
  assert.equal(
    (await row('SELECT status FROM service_requests WHERE id=$1', [request.id])).status,
    'REQUESTED',
  );
  assert.equal((await db.runMigrations()).length, 3);
  assert.equal(
    (await row('SELECT business_type FROM provider_profiles WHERE id=$1', [profile1.id]))
      .business_type,
    'INDEPENDENT',
  );
  console.log('PASS', mode, 'rollback / re-apply, old request retained');
} finally {
  if (db.isInitialized) await db.destroy();
}
