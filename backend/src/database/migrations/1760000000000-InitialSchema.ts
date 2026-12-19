import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1760000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  email text NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL,
  phone text,
  role varchar NOT NULL,
  account_status varchar NOT NULL DEFAULT 'ACTIVE',
  UNIQUE (email),
  CHECK (role IN ('CUSTOMER', 'PROVIDER', 'ADMIN')),
  CHECK (account_status IN ('ACTIVE', 'SUSPENDED'))
);
CREATE TABLE provider_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  description text NOT NULL DEFAULT '',
  experience_years integer NOT NULL DEFAULT 0,
  verification_status varchar NOT NULL DEFAULT 'PENDING',
  verification_note text,
  city varchar,
  latitude double precision,
  longitude double precision,
  service_radius_km double precision NOT NULL DEFAULT 10,
  is_online boolean NOT NULL DEFAULT false,
  UNIQUE (user_id),
  CHECK (experience_years >= 0 AND service_radius_km > 0),
  CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  CHECK (city IN ('ISLAMABAD', 'RAWALPINDI'))
);
CREATE INDEX idx_provider_profiles_user_id ON provider_profiles (user_id);
CREATE TABLE provider_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  document_type text NOT NULL,
  file_path text NOT NULL,
  verification_status varchar NOT NULL DEFAULT 'PENDING',
  CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'))
);
CREATE INDEX idx_provider_documents_provider_id ON provider_documents (provider_id);
CREATE TABLE addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  label text NOT NULL,
  address text NOT NULL,
  city varchar NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  CHECK (city IN ('ISLAMABAD', 'RAWALPINDI'))
);
CREATE INDEX idx_addresses_customer_id ON addresses (customer_id);
CREATE TABLE service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (name)
);
CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  category_id uuid NOT NULL REFERENCES service_categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (category_id,name)
);
CREATE INDEX idx_services_category_id ON services (category_id);
CREATE TABLE provider_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  inspection_fee integer NOT NULL DEFAULT 0,
  min_price integer,
  max_price integer,
  UNIQUE (provider_id,service_id),
  CHECK (inspection_fee >= 0 AND min_price >= 0 AND max_price >= 0 AND (min_price IS NULL OR max_price IS NULL OR min_price <= max_price))
);
CREATE INDEX idx_provider_services_provider_id ON provider_services (provider_id);
CREATE INDEX idx_provider_services_service_id ON provider_services (service_id);
CREATE TABLE provider_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  day_of_week integer NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  CHECK (day_of_week BETWEEN 0 AND 6 AND start_time < end_time),
  UNIQUE (provider_id,day_of_week,start_time,end_time)
);
CREATE INDEX idx_provider_availability_provider_id ON provider_availability (provider_id);
CREATE TABLE service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  address_id uuid REFERENCES addresses(id) ON DELETE RESTRICT,
  recipient_name text NOT NULL,
  recipient_phone text,
  service_address text NOT NULL,
  city varchar NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  description text NOT NULL,
  request_type varchar NOT NULL,
  scheduled_at timestamptz,
  duration_minutes integer NOT NULL DEFAULT 60,
  completion_confirmed_at timestamptz,
  status varchar NOT NULL DEFAULT 'REQUESTED',
  CHECK (duration_minutes BETWEEN 15 AND 480),
  CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  CHECK ((request_type = 'SCHEDULED' AND scheduled_at IS NOT NULL) OR (request_type = 'IMMEDIATE' AND scheduled_at IS NULL)),
  CHECK (city IN ('ISLAMABAD', 'RAWALPINDI')),
  CHECK (request_type IN ('IMMEDIATE', 'SCHEDULED')),
  CHECK (status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED'))
);
CREATE INDEX idx_service_requests_customer_id ON service_requests (customer_id);
CREATE INDEX idx_service_requests_provider_id ON service_requests (provider_id);
CREATE INDEX idx_service_requests_service_id ON service_requests (service_id);
CREATE INDEX idx_service_requests_address_id ON service_requests (address_id);
CREATE TABLE request_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  uploaded_by_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  file_path text NOT NULL,
  attachment_type varchar NOT NULL,
  CHECK (attachment_type IN ('PROBLEM', 'BEFORE', 'AFTER'))
);
CREATE INDEX idx_request_attachments_request_id ON request_attachments (request_id);
CREATE INDEX idx_request_attachments_uploaded_by_id ON request_attachments (uploaded_by_id);
CREATE TABLE request_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  changed_by_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  previous_status varchar,
  new_status varchar NOT NULL,
  note text,
  CHECK (previous_status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED')),
  CHECK (new_status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED'))
);
CREATE INDEX idx_request_status_history_request_id ON request_status_history (request_id);
CREATE INDEX idx_request_status_history_changed_by_id ON request_status_history (changed_by_id);
CREATE TABLE quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  version integer NOT NULL,
  status varchar NOT NULL DEFAULT 'PENDING',
  total_amount integer NOT NULL,
  note text,
  UNIQUE (request_id,version),
  CHECK (version > 0 AND total_amount >= 0),
  CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUPERSEDED'))
);
CREATE INDEX idx_quotations_request_id ON quotations (request_id);
CREATE TABLE quotation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  quotation_id uuid NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
  description text NOT NULL,
  quantity integer NOT NULL,
  unit_price integer NOT NULL,
  CHECK (quantity > 0 AND unit_price >= 0)
);
CREATE INDEX idx_quotation_items_quotation_id ON quotation_items (quotation_id);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  quotation_id uuid NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
  total_amount integer NOT NULL,
  commission_amount integer NOT NULL,
  provider_earnings integer NOT NULL,
  status varchar NOT NULL DEFAULT 'PENDING',
  settled_at timestamptz,
  UNIQUE (request_id),
  CHECK (total_amount >= 0 AND commission_amount >= 0 AND provider_earnings >= 0 AND total_amount = commission_amount + provider_earnings),
  CHECK (status IN ('PENDING', 'SETTLED', 'FAILED'))
);
CREATE INDEX idx_payments_request_id ON payments (request_id);
CREATE INDEX idx_payments_quotation_id ON payments (quotation_id);
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  content text NOT NULL
);
CREATE INDEX idx_messages_request_id ON messages (request_id);
CREATE INDEX idx_messages_sender_id ON messages (sender_id);
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  rating integer NOT NULL,
  comment text,
  UNIQUE (request_id),
  CHECK (rating BETWEEN 1 AND 5)
);
CREATE INDEX idx_reviews_request_id ON reviews (request_id);
CREATE INDEX idx_reviews_customer_id ON reviews (customer_id);
CREATE INDEX idx_reviews_provider_id ON reviews (provider_id);
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  request_id uuid REFERENCES service_requests(id) ON DELETE RESTRICT,
  type text NOT NULL,
  message text NOT NULL,
  read_at timestamptz
);
CREATE INDEX idx_notifications_user_id ON notifications (user_id);
CREATE INDEX idx_notifications_request_id ON notifications (request_id);
CREATE TABLE disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE RESTRICT,
  raised_by_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reason text NOT NULL,
  resolution text,
  status varchar NOT NULL DEFAULT 'OPEN',
  UNIQUE (request_id),
  CHECK (status IN ('OPEN', 'RESOLVED', 'REJECTED'))
);
CREATE INDEX idx_disputes_request_id ON disputes (request_id);
CREATE INDEX idx_disputes_raised_by_id ON disputes (raised_by_id);
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb
);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs (actor_id);
CREATE UNIQUE INDEX one_pending_quote_per_request ON quotations(request_id) WHERE status = 'PENDING';
CREATE UNIQUE INDEX one_approved_quote_per_request ON quotations(request_id) WHERE status = 'APPROVED';`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE audit_logs;
DROP TABLE disputes;
DROP TABLE notifications;
DROP TABLE reviews;
DROP TABLE messages;
DROP TABLE payments;
DROP TABLE quotation_items;
DROP TABLE quotations;
DROP TABLE request_status_history;
DROP TABLE request_attachments;
DROP TABLE service_requests;
DROP TABLE provider_availability;
DROP TABLE provider_services;
DROP TABLE services;
DROP TABLE service_categories;
DROP TABLE addresses;
DROP TABLE provider_documents;
DROP TABLE provider_profiles;
DROP TABLE users;`);
  }
}
