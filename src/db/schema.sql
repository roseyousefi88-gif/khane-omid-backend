-- خانه امید ایران — tiny OTP backend schema

-- People who signed up (phone verified via OTP).
-- national_id / address / postal_code / emergency contact are stored as-is, NOT verified.
CREATE TABLE IF NOT EXISTS signups (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  phone           VARCHAR(20)  NOT NULL UNIQUE,
  national_id     VARCHAR(10),
  address         TEXT,
  postal_code     VARCHAR(10),
  emergency_contact VARCHAR(160),
  relation        VARCHAR(80),
  guest_name      VARCHAR(120),
  guest_age       INT,
  room_type       VARCHAR(20),   -- 'shared' | 'private' | 'undecided'
  health_notes    TEXT,
  session_token   VARCHAR(64),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Short-lived OTP codes.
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
