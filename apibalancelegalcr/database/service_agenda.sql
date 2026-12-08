-- =====================================================================
-- Balance Legal CR - Service Agenda
-- Script consolidado: estructura completa y datos de presentación
-- MySQL 8.0.16 o superior (los CHECK se validan desde esa versión)
-- Contraseñas de prueba: Admin2026*Balance, Encargado2026*Balance, Cliente2026*Balance
-- =====================================================================

DROP DATABASE IF EXISTS service_agenda;
CREATE DATABASE service_agenda
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;
USE service_agenda;

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- MODULE 1: USERS AND BUSINESS
-- ---------------------------------------------------------------------

-- Catalog of the three system roles (client, manager, admin)
CREATE TABLE roles (
  id         TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(20)      NOT NULL,           -- used by the code
  name       VARCHAR(50)      NOT NULL,           -- shown to the user
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB;

-- Physical locations of the business
CREATE TABLE branches (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,              -- shown on the public home page
  address     VARCHAR(255) NOT NULL,
  phone       VARCHAR(20)  NULL,
  email       VARCHAR(254) NULL,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE, -- soft delete
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_branches_name (name)
) ENGINE=InnoDB;

-- One single row with everything that changes from one business to another
CREATE TABLE business_settings (
  id                   TINYINT UNSIGNED NOT NULL,
  business_name        VARCHAR(100)     NOT NULL,
  legal_id             VARCHAR(20)      NULL,      -- cedula juridica
  about_text           TEXT             NULL,      -- public home page intro
  logo_path            VARCHAR(255)     NULL,
  primary_color        CHAR(7)          NOT NULL DEFAULT '#0001B4',
  secondary_color      CHAR(7)          NOT NULL DEFAULT '#ABB0F4',
  currency_code        CHAR(3)          NOT NULL DEFAULT 'CRC',
  tax_rate             DECIMAL(5,2)     NOT NULL DEFAULT 13.00,
  timezone             VARCHAR(50)      NOT NULL DEFAULT 'America/Costa_Rica',
  client_cancel_hours  TINYINT UNSIGNED NOT NULL DEFAULT 24,
  manager_cancel_hours TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_settings_single_row CHECK (id = 1),
  CONSTRAINT chk_settings_tax CHECK (tax_rate >= 0 AND tax_rate <= 100)
) ENGINE=InnoDB;

-- Everyone who logs in. branch_id = branch the user MANAGES (managers only).
-- Rules the DB cannot enforce (validated in the API):
--   * a manager belongs to at most one branch; branch_id stays NULL
--     until the admin assigns the manager to a branch
--   * only one admin
--   * self-registration always creates a client
CREATE TABLE users (
  id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  role_id       TINYINT UNSIGNED NOT NULL,
  branch_id     INT UNSIGNED     NULL,
  first_name    VARCHAR(60)      NOT NULL,
  last_name     VARCHAR(80)      NOT NULL,
  id_number     VARCHAR(20)      NULL,            -- cedula, used on invoices
  email         VARCHAR(254)     NOT NULL,
  password_hash VARCHAR(255)     NOT NULL,        -- password_hash() output
  phone         VARCHAR(20)      NULL,
  address       VARCHAR(255)     NULL,
  birth_date    DATE             NULL,
  is_active     BOOLEAN          NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_id_number (id_number),
  CONSTRAINT fk_users_role   FOREIGN KEY (role_id)   REFERENCES roles(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_users_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Person who attends appointments (lawyer, barber, doctor...).
-- branch_id = branch where the provider WORKS.
-- user_id is NULL for providers without a login; UNIQUE makes it 1:1.
CREATE TABLE providers (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NULL,
  branch_id    INT UNSIGNED NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  title        VARCHAR(60)  NULL,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_providers_user (user_id),
  CONSTRAINT fk_providers_user   FOREIGN KEY (user_id)   REFERENCES users(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_providers_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MODULE 2: CATALOG
-- ---------------------------------------------------------------------

-- Predefined product categories (used by the category filter)
CREATE TABLE product_categories (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(80)  NOT NULL,
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB;

-- Products. Business-specific fields: delivery_format, delivery_days.
-- "Best sellers" is NOT a column: it is computed from invoice_items.
CREATE TABLE products (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  category_id     INT UNSIGNED  NOT NULL,
  name            VARCHAR(120)  NOT NULL,
  description     TEXT          NULL,
  price           DECIMAL(12,2) NOT NULL,
  image_path      VARCHAR(255)  NULL,
  delivery_format ENUM('physical','digital') NOT NULL DEFAULT 'physical',
  delivery_days   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_name (name),
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Services that can be booked. Business-specific fields: modality, requirements.
-- duration_minutes is used to compute the appointment end time.
CREATE TABLE services (
  id               INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  name             VARCHAR(120)      NOT NULL,
  description      TEXT              NULL,
  price            DECIMAL(12,2)     NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL,
  image_path       VARCHAR(255)      NULL,
  modality         ENUM('in_person','virtual','home') NOT NULL DEFAULT 'in_person',
  requirements     TEXT              NULL,        -- documents the client must bring
  is_active        BOOLEAN           NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_services_name (name),
  CONSTRAINT chk_services_price CHECK (price >= 0),
  CONSTRAINT chk_services_duration CHECK (duration_minutes > 0)
) ENGINE=InnoDB;

-- Many-to-many: which branch offers which service.
-- Composite PK: the same pair cannot be registered twice.
CREATE TABLE branch_services (
  branch_id  INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (branch_id, service_id),
  CONSTRAINT fk_bs_branch  FOREIGN KEY (branch_id)  REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_bs_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MODULE 3: AGENDA
-- ---------------------------------------------------------------------

-- Opening hours per branch and DATE. A date can have several ranges
-- (e.g. morning and afternoon), so there is no UNIQUE key: overlaps
-- between ranges are validated in the API, as well as "the date cannot
-- be in the past" and "at least 5 days and 8 hours".
CREATE TABLE branch_schedules (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  branch_id     INT UNSIGNED NOT NULL,
  schedule_date DATE         NOT NULL,
  start_time    TIME         NOT NULL,
  end_time      TIME         NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedule_branch_date (branch_id, schedule_date),
  CONSTRAINT chk_schedule_range CHECK (end_time > start_time),
  CONSTRAINT fk_schedule_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Blocked hours of a branch on a given date (same shape as branch_schedules,
-- so the overlap query is the same for both tables).
-- provider_id NULL = the whole branch is blocked.
-- Overlaps (block-block and block-schedule) are validated in the API.
-- When a block is created, the API cancels the appointments inside the range.
CREATE TABLE schedule_blocks (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  branch_id   INT UNSIGNED NOT NULL,
  provider_id INT UNSIGNED NULL,
  block_date  DATE         NOT NULL,
  start_time  TIME         NOT NULL,
  end_time    TIME         NOT NULL,
  reason      VARCHAR(150) NULL,
  created_by  INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_blocks_branch_date (branch_id, block_date),
  CONSTRAINT chk_blocks_range CHECK (end_time > start_time),
  CONSTRAINT fk_blocks_branch   FOREIGN KEY (branch_id)   REFERENCES branches(id)  ON DELETE RESTRICT,
  CONSTRAINT fk_blocks_provider FOREIGN KEY (provider_id) REFERENCES providers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_blocks_user     FOREIGN KEY (created_by)  REFERENCES users(id)     ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Appointment statuses with the fixed color used across the whole app
CREATE TABLE appointment_statuses (
  id         TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(20)      NOT NULL,
  name       VARCHAR(50)      NOT NULL,
  color_hex  CHAR(7)          NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_appt_status_code (code)
) ENGINE=InnoDB;

-- Appointments (bookings).
-- ends_at is stored so the overlap check is a simple range query;
-- the overlap itself is validated in the API, per provider.
-- reminder_sent_at is the "notified" field used by the scheduled task.
CREATE TABLE appointments (
  id                  INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  client_id           INT UNSIGNED     NOT NULL,
  provider_id         INT UNSIGNED     NOT NULL,
  branch_id           INT UNSIGNED     NOT NULL,
  service_id          INT UNSIGNED     NOT NULL,
  status_id           TINYINT UNSIGNED NOT NULL,
  starts_at           DATETIME         NOT NULL,
  ends_at             DATETIME         NOT NULL,
  notes               TEXT             NULL,
  created_by          INT UNSIGNED     NOT NULL,   -- client or manager who booked
  reminder_sent_at    DATETIME         NULL,
  cancelled_at        DATETIME         NULL,
  cancellation_reason VARCHAR(255)     NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appt_provider_start (provider_id, starts_at),
  KEY idx_appt_branch_start   (branch_id, starts_at),
  KEY idx_appt_reminder       (reminder_sent_at, starts_at),
  CONSTRAINT chk_appt_range CHECK (ends_at > starts_at),
  CONSTRAINT fk_appt_client   FOREIGN KEY (client_id)   REFERENCES users(id)                ON DELETE RESTRICT,
  CONSTRAINT fk_appt_provider FOREIGN KEY (provider_id) REFERENCES providers(id)            ON DELETE RESTRICT,
  CONSTRAINT fk_appt_branch   FOREIGN KEY (branch_id)   REFERENCES branches(id)             ON DELETE RESTRICT,
  CONSTRAINT fk_appt_service  FOREIGN KEY (service_id)  REFERENCES services(id)             ON DELETE RESTRICT,
  CONSTRAINT fk_appt_status   FOREIGN KEY (status_id)   REFERENCES appointment_statuses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appt_creator  FOREIGN KEY (created_by)  REFERENCES users(id)                ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Questions asked when booking. service_id NULL = applies to every service.
CREATE TABLE booking_questions (
  id            INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  service_id    INT UNSIGNED      NULL,
  question_text VARCHAR(255)      NOT NULL,
  answer_type   ENUM('text','yes_no','number') NOT NULL DEFAULT 'text',
  is_required   BOOLEAN           NOT NULL DEFAULT TRUE,
  sort_order    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active     BOOLEAN           NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_questions_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Many-to-many: answers of an appointment to the booking questions.
-- Composite PK: a question cannot be answered twice in the same appointment.
CREATE TABLE appointment_answers (
  appointment_id INT UNSIGNED NOT NULL,
  question_id    INT UNSIGNED NOT NULL,
  answer_text    TEXT         NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (appointment_id, question_id),
  CONSTRAINT fk_answers_appt     FOREIGN KEY (appointment_id) REFERENCES appointments(id)      ON DELETE RESTRICT,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id)    REFERENCES booking_questions(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MODULE 4: INVOICING
-- ---------------------------------------------------------------------

-- Invoice statuses (assumption to confirm with the professor):
-- proforma -> issued (firm) | void
CREATE TABLE invoice_statuses (
  id         TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(20)      NOT NULL,
  name       VARCHAR(50)      NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoice_status_code (code)
) ENGINE=InnoDB;

-- Invoice header. While status = proforma it works as the persisted "cart":
-- it lives in the database, so it survives logout.
-- appointment_id UNIQUE = 1:1 with the appointment (NULL for direct sales).
-- Totals are stored as a snapshot because an invoice is a legal document.
CREATE TABLE invoices (
  id             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  invoice_number VARCHAR(20)      NULL,            -- assigned when issued
  appointment_id INT UNSIGNED     NULL,
  client_id      INT UNSIGNED     NOT NULL,
  branch_id      INT UNSIGNED     NOT NULL,
  status_id      TINYINT UNSIGNED NOT NULL,
  issued_by      INT UNSIGNED     NULL,            -- manager/admin who issued it
  issued_at      DATETIME         NULL,
  subtotal       DECIMAL(12,2)    NOT NULL DEFAULT 0.00,
  tax_total      DECIMAL(12,2)    NOT NULL DEFAULT 0.00,
  total          DECIMAL(12,2)    NOT NULL DEFAULT 0.00,
  payment_method  VARCHAR(20)    NULL,            -- reserved for a future version
  amount_received DECIMAL(12,2)  NULL,
  change_due      DECIMAL(12,2)  NULL,
  emailed_at     DATETIME         NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoices_number (invoice_number),
  UNIQUE KEY uq_invoices_appointment (appointment_id),
  KEY idx_invoices_status_issued (status_id, issued_at),
  CONSTRAINT chk_invoices_amounts CHECK (subtotal >= 0 AND tax_total >= 0 AND total >= 0),
  CONSTRAINT fk_invoices_appt   FOREIGN KEY (appointment_id) REFERENCES appointments(id)     ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_client FOREIGN KEY (client_id)      REFERENCES users(id)            ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_branch FOREIGN KEY (branch_id)      REFERENCES branches(id)         ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_status FOREIGN KEY (status_id)      REFERENCES invoice_statuses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_issuer FOREIGN KEY (issued_by)      REFERENCES users(id)            ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Invoice lines. Each line is EITHER a service OR a product (enforced by CHECK).
-- Price, tax and description are copied at sale time so old invoices never change.
-- Note: MySQL rejects a CHECK on columns whose foreign key uses CASCADE or
-- SET NULL (error 3823), so these foreign keys must stay RESTRICT.
CREATE TABLE invoice_items (
  id            INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  invoice_id    INT UNSIGNED      NOT NULL,
  service_id    INT UNSIGNED      NULL,
  product_id    INT UNSIGNED      NULL,
  description   VARCHAR(150)      NOT NULL,
  quantity      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  unit_price    DECIMAL(12,2)     NOT NULL,
  tax_rate      DECIMAL(5,2)      NOT NULL,
  line_subtotal DECIMAL(12,2)     NOT NULL,
  line_tax      DECIMAL(12,2)     NOT NULL,
  line_total    DECIMAL(12,2)     NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_items_product (product_id),
  CONSTRAINT chk_items_one_item_type CHECK ((service_id IS NULL) <> (product_id IS NULL)),
  CONSTRAINT chk_items_quantity      CHECK (quantity > 0),
  CONSTRAINT chk_items_amounts       CHECK (unit_price >= 0 AND tax_rate >= 0),
  CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
  CONSTRAINT fk_items_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- DATOS
-- ---------------------------------------------------------------------

-- las llaves foráneas se revisan al final para no depender del orden
SET FOREIGN_KEY_CHECKS = 0;

-- appointments
INSERT INTO `appointments` (`id`, `client_id`, `provider_id`, `branch_id`, `service_id`, `status_id`, `starts_at`, `ends_at`, `notes`, `created_by`, `reminder_sent_at`, `cancelled_at`, `cancellation_reason`, `created_at`, `updated_at`) VALUES
(1, 5, 1, 1, 1, 4, '2026-10-05 09:00:00', '2026-10-05 10:00:00', NULL, 5, '2026-10-04 08:00:00', NULL, NULL, '2026-10-01 10:15:00', '2026-11-24 10:53:43'),
(2, 6, 2, 1, 2, 4, '2026-10-06 14:00:00', '2026-10-06 15:00:00', NULL, 2, '2026-10-05 08:00:00', NULL, NULL, '2026-10-02 08:30:00', '2026-11-24 10:53:43'),
(3, 7, 1, 1, 3, 2, '2026-10-20 10:00:00', '2026-10-20 11:00:00', NULL, 7, NULL, NULL, NULL, '2026-10-12 19:40:00', '2026-11-24 10:53:43'),
(4, 8, 2, 1, 1, 1, '2026-10-22 15:00:00', '2026-10-22 16:00:00', NULL, 8, NULL, NULL, NULL, '2026-10-14 11:05:00', '2026-11-24 10:53:43'),
(5, 9, 3, 2, 1, 4, '2026-10-07 08:00:00', '2026-10-07 09:00:00', NULL, 9, '2026-10-06 08:00:00', NULL, NULL, '2026-10-03 16:20:00', '2026-11-24 10:53:43'),
(6, 5, 3, 2, 3, 5, '2026-10-13 11:00:00', '2026-10-13 12:00:00', NULL, 5, NULL, '2026-10-11 09:00:00', 'El cliente indicó que no puede asistir.', '2026-10-08 13:10:00', '2026-11-24 10:53:43'),
(7, 6, 3, 2, 1, 3, '2026-10-21 13:00:00', '2026-10-21 14:00:00', NULL, 3, NULL, NULL, NULL, '2026-10-09 10:45:00', '2026-11-24 10:53:43'),
(8, 7, 4, 3, 2, 4, '2026-10-08 10:00:00', '2026-10-08 11:00:00', NULL, 4, '2026-10-07 08:00:00', NULL, NULL, '2026-10-04 09:30:00', '2026-11-24 10:53:43'),
(9, 8, 4, 3, 1, 6, '2026-10-09 16:00:00', '2026-10-09 17:00:00', NULL, 8, '2026-10-08 08:00:00', NULL, NULL, '2026-10-05 15:00:00', '2026-11-24 10:53:43'),
(10, 9, 4, 3, 3, 1, '2026-10-23 09:00:00', '2026-10-23 10:00:00', NULL, 9, NULL, NULL, NULL, '2026-10-14 17:25:00', '2026-11-24 10:53:43'),
(11, 5, 2, 1, 1, 2, '2026-11-25 09:00:00', '2026-11-25 10:00:00', NULL, 2, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(12, 6, 2, 1, 5, 4, '2026-11-25 13:00:00', '2026-11-25 15:00:00', NULL, 2, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-26 12:17:46'),
(13, 9, 2, 1, 4, 4, '2026-11-26 10:00:00', '2026-11-26 11:00:00', NULL, 2, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-26 12:27:08'),
(14, 7, 2, 1, 2, 2, '2026-11-27 08:00:00', '2026-11-27 09:00:00', NULL, 2, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(15, 9, 2, 1, 4, 5, '2026-11-27 13:00:00', '2026-11-27 14:00:00', NULL, 2, NULL, '2026-11-26 12:06:02', 'Emergencia Familiar', '2026-11-26 12:05:34', '2026-11-26 12:06:02'),
(16, 6, 2, 1, 1, 5, '2026-11-30 13:00:00', '2026-11-30 14:00:00', NULL, 2, NULL, '2026-11-26 12:17:19', 'Emergencia Familiar', '2026-11-26 12:16:42', '2026-11-26 12:17:19'),
(17, 7, 2, 1, 2, 5, '2026-11-30 10:00:00', '2026-11-30 11:00:00', NULL, 2, NULL, '2026-11-26 12:26:33', 'Emergencia Familiar', '2026-11-26 12:26:04', '2026-11-26 12:26:33'),
(18, 5, 2, 1, 1, 1, '2027-01-27 11:00:00', '2027-01-27 12:00:00', NULL, 5, NULL, NULL, NULL, '2026-12-05 15:37:45', '2026-12-05 15:37:45');

-- appointment_answers
INSERT INTO `appointment_answers` (`appointment_id`, `question_id`, `answer_text`, `created_at`) VALUES
(1, 1, 'Necesito asesoría para cobrar una deuda de un antiguo socio.', '2026-11-24 10:53:43'),
(1, 2, 'No', '2026-11-24 10:53:43'),
(1, 3, 'No', '2026-11-24 10:53:43'),
(1, 4, '2', '2026-11-24 10:53:46'),
(2, 1, 'Traspaso de un vehículo que compré a un familiar.', '2026-11-24 10:53:43'),
(2, 2, 'No', '2026-11-24 10:53:43'),
(2, 3, 'Sí', '2026-11-24 10:53:43'),
(2, 4, '2', '2026-11-24 10:53:46'),
(3, 1, 'Consulta sobre el proceso de pensión alimentaria.', '2026-11-24 10:53:43'),
(3, 2, 'Sí', '2026-11-24 10:53:43'),
(3, 3, 'Sí', '2026-11-24 10:53:43'),
(3, 4, '1', '2026-11-24 10:53:46'),
(4, 1, 'Revisión de un contrato de alquiler antes de firmarlo.', '2026-11-24 10:53:43'),
(4, 2, 'No', '2026-11-24 10:53:43'),
(4, 3, 'Sí', '2026-11-24 10:53:43'),
(4, 4, '1', '2026-11-24 10:53:46'),
(5, 1, 'Quiero iniciar un proceso de divorcio por mutuo acuerdo.', '2026-11-24 10:53:43'),
(5, 2, 'No', '2026-11-24 10:53:43'),
(5, 3, 'No', '2026-11-24 10:53:43'),
(5, 4, '2', '2026-11-24 10:53:46'),
(6, 1, 'Dudas sobre una herencia sin testamento.', '2026-11-24 10:53:43'),
(6, 2, 'Sí', '2026-11-24 10:53:43'),
(6, 3, 'No', '2026-11-24 10:53:43'),
(6, 4, '3', '2026-11-24 10:53:46'),
(7, 1, 'Asesoría por despido sin responsabilidad patronal.', '2026-11-24 10:53:43'),
(7, 2, 'No', '2026-11-24 10:53:43'),
(7, 3, 'Sí', '2026-11-24 10:53:43'),
(7, 4, '1', '2026-11-24 10:53:46'),
(8, 1, 'Escritura de compraventa de un lote en Escazú.', '2026-11-24 10:53:43'),
(8, 2, 'Sí', '2026-11-24 10:53:43'),
(8, 3, 'Sí', '2026-11-24 10:53:43'),
(8, 4, '2', '2026-11-24 10:53:46'),
(9, 1, 'Constitución de una sociedad anónima para mi negocio.', '2026-11-24 10:53:43'),
(9, 2, 'No', '2026-11-24 10:53:43'),
(9, 3, 'No', '2026-11-24 10:53:43'),
(9, 4, '3', '2026-11-24 10:53:46'),
(10, 1, 'Consulta sobre un accidente de tránsito y el parte oficial.', '2026-11-24 10:53:43'),
(10, 2, 'No', '2026-11-24 10:53:43'),
(10, 3, 'Sí', '2026-11-24 10:53:43'),
(10, 4, '2', '2026-11-24 10:53:46'),
(11, 1, 'Quiero saber cómo reclamar el depósito de garantía de un alquiler.', '2026-11-24 10:53:46'),
(11, 2, 'No', '2026-11-24 10:53:46'),
(11, 3, 'No', '2026-11-24 10:53:46'),
(11, 4, '2', '2026-11-24 10:53:46'),
(12, 1, 'Divorcio por mutuo acuerdo, ya tenemos el convenio conversado.', '2026-11-24 10:53:46'),
(12, 2, 'Sí', '2026-11-24 10:53:46'),
(12, 3, 'No', '2026-11-24 10:53:46'),
(12, 4, '2', '2026-11-24 10:53:46'),
(13, 1, 'Me despidieron y no me pagaron la liquidación completa.', '2026-11-24 10:53:46'),
(13, 2, 'No', '2026-11-24 10:53:46'),
(13, 3, 'Sí', '2026-11-24 10:53:46'),
(13, 4, '1', '2026-11-24 10:53:46'),
(14, 1, 'Traspaso de una casa que heredamos entre hermanos.', '2026-11-24 10:53:46'),
(14, 2, 'Sí', '2026-11-24 10:53:46'),
(14, 3, 'Sí', '2026-11-24 10:53:46'),
(14, 4, '3', '2026-11-24 10:53:46'),
(15, 1, 'Hola', '2026-11-26 12:05:34'),
(15, 2, 'No', '2026-11-26 12:05:34'),
(15, 3, 'No', '2026-11-26 12:05:34'),
(15, 4, '2', '2026-11-26 12:05:34'),
(16, 1, 'Consulta sobre traspaso', '2026-11-26 12:16:42'),
(16, 2, 'Sí', '2026-11-26 12:16:42'),
(16, 3, 'No', '2026-11-26 12:16:42'),
(16, 4, '1', '2026-11-26 12:16:42'),
(17, 1, 'Traspaso de carroo', '2026-11-26 12:26:04'),
(17, 2, 'No', '2026-11-26 12:26:04'),
(17, 3, 'No', '2026-11-26 12:26:04'),
(17, 4, '1', '2026-11-26 12:26:04'),
(18, 1, 'Test', '2026-12-05 15:37:45'),
(18, 2, 'No', '2026-12-05 15:37:45'),
(18, 3, 'No', '2026-12-05 15:37:45'),
(18, 4, '1', '2026-12-05 15:37:45');

-- appointment_statuses
INSERT INTO `appointment_statuses` (`id`, `code`, `name`, `color_hex`, `created_at`, `updated_at`) VALUES
(1, 'pending', 'Pendiente', '#F59E0B', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, 'confirmed', 'Confirmada', '#2563EB', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(3, 'rescheduled', 'Reprogramada', '#7C3AED', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(4, 'completed', 'Completada', '#16A34A', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(5, 'cancelled', 'Cancelada', '#DC2626', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(6, 'no_show', 'No asistió', '#6B7280', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(7, 'in_progress', 'En proceso', '#0891B2', '2026-12-05 12:59:55', '2026-12-05 12:59:55');

-- booking_questions
INSERT INTO `booking_questions` (`id`, `service_id`, `question_text`, `answer_type`, `is_required`, `sort_order`, `is_active`, `created_at`, `updated_at`) VALUES
(1, NULL, 'Describa brevemente el motivo de su consulta', 'text', 1, 1, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, NULL, '¿Ha recibido asesoría legal previa sobre este caso?', 'yes_no', 1, 2, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(3, NULL, '¿Tiene alguna fecha límite o audiencia próxima?', 'yes_no', 1, 3, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(4, NULL, '¿Cuántas personas están involucradas en el caso?', 'number', 1, 4, 1, '2026-11-24 10:53:46', '2026-11-24 10:53:46');

-- branches
INSERT INTO `branches` (`id`, `name`, `description`, `address`, `phone`, `email`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Oficina Central', 'Oficina principal de Balance Legal. Atención en derecho civil, de familia, notarial y trámites registrales.', 'El Rodeo de San Isidro, Alajuela', '2430-1580', 'central@balancelegal.co.cr', 1, '2026-11-24 10:53:41', '2026-12-07 20:57:35'),
(2, 'Sucursal Heredia', 'Atención en derecho laboral y de familia para la provincia de Heredia, con citas presenciales y virtuales.', 'Heredia centro, 100 m norte del parque central', '2260-4471', 'heredia@balancelegal.co.cr', 1, '2026-11-24 10:53:43', '2026-12-07 20:57:35'),
(3, 'Sucursal San José', 'Servicios notariales, constitución de sociedades y traspasos para empresas y particulares de la capital.', 'San José, Barrio Escalante, avenida 7', '2222-9036', 'sanjose@balancelegal.co.cr', 1, '2026-11-24 10:53:43', '2026-12-07 20:57:35'),
(4, 'Sucursal Cartago', 'Atención en derecho agrario, sucesiones y trámites de propiedades para la zona de Cartago.', 'Cartago centro, 200 m sur de la Basílica de los Ángeles', '2551-7814', 'cartago@balancelegal.co.cr', 1, '2026-11-24 10:53:44', '2026-12-07 20:57:35');

-- branch_schedules
INSERT INTO `branch_schedules` (`id`, `branch_id`, `schedule_date`, `start_time`, `end_time`, `created_at`, `updated_at`) VALUES
(1, 1, '2026-11-25', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(2, 1, '2026-11-26', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(3, 1, '2026-11-27', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(4, 1, '2026-11-30', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(6, 2, '2026-11-25', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(7, 2, '2026-11-26', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(8, 2, '2026-11-27', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(9, 2, '2026-11-30', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(10, 2, '2026-12-01', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(11, 3, '2026-11-25', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(12, 3, '2026-11-26', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(13, 3, '2026-11-27', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(14, 3, '2026-11-30', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(15, 3, '2026-12-01', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(16, 4, '2026-11-25', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(17, 4, '2026-11-26', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(18, 4, '2026-11-27', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(19, 4, '2026-11-30', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(20, 4, '2026-12-01', '08:00:00', '17:00:00', '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(26, 4, '2027-01-18', '08:00:00', '17:00:00', '2026-11-26 12:29:43', '2026-11-26 12:29:43'),
(27, 4, '2027-01-19', '08:00:00', '17:00:00', '2026-11-26 12:29:43', '2026-11-26 12:29:43'),
(28, 4, '2027-01-20', '08:00:00', '17:00:00', '2026-11-26 12:29:43', '2026-11-26 12:29:43'),
(29, 4, '2027-01-21', '08:00:00', '17:00:00', '2026-11-26 12:29:43', '2026-11-26 12:29:43'),
(30, 4, '2027-01-22', '08:00:00', '17:00:00', '2026-11-26 12:29:43', '2026-11-26 12:29:43'),
(31, 1, '2026-12-01', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(32, 1, '2026-12-02', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(33, 1, '2026-12-03', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(34, 1, '2026-12-04', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(35, 1, '2026-12-07', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(36, 1, '2026-12-08', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(37, 1, '2026-12-09', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(38, 1, '2026-12-10', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(39, 1, '2026-12-11', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(40, 1, '2026-12-14', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(41, 1, '2026-12-15', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(42, 1, '2026-12-16', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(43, 1, '2026-12-17', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(44, 1, '2026-12-18', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(45, 1, '2026-12-21', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(46, 1, '2026-12-22', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(47, 1, '2026-12-23', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(48, 1, '2026-12-24', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(49, 1, '2026-12-28', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(50, 1, '2026-12-29', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(51, 1, '2026-12-30', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(52, 1, '2026-12-31', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(53, 1, '2027-01-04', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(54, 1, '2027-01-05', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(55, 1, '2027-01-06', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(56, 1, '2027-01-07', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(57, 1, '2027-01-08', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(58, 1, '2027-01-11', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(59, 1, '2027-01-12', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(60, 1, '2027-01-13', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(61, 1, '2027-01-14', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(62, 1, '2027-01-15', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(63, 1, '2027-01-18', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(64, 1, '2027-01-19', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(65, 1, '2027-01-20', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(66, 1, '2027-01-21', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(67, 1, '2027-01-22', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(68, 1, '2027-01-25', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(69, 1, '2027-01-26', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(70, 1, '2027-01-27', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(71, 1, '2027-01-28', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35'),
(72, 1, '2027-01-29', '08:00:00', '17:00:00', '2026-12-07 20:57:35', '2026-12-07 20:57:35');

-- branch_services
INSERT INTO `branch_services` (`branch_id`, `service_id`, `created_at`) VALUES
(1, 1, '2026-11-24 10:53:41'),
(1, 2, '2026-11-24 10:53:41'),
(1, 3, '2026-11-24 10:53:41'),
(1, 4, '2026-11-24 10:53:44'),
(1, 5, '2026-11-24 10:53:44'),
(2, 1, '2026-11-24 10:53:43'),
(2, 3, '2026-11-24 10:53:43'),
(2, 4, '2026-11-24 10:53:44'),
(3, 1, '2026-11-24 10:53:43'),
(3, 2, '2026-11-24 10:53:43'),
(3, 3, '2026-11-24 10:53:43'),
(3, 5, '2026-11-24 10:53:44'),
(4, 1, '2026-11-24 10:53:44'),
(4, 3, '2026-11-24 10:53:44'),
(4, 4, '2026-11-24 10:53:44');

-- business_settings
INSERT INTO `business_settings` (`id`, `business_name`, `legal_id`, `about_text`, `logo_path`, `primary_color`, `secondary_color`, `currency_code`, `tax_rate`, `timezone`, `client_cancel_hours`, `manager_cancel_hours`, `created_at`, `updated_at`) VALUES
(1, 'Balance Legal CR', NULL, 'Servicios legales y notariales con atención personalizada.', NULL, '#0001B4', '#ABB0F4', 'CRC', 13.00, 'America/Costa_Rica', 24, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41');

-- invoices
INSERT INTO `invoices` (`id`, `invoice_number`, `appointment_id`, `client_id`, `branch_id`, `status_id`, `issued_by`, `issued_at`, `subtotal`, `tax_total`, `total`, `payment_method`, `amount_received`, `change_due`, `emailed_at`, `created_at`, `updated_at`) VALUES
(1, 'FAC-0001', 1, 5, 1, 2, 2, '2026-10-05 10:10:00', 30000.00, 3900.00, 33900.00, NULL, NULL, NULL, NULL, '2026-10-01 10:15:00', '2026-11-24 10:53:43'),
(2, 'FAC-0002', 2, 6, 1, 2, 2, '2026-10-06 15:20:00', 100000.00, 13000.00, 113000.00, NULL, NULL, NULL, NULL, '2026-10-02 08:30:00', '2026-11-24 10:53:43'),
(3, 'FAC-0003', 5, 9, 2, 2, 3, '2026-10-07 09:15:00', 63000.00, 8190.00, 71190.00, NULL, NULL, NULL, NULL, '2026-10-03 16:20:00', '2026-11-24 10:53:43'),
(4, 'FAC-0004', 8, 7, 3, 2, 4, '2026-10-08 11:20:00', 149000.00, 19370.00, 168370.00, NULL, NULL, NULL, NULL, '2026-10-04 09:30:00', '2026-11-24 10:53:43'),
(5, 'FAC-0005', NULL, 8, 3, 2, 4, '2026-10-10 14:00:00', 20000.00, 2600.00, 22600.00, NULL, NULL, NULL, NULL, '2026-10-10 13:45:00', '2026-11-24 10:53:43'),
(6, NULL, 3, 7, 1, 1, NULL, NULL, 25000.00, 3250.00, 28250.00, NULL, NULL, NULL, NULL, '2026-10-12 19:40:00', '2026-11-24 10:53:43'),
(7, NULL, 4, 8, 1, 1, NULL, NULL, 30000.00, 3900.00, 33900.00, NULL, NULL, NULL, NULL, '2026-10-14 11:05:00', '2026-11-24 10:53:43'),
(8, 'FAC-0008', 11, 5, 1, 2, 2, '2026-11-26 12:07:44', 30000.00, 3900.00, 33900.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-26 12:07:44'),
(9, NULL, 12, 6, 1, 1, NULL, NULL, 150000.00, 19500.00, 169500.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(10, NULL, 13, 9, 1, 1, NULL, NULL, 35000.00, 4550.00, 39550.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(11, 'FAC-0010', 14, 7, 1, 2, 2, '2026-11-26 12:19:22', 80000.00, 10400.00, 90400.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-26 12:19:22'),
(12, 'FAC-0006', NULL, 9, 1, 2, 2, '2026-11-10 10:30:00', 48000.00, 6240.00, 54240.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(13, 'FAC-0007', NULL, 8, 1, 2, 2, '2026-11-16 15:00:00', 26000.00, 3380.00, 29380.00, NULL, NULL, NULL, NULL, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(14, NULL, 15, 9, 1, 3, NULL, NULL, 35000.00, 4550.00, 39550.00, NULL, NULL, NULL, NULL, '2026-11-26 12:05:34', '2026-11-26 12:06:02'),
(15, NULL, 16, 6, 1, 3, NULL, NULL, 30000.00, 3900.00, 33900.00, NULL, NULL, NULL, NULL, '2026-11-26 12:16:42', '2026-11-26 12:17:19'),
(16, 'FAC-0009', NULL, 8, 1, 3, 2, '2026-11-26 12:18:39', 120000.00, 15600.00, 135600.00, NULL, NULL, NULL, NULL, '2026-11-26 12:18:39', '2026-11-26 12:19:01'),
(17, NULL, 17, 7, 1, 3, NULL, NULL, 80000.00, 10400.00, 90400.00, NULL, NULL, NULL, NULL, '2026-11-26 12:26:04', '2026-11-26 12:26:33'),
(18, 'FAC-0011', NULL, 6, 1, 3, 2, '2026-11-26 12:28:39', 54000.00, 7020.00, 61020.00, NULL, NULL, NULL, NULL, '2026-11-26 12:28:39', '2026-11-26 12:28:51'),
(19, 'FAC-0012', NULL, 8, 1, 3, 2, '2026-11-26 12:55:06', 65000.00, 8450.00, 73450.00, NULL, NULL, NULL, NULL, '2026-11-26 12:55:06', '2026-11-26 12:55:17'),
(20, 'FAC-0013', NULL, 9, 1, 2, 2, '2026-11-26 13:01:48', 100000.00, 13000.00, 113000.00, NULL, NULL, NULL, NULL, '2026-11-26 13:01:38', '2026-11-26 13:01:48'),
(21, NULL, 18, 5, 1, 1, NULL, NULL, 30000.00, 3900.00, 33900.00, NULL, NULL, NULL, NULL, '2026-12-05 15:37:45', '2026-12-05 15:37:45'),
(22, 'FAC-0014', NULL, 5, 1, 2, 2, '2026-12-06 12:31:06', 85000.00, 11050.00, 96050.00, NULL, NULL, NULL, '2026-12-06 12:31:10', '2026-12-06 12:30:49', '2026-12-06 12:31:10');

-- invoice_items
INSERT INTO `invoice_items` (`id`, `invoice_id`, `service_id`, `product_id`, `description`, `quantity`, `unit_price`, `tax_rate`, `line_subtotal`, `line_tax`, `line_total`, `created_at`, `updated_at`) VALUES
(1, 1, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(2, 2, 2, NULL, 'Escrituras y traspasos', 1, 80000.00, 13.00, 80000.00, 10400.00, 90400.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(3, 2, NULL, 2, 'Copia certificada de escritura', 2, 10000.00, 13.00, 20000.00, 2600.00, 22600.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(4, 3, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(5, 3, NULL, 1, 'Certificación de personería jurídica', 1, 15000.00, 13.00, 15000.00, 1950.00, 16950.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(6, 3, NULL, 6, 'Libro de actas de asamblea', 1, 18000.00, 13.00, 18000.00, 2340.00, 20340.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(7, 4, 2, NULL, 'Escrituras y traspasos', 1, 80000.00, 13.00, 80000.00, 10400.00, 90400.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(8, 4, NULL, 3, 'Juego de libros legales de sociedad', 1, 45000.00, 13.00, 45000.00, 5850.00, 50850.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(9, 4, NULL, 4, 'Certificación de propiedad inmueble', 3, 8000.00, 13.00, 24000.00, 3120.00, 27120.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(10, 5, NULL, 5, 'Copia certificada de expediente', 1, 12000.00, 13.00, 12000.00, 1560.00, 13560.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(11, 5, NULL, 4, 'Certificación de propiedad inmueble', 1, 8000.00, 13.00, 8000.00, 1040.00, 9040.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(12, 6, 3, NULL, 'Consulta legal virtual', 1, 25000.00, 13.00, 25000.00, 3250.00, 28250.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(13, 7, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(15, 9, 5, NULL, 'Divorcio por mutuo acuerdo', 1, 150000.00, 13.00, 150000.00, 19500.00, 169500.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(16, 10, 4, NULL, 'Asesoría en derecho laboral', 1, 35000.00, 13.00, 35000.00, 4550.00, 39550.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(18, 12, NULL, 1, 'Certificación de personería jurídica', 2, 15000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(19, 12, NULL, 6, 'Libro de actas de asamblea', 1, 18000.00, 13.00, 18000.00, 2340.00, 20340.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(20, 13, NULL, 2, 'Copia certificada de escritura', 1, 10000.00, 13.00, 10000.00, 1300.00, 11300.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(21, 13, NULL, 4, 'Certificación de propiedad inmueble', 2, 8000.00, 13.00, 16000.00, 2080.00, 18080.00, '2026-11-24 10:53:46', '2026-11-24 10:53:46'),
(22, 14, 4, NULL, 'Asesoría en derecho laboral', 1, 35000.00, 13.00, 35000.00, 4550.00, 39550.00, '2026-11-26 12:05:34', '2026-11-26 12:05:34'),
(23, 8, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 12:07:44', '2026-11-26 12:07:44'),
(24, 15, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 12:16:42', '2026-11-26 12:16:42'),
(25, 16, NULL, 3, 'Juego de libros legales de sociedad', 2, 45000.00, 13.00, 90000.00, 11700.00, 101700.00, '2026-11-26 12:18:39', '2026-11-26 12:18:39'),
(26, 16, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 12:18:39', '2026-11-26 12:18:39'),
(27, 11, 2, NULL, 'Escrituras y traspasos', 1, 80000.00, 13.00, 80000.00, 10400.00, 90400.00, '2026-11-26 12:19:22', '2026-11-26 12:19:22'),
(28, 17, 2, NULL, 'Escrituras y traspasos', 1, 80000.00, 13.00, 80000.00, 10400.00, 90400.00, '2026-11-26 12:26:04', '2026-11-26 12:26:04'),
(29, 18, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 12:28:39', '2026-11-26 12:28:39'),
(30, 18, NULL, 5, 'Copia certificada de expediente', 2, 12000.00, 13.00, 24000.00, 3120.00, 27120.00, '2026-11-26 12:28:39', '2026-11-26 12:28:39'),
(31, 19, 4, NULL, 'Asesoría en derecho laboral', 1, 35000.00, 13.00, 35000.00, 4550.00, 39550.00, '2026-11-26 12:55:06', '2026-11-26 12:55:06'),
(32, 19, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 12:55:06', '2026-11-26 12:55:06'),
(35, 20, 4, NULL, 'Asesoría en derecho laboral', 2, 35000.00, 13.00, 70000.00, 9100.00, 79100.00, '2026-11-26 13:01:48', '2026-11-26 13:01:48'),
(36, 20, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-11-26 13:01:48', '2026-11-26 13:01:48'),
(37, 21, 1, NULL, 'Consulta legal', 1, 30000.00, 13.00, 30000.00, 3900.00, 33900.00, '2026-12-05 15:37:45', '2026-12-05 15:37:45'),
(40, 22, 4, NULL, 'Asesoría en derecho laboral', 2, 35000.00, 13.00, 70000.00, 9100.00, 79100.00, '2026-12-06 12:31:06', '2026-12-06 12:31:06'),
(41, 22, NULL, 1, 'Certificación de personería jurídica', 1, 15000.00, 13.00, 15000.00, 1950.00, 16950.00, '2026-12-06 12:31:06', '2026-12-06 12:31:06');

-- invoice_statuses
INSERT INTO `invoice_statuses` (`id`, `code`, `name`, `created_at`, `updated_at`) VALUES
(1, 'proforma', 'Proforma', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, 'issued', 'Facturado', '2026-11-24 10:53:41', '2026-11-24 10:53:46'),
(3, 'void', 'Anulada', '2026-11-24 10:53:41', '2026-11-24 10:53:41');

-- products
INSERT INTO `products` (`id`, `category_id`, `name`, `description`, `price`, `image_path`, `delivery_format`, `delivery_days`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 'Certificación de personería jurídica', 'Documento emitido por notario que acredita la existencia de una sociedad y quién la representa legalmente.', 15000.00, 'product-1.jpg', 'digital', 1, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(2, 2, 'Copia certificada de escritura', 'Copia fiel de una escritura del protocolo del notario, con sello y firma, válida para trámites oficiales.', 10000.00, 'product-2.jpg', 'physical', 2, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(3, 3, 'Juego de libros legales de sociedad', 'Libros de actas de asamblea de socios, junta directiva y registro de accionistas, legalizados.', 45000.00, 'product-3.jpg', 'physical', 5, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(4, 1, 'Certificación de propiedad inmueble', 'Certificación notarial con la información registral de una propiedad: dueño, medida, gravámenes y anotaciones.', 8000.00, 'product-4.jpg', 'digital', 1, 1, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(5, 2, 'Copia certificada de expediente', 'Copia certificada de un expediente judicial o administrativo para presentar ante otra institución.', 12000.00, 'product-5.jpg', 'physical', 3, 1, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(6, 3, 'Libro de actas de asamblea', 'Libro individual para registrar las actas de asamblea de una sociedad, legalizado ante el Registro Nacional.', 18000.00, 'product-6.jpg', 'physical', 4, 1, '2026-11-24 10:53:43', '2026-11-24 10:53:43');

-- product_categories
INSERT INTO `product_categories` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Certificaciones', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, 'Copias certificadas', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(3, 'Libros legales', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41');

-- providers
INSERT INTO `providers` (`id`, `user_id`, `branch_id`, `display_name`, `title`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'Licda. Alejandra Chavarría', 'Abogada y Notaria', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, 2, 1, 'Lic. Adrián Pérez', 'Abogado', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(3, 3, 2, 'Licda. Mariana Rojas', 'Abogada', 1, '2026-11-24 10:53:43', '2026-11-24 10:53:43'),
(4, 4, 3, 'Lic. Daniel Mora', 'Abogado y Notario', 1, '2026-11-24 10:53:43', '2026-11-24 10:53:43');

-- roles
INSERT INTO `roles` (`id`, `code`, `name`, `created_at`, `updated_at`) VALUES
(1, 'client', 'Cliente', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(2, 'manager', 'Encargado', '2026-11-24 10:53:41', '2026-11-24 10:53:41'),
(3, 'admin', 'Administrador', '2026-11-24 10:53:41', '2026-11-24 10:53:41');

-- schedule_blocks
INSERT INTO `schedule_blocks` (`id`, `branch_id`, `provider_id`, `block_date`, `start_time`, `end_time`, `reason`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, '2026-11-28', '08:00:00', '12:00:00', 'Capacitación interna del personal', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(2, 2, NULL, '2026-11-28', '08:00:00', '12:00:00', 'Inventario de expedientes', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(3, 3, NULL, '2026-11-28', '08:00:00', '12:00:00', 'Mantenimiento de la oficina', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(4, 4, NULL, '2026-11-28', '08:00:00', '12:00:00', 'Jornada de atención comunitaria', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44');

-- services
INSERT INTO `services` (`id`, `name`, `description`, `price`, `duration_minutes`, `image_path`, `modality`, `requirements`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Consulta legal', 'Reunión presencial con un abogado para analizar su caso y orientarle sobre los pasos a seguir.', 30000.00, 60, NULL, 'in_person', 'Cédula de identidad', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(2, 'Escrituras y traspasos', 'Elaboración e inscripción de escrituras de compraventa y traspaso de vehículos o inmuebles.', 80000.00, 60, NULL, 'in_person', 'Cédula y documentos del bien', 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(3, 'Consulta legal virtual', 'Asesoría legal por videollamada para consultas que no requieren documentos originales.', 25000.00, 60, NULL, 'virtual', NULL, 1, '2026-11-24 10:53:41', '2026-11-24 10:53:43'),
(4, 'Asesoría en derecho laboral', 'Análisis de despidos, liquidaciones, horas extra y otros conflictos entre patrono y trabajador.', 35000.00, 60, NULL, 'in_person', 'Contrato laboral, colillas de pago o carta de despido', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44'),
(5, 'Divorcio por mutuo acuerdo', 'Redacción del convenio y presentación del divorcio ante notario cuando ambas partes están de acuerdo.', 150000.00, 120, NULL, 'in_person', 'Cédula de ambos cónyuges y certificación de matrimonio', 1, '2026-11-24 10:53:44', '2026-11-24 10:53:44');

-- users
INSERT INTO `users` (`id`, `role_id`, `branch_id`, `first_name`, `last_name`, `id_number`, `email`, `password_hash`, `phone`, `address`, `birth_date`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 3, NULL, 'Alejandra', 'Chavarría', '1-1024-0587', 'achavarria@balancelegal.co.cr', '$2y$10$YPmKyRymTkKHYaDAT3cYkOcwN6L8xwOolWwT1.dC1Z1WumaB.pkCi', '8846-2310', 'El Rodeo de San Isidro, Alajuela, 300 m este de la iglesia', '1985-03-14', 1, '2026-11-24 10:53:41', '2026-12-07 20:55:49'),
(2, 2, 1, 'Adrián', 'Pérez', '1-1187-0942', 'aperez@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8721-4506', 'San Isidro de Alajuela, residencial Los Robles, casa 12', '1990-07-22', 1, '2026-11-24 10:53:41', '2026-12-07 20:55:49'),
(3, 2, 2, 'Mariana', 'Rojas Vega', '4-0215-0733', 'mrojas@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8390-1174', 'Santo Domingo de Heredia, 200 m norte del parque', '1988-11-05', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(4, 2, 3, 'Daniel', 'Mora Castro', '1-1302-0418', 'dmora@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8654-9821', 'San José, Barrio Escalante, calle 33, edificio Vista Azul', '1987-01-30', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(5, 1, NULL, 'Carlos', 'Jiménez Solano', '2-0634-0219', 'carlos.jimenez@balancelegalcr.com', '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq', '8701-5532', 'Alajuela centro, 150 m sur del Mercado Central', '1992-04-18', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(6, 1, NULL, 'María Fernanda', 'Araya Quesada', '2-0712-0486', 'maria.araya@balancelegalcr.com', '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq', '8825-0917', 'Barva de Heredia, frente a la plaza de deportes', '1995-09-02', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(7, 1, NULL, 'José Pablo', 'Vargas Ureña', '1-1520-0374', 'jose.vargas@balancelegalcr.com', '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq', '8364-7781', 'Curridabat, urbanización José María Zeledón, casa 4B', '1983-12-11', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(8, 1, NULL, 'Ana Lucía', 'Hernández Brenes', '4-0256-0698', 'ana.hernandez@balancelegalcr.com', '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq', '8619-4425', 'Grecia centro, 100 m oeste de la iglesia de metal', '1998-06-25', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(9, 1, NULL, 'Esteban', 'Salazar Murillo', '2-0805-0143', 'esteban.salazar@balancelegalcr.com', '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq', '8957-3016', 'Paraíso de Cartago, 50 m norte de la escuela', '1979-02-08', 1, '2026-11-24 10:53:43', '2026-12-07 20:55:49'),
(10, 2, NULL, 'Valeria', 'Campos Ruiz', '3-0498-0261', 'vcampos@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8517-3348', 'Tres Ríos, La Unión de Cartago, condominio El Sol', '1991-10-14', 1, '2026-11-24 10:53:44', '2026-12-07 20:55:49'),
(11, 2, NULL, 'Andrés', 'Quirós Méndez', '1-1456-0890', 'aquiros@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8932-6057', 'Escazú centro, 200 m sur de la municipalidad', '1989-05-27', 1, '2026-11-24 10:53:44', '2026-12-07 20:55:49'),
(12, 2, NULL, 'Sofía', 'Brenes Alfaro', '2-0781-0315', 'sbrenes@balancelegal.co.cr', '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea', '8478-2269', 'San Pablo de Heredia, residencial Las Flores, casa 21', '1993-08-19', 1, '2026-11-24 10:53:44', '2026-12-07 20:55:49');

SET FOREIGN_KEY_CHECKS = 1;
