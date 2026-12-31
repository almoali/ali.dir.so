-- The free trial. One per account, and one per address even if the account is deleted and opened again.
CREATE TABLE trials (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan text NOT NULL, started_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, ended_at timestamptz, remind boolean NOT NULL DEFAULT false, told int[] NOT NULL DEFAULT '{}');
CREATE INDEX trials_end ON trials (ends_at);
-- A scrambled form of the address, which cannot be turned back into it. Deleted after two years.
CREATE TABLE trial_marks (mark text PRIMARY KEY, used_on date NOT NULL);

-- Content written on the administration page. "live" is what everyone sees, "body" is what is being worked on,
-- and "next" waits for its time.
CREATE TABLE content (id uuid PRIMARY KEY, kind text NOT NULL, slug text NOT NULL, position int NOT NULL DEFAULT 0, body jsonb NOT NULL, version int NOT NULL DEFAULT 1, live jsonb, live_version int, published_at timestamptz, next jsonb, next_version int, next_at timestamptz, until timestamptz, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL, UNIQUE (kind, slug));
CREATE TABLE content_versions (content_id uuid NOT NULL REFERENCES content(id) ON DELETE CASCADE, version int NOT NULL, body jsonb NOT NULL, saved_at timestamptz NOT NULL, saved_by text NOT NULL, PRIMARY KEY (content_id, version));
