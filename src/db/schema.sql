-- خانه امید ایران — database schema

-- Accounts: one per family registrant. Identified by phone (primary) or email.
CREATE TABLE IF NOT EXISTS accounts (
  id              SERIAL PRIMARY KEY,
  phone           VARCHAR(20) UNIQUE,
  email           VARCHAR(120) UNIQUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Profile fields (filled in later via "تکمیل پروفایل")
  elder_name      VARCHAR(120),
  emergency_1     VARCHAR(160),
  emergency_2     VARCHAR(160),
  melli_code      VARCHAR(10),
  melli_verified  BOOLEAN NOT NULL DEFAULT false,
  address         TEXT,
  postal_code     VARCHAR(10),
  address_verified BOOLEAN NOT NULL DEFAULT false,
  profile_complete BOOLEAN NOT NULL DEFAULT false
);

-- One-time passwords for phone login. Short-lived.
CREATE TABLE IF NOT EXISTS otp_codes (
  id          SERIAL PRIMARY KEY,
  phone       VARCHAR(20) NOT NULL,
  code        VARCHAR(6)  NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  consumed    BOOLEAN NOT NULL DEFAULT false,
  attempts    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_codes (phone);

-- Course registrations (the ثبت‌نام popup / خرید flow).
CREATE TABLE IF NOT EXISTS registrations (
  id              SERIAL PRIMARY KEY,
  account_id      INT REFERENCES accounts(id) ON DELETE SET NULL,
  registrant_name VARCHAR(120) NOT NULL,
  phone           VARCHAR(20)  NOT NULL,
  relation        VARCHAR(80),
  elder_name      VARCHAR(120),
  elder_age       INT,
  room_type       VARCHAR(20),   -- 'shared' | 'private' | 'undecided'
  health_notes    TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'new',  -- new | contacted | confirmed | cancelled
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Contact form messages.
CREATE TABLE IF NOT EXISTS messages (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  phone       VARCHAR(20),
  email       VARCHAR(120),
  subject     VARCHAR(120),
  body        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
