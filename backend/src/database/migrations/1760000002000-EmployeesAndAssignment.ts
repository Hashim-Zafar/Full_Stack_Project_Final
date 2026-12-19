import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy providers remain independent; existing service requests remain unassigned. */
export class EmployeesAndAssignment1760000002000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
ALTER TABLE provider_profiles
  ADD COLUMN business_type varchar NOT NULL DEFAULT 'INDEPENDENT',
  ADD COLUMN business_name text,
  ADD COLUMN business_address text,
  ADD CONSTRAINT chk_provider_business_type CHECK (
    business_type IN ('INDEPENDENT','TEAM')
    AND (business_type <> 'TEAM' OR (business_name IS NOT NULL AND btrim(business_name) <> ''))
  );
CREATE TABLE provider_employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  provider_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT,
  name text NOT NULL,
  phone text,
  status varchar NOT NULL DEFAULT 'ACTIVE',
  is_available_now boolean NOT NULL DEFAULT false,
  UNIQUE (provider_id,id),
  CHECK (status IN ('ACTIVE','INACTIVE')),
  CHECK (status <> 'INACTIVE' OR is_available_now = false)
);
CREATE INDEX idx_provider_employees_provider_status ON provider_employees (provider_id,status);
CREATE TABLE employee_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  employee_id uuid NOT NULL REFERENCES provider_employees(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  UNIQUE (employee_id,service_id)
);
CREATE INDEX idx_employee_services_service ON employee_services (service_id);
CREATE TABLE employee_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  employee_id uuid NOT NULL REFERENCES provider_employees(id) ON DELETE RESTRICT,
  day_of_week integer NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  UNIQUE (employee_id,day_of_week,start_time,end_time),
  CHECK (day_of_week BETWEEN 0 AND 6 AND start_time < end_time)
);
CREATE TABLE employee_time_off (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  employee_id uuid NOT NULL REFERENCES provider_employees(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text,
  CHECK (ends_at > starts_at)
);
CREATE INDEX idx_employee_time_off_employee_start ON employee_time_off (employee_id,starts_at);
ALTER TABLE service_requests
  ADD COLUMN assigned_employee_id uuid,
  ADD CONSTRAINT fk_service_request_provider_employee
    FOREIGN KEY (provider_id,assigned_employee_id)
    REFERENCES provider_employees(provider_id,id) ON DELETE RESTRICT;
CREATE INDEX idx_service_requests_employee_status_schedule
  ON service_requests (assigned_employee_id,status,scheduled_at);
`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
DROP INDEX idx_service_requests_employee_status_schedule;
ALTER TABLE service_requests DROP CONSTRAINT fk_service_request_provider_employee,
  DROP COLUMN assigned_employee_id;
DROP TABLE employee_time_off;
DROP TABLE employee_availability;
DROP TABLE employee_services;
DROP TABLE provider_employees;
ALTER TABLE provider_profiles DROP CONSTRAINT chk_provider_business_type,
  DROP COLUMN business_address, DROP COLUMN business_name, DROP COLUMN business_type;
`);
  }
}
