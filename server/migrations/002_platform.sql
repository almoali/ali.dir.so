-- Names, languages and devices
ALTER TABLE users ADD COLUMN name text NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN lang text NOT NULL DEFAULT 'en';
ALTER TABLE users ADD COLUMN terms_at timestamptz;
ALTER TABLE sessions ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE sessions ADD COLUMN label text NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN seen_on date;
CREATE INDEX sessions_user ON sessions (user_id);

-- Links in emails, moving to another address, and a limit on how many emails one address can be sent
CREATE TABLE email_links (token_hash text PRIMARY KEY, email text NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE email_changes (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, email text NOT NULL, code_hash text NOT NULL, link_hash text NOT NULL, attempts int NOT NULL DEFAULT 0, sent_at timestamptz NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE mail_counts (day date NOT NULL, address text NOT NULL, n int NOT NULL, PRIMARY KEY (day, address));

-- Google and Apple
CREATE TABLE identities (provider text NOT NULL, subject text NOT NULL, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, email text NOT NULL, linked_at timestamptz NOT NULL, PRIMARY KEY (provider, subject), UNIQUE (user_id, provider));
CREATE TABLE oauth_flows (state_hash text PRIMARY KEY, provider text NOT NULL, nonce text NOT NULL, verifier text NOT NULL, challenge text NOT NULL, site text NOT NULL, lang text NOT NULL, user_id uuid REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE handoffs (code_hash text PRIMARY KEY, challenge text NOT NULL, kind text NOT NULL, user_id uuid REFERENCES users(id) ON DELETE CASCADE, profile jsonb, expires_at timestamptz NOT NULL);

-- Guide conversations. Titles and messages are encrypted before they reach the database.
CREATE TABLE conversations (id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, title text NOT NULL, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL, archived boolean NOT NULL DEFAULT false, questions int NOT NULL DEFAULT 0);
CREATE INDEX conversations_user ON conversations (user_id, updated_at DESC);
CREATE TABLE messages (conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, seq int NOT NULL, body text NOT NULL, PRIMARY KEY (conversation_id, seq));

-- Membership. Payment records stay after an account is deleted, without the person.
CREATE TABLE prices (plan text NOT NULL, period text NOT NULL, amount int NOT NULL, currency text NOT NULL DEFAULT 'gbp', product text, active boolean NOT NULL DEFAULT true, PRIMARY KEY (plan, period));
-- Every product that was ever sold, so that a changed price does not lose the people on the old one
CREATE TABLE products (id text PRIMARY KEY, plan text NOT NULL, period text NOT NULL);
INSERT INTO prices (plan, period, amount) VALUES ('plus', 'month', 499), ('family', 'month', 999);
CREATE TABLE subscriptions (id text PRIMARY KEY, provider text NOT NULL, user_id uuid REFERENCES users(id) ON DELETE SET NULL, plan text NOT NULL, period text NOT NULL, status text NOT NULL, period_end timestamptz, cancel_at_end boolean NOT NULL DEFAULT false, past_due_at timestamptz, next_plan text, changed_at timestamptz NOT NULL);
CREATE INDEX subscriptions_user ON subscriptions (user_id);
CREATE TABLE payments (id text PRIMARY KEY, provider text NOT NULL, user_id uuid REFERENCES users(id) ON DELETE SET NULL, subscription_id text, status text NOT NULL, amount int NOT NULL, tax int NOT NULL DEFAULT 0, refunded int NOT NULL DEFAULT 0, currency text NOT NULL, reason text NOT NULL DEFAULT '', paid_at timestamptz NOT NULL, changed_at timestamptz NOT NULL);
CREATE INDEX payments_user ON payments (user_id, paid_at DESC);
CREATE TABLE webhook_events (id text PRIMARY KEY, provider text NOT NULL, type text NOT NULL, received_at timestamptz NOT NULL, result text NOT NULL);
CREATE TABLE family_seats (id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, email text NOT NULL, member_id uuid UNIQUE REFERENCES users(id) ON DELETE CASCADE, token_hash text, invited_at timestamptz NOT NULL, joined_at timestamptz, UNIQUE (owner_id, email));

-- Help requests, and what went wrong
CREATE TABLE support (id uuid PRIMARY KEY, user_id uuid REFERENCES users(id) ON DELETE CASCADE, topic text NOT NULL, body text NOT NULL, status text NOT NULL DEFAULT 'open', created_at timestamptz NOT NULL, closed_at timestamptz);
CREATE TABLE events (id bigserial PRIMARY KEY, at timestamptz NOT NULL, kind text NOT NULL, detail text NOT NULL DEFAULT '');
CREATE INDEX events_at ON events (at DESC);
