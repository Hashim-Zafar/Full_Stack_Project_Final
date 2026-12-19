import { MigrationInterface, QueryRunner } from 'typeorm';

/** Add application review and durable email delivery records without replacing existing accounts. */
export class PlatformApplications1760000001000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
CREATE TABLE provider_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  email text NOT NULL,
  password_hash text,
  name text NOT NULL,
  phone text NOT NULL,
  business_type varchar NOT NULL,
  business_name text,
  business_address text NOT NULL,
  description text NOT NULL,
  experience_years integer NOT NULL,
  city varchar NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  service_radius_km double precision NOT NULL,
  services jsonb NOT NULL,
  working_hours jsonb NOT NULL,
  status varchar NOT NULL DEFAULT 'PENDING',
  decision_note text,
  reviewed_by_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_at timestamptz,
  approved_user_id uuid UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  approved_provider_id uuid UNIQUE REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  CHECK (email = lower(btrim(email)) AND email <> ''),
  CHECK (business_type IN ('INDEPENDENT','TEAM') AND (business_type <> 'TEAM' OR (business_name IS NOT NULL AND btrim(business_name) <> ''))),
  CHECK (city IN ('ISLAMABAD','RAWALPINDI')),
  CHECK (experience_years BETWEEN 0 AND 70 AND service_radius_km BETWEEN 0.5 AND 100),
  CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  CHECK (jsonb_typeof(services) = 'array' AND jsonb_array_length(services) > 0),
  CHECK (jsonb_typeof(working_hours) = 'array' AND jsonb_array_length(working_hours) > 0),
  CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  CHECK (
    (status = 'PENDING' AND password_hash IS NOT NULL AND reviewed_by_id IS NULL AND reviewed_at IS NULL AND approved_user_id IS NULL AND approved_provider_id IS NULL)
    OR (status = 'APPROVED' AND password_hash IS NULL AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL AND approved_user_id IS NOT NULL AND approved_provider_id IS NOT NULL)
    OR (status = 'REJECTED' AND password_hash IS NULL AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL AND approved_user_id IS NULL AND approved_provider_id IS NULL AND decision_note IS NOT NULL AND btrim(decision_note) <> '')
  )
);
CREATE UNIQUE INDEX uq_provider_applications_pending_email ON provider_applications (email) WHERE status = 'PENDING';
CREATE INDEX idx_provider_applications_status_created ON provider_applications (status, created_at);
CREATE TABLE provider_application_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  application_id uuid NOT NULL REFERENCES provider_applications(id) ON DELETE RESTRICT,
  document_type varchar NOT NULL,
  file_path text NOT NULL UNIQUE,
  original_name text NOT NULL,
  content_type varchar NOT NULL,
  CHECK (document_type IN ('DEMO_ID','DEMO_CERTIFICATE','DEMO_EXPERIENCE')),
  CHECK (content_type IN ('application/pdf','image/jpeg','image/png'))
);
CREATE INDEX idx_application_documents_application ON provider_application_documents (application_id);
CREATE TABLE email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  event_type varchar NOT NULL,
  recipient_email text NOT NULL,
  request_id uuid REFERENCES service_requests(id) ON DELETE RESTRICT,
  application_id uuid REFERENCES provider_applications(id) ON DELETE RESTRICT,
  notification_id uuid REFERENCES notifications(id) ON DELETE RESTRICT,
  template_payload jsonb NOT NULL,
  event_key text NOT NULL UNIQUE,
  status varchar NOT NULL DEFAULT 'PENDING',
  attempt_count integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  lease_until timestamptz,
  resend_message_id text,
  last_error text,
  sent_at timestamptz,
  CHECK (status IN ('PENDING','PROCESSING','SENT','FAILED','SKIPPED')),
  CHECK (attempt_count >= 0),
  CHECK (jsonb_typeof(template_payload) = 'object')
);
CREATE INDEX idx_email_outbox_status_next_attempt ON email_outbox (status,next_attempt_at);
CREATE INDEX idx_email_outbox_lease ON email_outbox (status,lease_until);
`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
DROP TABLE email_outbox;
DROP TABLE provider_application_documents;
DROP TABLE provider_applications;
`);
  }
}
