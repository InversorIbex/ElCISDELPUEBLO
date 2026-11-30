-- Quejas de la calle y voto diario del gobierno. La API también crea las tablas al arrancar.
BEGIN;
CREATE SCHEMA IF NOT EXISTS poll_private;
REVOKE ALL ON SCHEMA poll_private FROM PUBLIC;

CREATE TABLE IF NOT EXISTS poll_private.calle_quejas (
  id uuid PRIMARY KEY,
  municipality_code text NOT NULL,
  category text NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 20 AND 600),
  alias text CHECK (alias IS NULL OR char_length(alias) BETWEEN 2 AND 24),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calle_quejas_muni_idx ON poll_private.calle_quejas (municipality_code, created_at DESC);

CREATE TABLE IF NOT EXISTS poll_private.calle_ip_window (
  ip_digest char(64) NOT NULL CHECK (ip_digest ~ '^[a-f0-9]{64}$'),
  hit_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calle_ip_window_idx ON poll_private.calle_ip_window (ip_digest, hit_at);

CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_dia (
  day date NOT NULL,
  browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
  grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 5),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 180),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, browser_digest)
);

CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_medida (
  measure_id text NOT NULL,
  browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
  value text NOT NULL CHECK (value IN ('a-favor', 'en-contra')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (measure_id, browser_digest)
);

CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_promesa (
  pledge_id text NOT NULL,
  browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
  value text NOT NULL CHECK (value IN ('cumplido', 'no-cumplido')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pledge_id, browser_digest)
);

ALTER TABLE poll_private.calle_quejas ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_private.calle_ip_window ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_private.gobierno_voto_dia ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_private.gobierno_voto_medida ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_private.gobierno_voto_promesa ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON poll_private.calle_quejas, poll_private.calle_ip_window, poll_private.gobierno_voto_dia, poll_private.gobierno_voto_medida, poll_private.gobierno_voto_promesa FROM PUBLIC;
COMMIT;
