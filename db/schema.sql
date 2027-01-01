-- GeoIndex Postgres schema (PostgreSQL 13+). Portable: works on Heroku Postgres, Neon, Supabase or self-hosted.
-- Applied by db/setup.mjs, which also loads src/data/*.js. Those files are the source of truth: rows are
-- overwritten from them on every setup run, so edit the files, not the tables.
-- Resource ranges follow the app's convention: P90 is the low case and P10 the high case (p90 <= p50 <= p10).

BEGIN;

CREATE TABLE IF NOT EXISTS basins (
  id              text PRIMARY KEY,                 -- e.g. 'lamu', 'rovuma_off'
  name            text NOT NULL,
  country         text NOT NULL,
  type            text NOT NULL,                    -- Rift, Passive Margin, Intracratonic, ...
  status          text NOT NULL CHECK (status IN ('Frontier', 'Exploration', 'Appraisal', 'Development', 'Production')),
  area_km2        integer CHECK (area_km2 > 0),
  depth_min_m     integer,
  depth_max_m     integer,
  formations      text[] NOT NULL DEFAULT '{}',
  plays           text[] NOT NULL DEFAULT '{}',
  oil_mmbo_p90    numeric,
  oil_mmbo_p50    numeric,
  oil_mmbo_p10    numeric,
  gas_tcf_p90     numeric,
  gas_tcf_p50     numeric,
  gas_tcf_p10     numeric,
  wells_drilled   integer CHECK (wells_drilled >= 0),    -- NULL = unknown, 0 = known to be undrilled
  discovery_year  integer,
  lat             numeric(8, 5) NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng             numeric(8, 5) NOT NULL CHECK (lng BETWEEN -180 AND 180),
  also            text[] NOT NULL DEFAULT '{}',     -- other countries the basin extends into
  est             text NOT NULL DEFAULT 'screening' CHECK (est IN ('undiscovered', 'in_place', 'contingent', 'screening', 'none')),
  prov            integer,                          -- USGS geologic province code
  source          text,
  source_url      text,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT basins_depth_order CHECK (depth_min_m IS NULL OR depth_max_m IS NULL OR depth_min_m <= depth_max_m),
  CONSTRAINT basins_oil_order CHECK (oil_mmbo_p90 IS NULL OR (oil_mmbo_p90 <= oil_mmbo_p50 AND oil_mmbo_p50 <= oil_mmbo_p10)),
  CONSTRAINT basins_gas_order CHECK (gas_tcf_p90 IS NULL OR (gas_tcf_p90 <= gas_tcf_p50 AND gas_tcf_p50 <= gas_tcf_p10))
);
-- Databases created before 'contingent' or 'Production' existed still have shorter lists, so refresh both rules every time.
ALTER TABLE basins DROP CONSTRAINT IF EXISTS basins_status_check;
ALTER TABLE basins ADD CONSTRAINT basins_status_check CHECK (status IN ('Frontier', 'Exploration', 'Appraisal', 'Development', 'Production'));
ALTER TABLE basins DROP CONSTRAINT IF EXISTS basins_est_check;
ALTER TABLE basins ADD CONSTRAINT basins_est_check CHECK (est IN ('undiscovered', 'in_place', 'contingent', 'screening', 'none'));
CREATE INDEX IF NOT EXISTS basins_country_idx ON basins (country);
CREATE INDEX IF NOT EXISTS basins_status_idx ON basins (status);

-- Field Notes: live RSS items and curated reference entries.
CREATE TABLE IF NOT EXISTS field_notes (
  id          text PRIMARY KEY,                     -- app id, e.g. 'live-1x2y3z' or 'fn-eacop-fid'
  note_date   date NOT NULL,
  date_label  text NOT NULL,                        -- as published: '2018', '2024-03' or '2024-03-07'
  category    text NOT NULL CHECK (category IN ('Discovery', 'Development', 'Corporate', 'Infrastructure', 'Policy')),
  country     text NOT NULL,
  basin_id    text REFERENCES basins (id) ON DELETE SET NULL,
  basin_label text,                                 -- free text when no matching basin row
  title       text NOT NULL,
  summary     text,
  detail      text,
  source      text,
  url         text UNIQUE,                          -- upsert key for live items; NULL for curated entries
  is_live     boolean NOT NULL DEFAULT false,
  others      jsonb NOT NULL DEFAULT '[]'::jsonb,   -- other outlets with the same story
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS field_notes_date_idx ON field_notes (note_date DESC);
CREATE INDEX IF NOT EXISTS field_notes_category_idx ON field_notes (category);
CREATE INDEX IF NOT EXISTS field_notes_country_idx ON field_notes (country);

-- One row per feed refresh. Same idea as a freshness stamp: /api/health reads the newest successful row.
CREATE TABLE IF NOT EXISTS feed_runs (
  id            bigserial PRIMARY KEY,
  fetched_at    timestamptz NOT NULL DEFAULT now(),
  ok            boolean NOT NULL,
  record_count  integer NOT NULL DEFAULT 0,
  error         text,
  feeds         jsonb NOT NULL DEFAULT '[]'::jsonb  -- per-feed {name, ok, count, error}
);
CREATE INDEX IF NOT EXISTS feed_runs_fetched_idx ON feed_runs (fetched_at DESC);

-- OFS Metrics
CREATE TABLE IF NOT EXISTS ofs_wells (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  country     text NOT NULL,
  basin_id    text REFERENCES basins (id) ON DELETE SET NULL,
  basin_label text,
  operator    text,
  year        integer CHECK (year BETWEEN 1900 AND 2100),
  well_type   text CHECK (well_type IN ('Exploration', 'Appraisal', 'Development')),
  result      text,                                 -- e.g. 'Gas discovery', 'Oil discovery', 'Dry'
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ofs_wells_country_year_idx ON ofs_wells (country, year);

CREATE TABLE IF NOT EXISTS ofs_spending (
  id              text PRIMARY KEY,
  country         text NOT NULL,
  year            integer NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  category        text NOT NULL CHECK (category IN ('Drilling', 'Seismic', 'Development', 'Facilities')),
  parent_company  text NOT NULL,
  usd_m           numeric NOT NULL CHECK (usd_m >= 0),
  is_placeholder  boolean NOT NULL DEFAULT true,    -- flip to false only for sourced figures
  source          text,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ofs_spending_country_year_idx ON ofs_spending (country, year);
CREATE INDEX IF NOT EXISTS ofs_spending_parent_idx ON ofs_spending (parent_company);

-- Transcribed well tables (Kenya, Tanzania Block 2, Rovuma). Their columns differ, so the full row is kept in data.
CREATE TABLE IF NOT EXISTS well_records (
  dataset  text NOT NULL,
  name     text NOT NULL,
  country  text,
  data     jsonb NOT NULL,
  PRIMARY KEY (dataset, name)
);

-- Email alerts. A row exists only once the owner of the address has confirmed it, and is deleted when they stop.
CREATE TABLE IF NOT EXISTS alert_subs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text NOT NULL UNIQUE,
  basins      text[] NOT NULL DEFAULT '{}',
  countries   text[] NOT NULL DEFAULT '{}',
  last_sent   date,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE alert_subs ADD COLUMN IF NOT EXISTS companies text[] NOT NULL DEFAULT '{}';
CREATE TABLE IF NOT EXISTS alert_sent (
  sub_id   uuid NOT NULL REFERENCES alert_subs (id) ON DELETE CASCADE,
  key      text NOT NULL,
  sent_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sub_id, key)
);

-- Private data rooms (server/rooms.js). Unused unless ROOMS_ENABLED=1. File contents are encrypted before they get here.
CREATE TABLE IF NOT EXISTS room_users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS room_sessions (id text PRIMARY KEY, user_id uuid NOT NULL REFERENCES room_users (id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS room_used (nonce text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS rooms (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, basin text, owner_id uuid NOT NULL REFERENCES room_users (id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS room_members (room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE, email text NOT NULL, role text NOT NULL CHECK (role IN ('owner', 'member')), PRIMARY KEY (room_id, email));
CREATE INDEX IF NOT EXISTS room_members_email_idx ON room_members (email);
CREATE TABLE IF NOT EXISTS room_files (id uuid PRIMARY KEY, room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE, name text NOT NULL, size integer NOT NULL, data bytea NOT NULL, added_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS room_files_room_idx ON room_files (room_id);
CREATE TABLE IF NOT EXISTS room_log (id bigserial PRIMARY KEY, room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE, email text NOT NULL, what text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS room_log_room_idx ON room_log (room_id, at DESC);

COMMIT;
