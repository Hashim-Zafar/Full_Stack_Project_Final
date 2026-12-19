import { MigrationInterface, QueryRunner } from 'typeorm';
export class CustomerExperience1760000003000 implements MigrationInterface {
  name = 'CustomerExperience1760000003000';
  async up(q: QueryRunner) {
    await q.query(`
CREATE TABLE family_members (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 name text NOT NULL, relationship text NOT NULL, phone text, address text NOT NULL,
 city varchar NOT NULL CHECK(city IN ('ISLAMABAD','RAWALPINDI')),
 latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
 longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
 consent_confirmed_at timestamptz NOT NULL, archived_at timestamptz,
 UNIQUE(customer_id,id)
);
CREATE TABLE favorite_providers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
 UNIQUE(customer_id,provider_id)
);
ALTER TABLE service_requests ADD COLUMN family_member_id uuid,
 ADD COLUMN reminder_sent_at timestamptz,
 ADD CONSTRAINT fk_request_family_customer FOREIGN KEY(customer_id,family_member_id) REFERENCES family_members(customer_id,id) ON DELETE RESTRICT;
CREATE INDEX idx_requests_customer_family ON service_requests(customer_id,family_member_id);
CREATE INDEX idx_requests_due_reminder ON service_requests(scheduled_at) WHERE status='ACCEPTED' AND reminder_sent_at IS NULL AND request_type='SCHEDULED';
`);
  }
  async down(q: QueryRunner) {
    await q.query(`
DROP INDEX idx_requests_due_reminder;
DROP INDEX idx_requests_customer_family;
ALTER TABLE service_requests DROP CONSTRAINT fk_request_family_customer, DROP COLUMN family_member_id, DROP COLUMN reminder_sent_at;
DROP TABLE favorite_providers;
DROP TABLE family_members;
`);
  }
}
