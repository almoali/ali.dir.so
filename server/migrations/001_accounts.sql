-- What the first version of the accounts created. Written so that it changes nothing where it already exists.
CREATE TABLE IF NOT EXISTS users (id uuid PRIMARY KEY, email text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS login_codes (email text PRIMARY KEY, code_hash text NOT NULL, attempts int NOT NULL DEFAULT 0, sent_at timestamptz NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS progress (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member';
ALTER TABLE users ADD COLUMN IF NOT EXISTS seen_on date;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT 'old';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS started_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE progress ADD COLUMN IF NOT EXISTS rev text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS password_tries (email text PRIMARY KEY, fails int NOT NULL, until timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS entitlements (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan text NOT NULL, source text NOT NULL, expires_at timestamptz);
CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id uuid PRIMARY KEY, at timestamptz NOT NULL, actor text NOT NULL, action text NOT NULL, detail text NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS usage_days (day date NOT NULL, kind text NOT NULL, n bigint NOT NULL DEFAULT 0, PRIMARY KEY (day, kind));
