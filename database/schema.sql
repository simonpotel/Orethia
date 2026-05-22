CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id                     SERIAL PRIMARY KEY,
    email                  VARCHAR(255) NOT NULL UNIQUE,
    pseudo                 VARCHAR(100) NOT NULL,
    password               VARCHAR(512) NOT NULL,
    salt                   VARCHAR(64)  NOT NULL,
    avatar                 VARCHAR(255) DEFAULT '/avatars/Viking-blue.webp',
    coins                  INTEGER      NOT NULL DEFAULT 0,
    elo                    INTEGER      NOT NULL DEFAULT 0,
    unranked_wins          INTEGER      NOT NULL DEFAULT 0,
    unranked_losses        INTEGER      NOT NULL DEFAULT 0,
    unranked_playtime      INTEGER      NOT NULL DEFAULT 0,
    ranked_wins            INTEGER      NOT NULL DEFAULT 0,
    ranked_losses          INTEGER      NOT NULL DEFAULT 0,
    ranked_playtime        INTEGER      NOT NULL DEFAULT 0,
    failed_login_attempts  INTEGER      NOT NULL DEFAULT 0,
    locked_until           TIMESTAMPTZ,
    last_ranked_match_at   TIMESTAMPTZ,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email    ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_pseudo   ON users (pseudo);
CREATE INDEX IF NOT EXISTS idx_users_ranked   ON users (elo DESC, ranked_wins DESC);
CREATE INDEX IF NOT EXISTS idx_users_unranked ON users (unranked_wins DESC, elo DESC);

-- Idempotent migration for databases created before the shop existed.
ALTER TABLE users ADD COLUMN IF NOT EXISTS coins INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS user_avatar_unlocks (
    user_id     INTEGER      NOT NULL,
    avatar      VARCHAR(255) NOT NULL,
    unlocked_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, avatar),
    CONSTRAINT fk_user_avatar_unlocks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_avatar_unlocks_user ON user_avatar_unlocks (user_id);

-- Backfill avatar ownership for existing accounts.
-- Each user must own the avatar currently saved on users.avatar and the default avatar.
-- New accounts are handled in application code when the user is created.
INSERT INTO user_avatar_unlocks (user_id, avatar)
SELECT user_id, avatar
FROM (
    SELECT id AS user_id, COALESCE(avatar, '/avatars/Viking-blue.webp') AS avatar
    FROM users
    UNION
    SELECT id AS user_id, '/avatars/Viking-blue.webp' AS avatar
    FROM users
) AS existing_user_avatars
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TABLE IF NOT EXISTS friendships (
    id           BIGSERIAL PRIMARY KEY,
    user_a_id    INTEGER NOT NULL,
    user_b_id    INTEGER NOT NULL,
    status       VARCHAR(10) NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'accepted', 'blocked')),
    requested_by INTEGER NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_friend_order  CHECK (user_a_id < user_b_id),
    CONSTRAINT uniq_friend_pair  UNIQUE (user_a_id, user_b_id),
    CONSTRAINT fk_friend_a       FOREIGN KEY (user_a_id)    REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_friend_b       FOREIGN KEY (user_b_id)    REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_friend_req_by  FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_friendships_a      ON friendships (user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_b      ON friendships (user_b_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON friendships (status);

CREATE OR REPLACE TRIGGER trg_friendships_updated_at
    BEFORE UPDATE ON friendships
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TABLE IF NOT EXISTS friendship_messages (
    id             BIGSERIAL PRIMARY KEY,
    friendship_id  BIGINT  NOT NULL,
    sender_id      INTEGER NOT NULL,
    body           TEXT    NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_fm_friendship FOREIGN KEY (friendship_id) REFERENCES friendships(id) ON DELETE CASCADE,
    CONSTRAINT fk_fm_sender     FOREIGN KEY (sender_id)     REFERENCES users(id)       ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fm_friendship_id ON friendship_messages (friendship_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_fm_sender        ON friendship_messages (sender_id);

CREATE TABLE IF NOT EXISTS friendship_read_markers (
    friendship_id        BIGINT  NOT NULL,
    user_id              INTEGER NOT NULL,
    last_read_message_id BIGINT  NOT NULL DEFAULT 0,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (friendship_id, user_id),
    CONSTRAINT fk_rm_friendship FOREIGN KEY (friendship_id) REFERENCES friendships(id) ON DELETE CASCADE,
    CONSTRAINT fk_rm_user       FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE CASCADE
);

CREATE OR REPLACE TRIGGER trg_read_markers_updated_at
    BEFORE UPDATE ON friendship_read_markers
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TABLE IF NOT EXISTS matches (
    id               BIGSERIAL PRIMARY KEY,
    type             VARCHAR(10) NOT NULL CHECK (type IN ('ranked', 'unranked')),
    duration_seconds INTEGER     NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matches_type_created ON matches (type, created_at DESC);

CREATE TABLE IF NOT EXISTS match_players (
    match_id   BIGINT  NOT NULL,
    user_id    INTEGER NOT NULL,
    result     VARCHAR(4) NOT NULL CHECK (result IN ('win', 'loss')),
    elo_before INTEGER,
    elo_after  INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (match_id, user_id),
    CONSTRAINT fk_mp_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
    CONSTRAINT fk_mp_user  FOREIGN KEY (user_id)  REFERENCES users(id)   ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mp_user_created ON match_players (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mp_match_result ON match_players (match_id, result);

CREATE TABLE IF NOT EXISTS sessions (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL,
    label        VARCHAR(200),
    user_agent   VARCHAR(512),
    ip_hash      VARCHAR(64),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS tokens (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER      NOT NULL,
    session_id INTEGER      NOT NULL,
    token      VARCHAR(255) NOT NULL UNIQUE,
    type       VARCHAR(10)  NOT NULL CHECK (type IN ('access', 'refresh')),
    expires_at TIMESTAMPTZ  NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_token_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_token_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_token      ON tokens (token);
CREATE INDEX IF NOT EXISTS idx_token_user ON tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_token_sess ON tokens (session_id);
CREATE INDEX IF NOT EXISTS idx_token_exp  ON tokens (expires_at);

CREATE MATERIALIZED VIEW IF NOT EXISTS leaderboard_ranked AS
    SELECT
        ROW_NUMBER() OVER (ORDER BY elo DESC, ranked_wins DESC) AS rank,
        id          AS user_id,
        pseudo,
        avatar,
        elo,
        ranked_wins     AS wins,
        ranked_losses   AS losses,
        ranked_playtime AS playtime
    FROM users
    ORDER BY rank
WITH NO DATA;

CREATE MATERIALIZED VIEW IF NOT EXISTS leaderboard_unranked AS
    SELECT
        ROW_NUMBER() OVER (ORDER BY unranked_wins DESC, elo DESC) AS rank,
        id            AS user_id,
        pseudo,
        avatar,
        elo,
        unranked_wins     AS wins,
        unranked_losses   AS losses,
        unranked_playtime AS playtime
    FROM users
    ORDER BY rank
WITH NO DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_lb_ranked_rank   ON leaderboard_ranked   (rank);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lb_unranked_rank ON leaderboard_unranked (rank);

REFRESH MATERIALIZED VIEW leaderboard_ranked;
REFRESH MATERIALIZED VIEW leaderboard_unranked;

CREATE OR REPLACE FUNCTION fn_refresh_leaderboard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_ranked;
    REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_unranked;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_refresh_leaderboard_on_stats ON users;

CREATE OR REPLACE TRIGGER trg_refresh_leaderboard_on_users_change
    AFTER INSERT OR UPDATE OF elo, ranked_wins, ranked_losses, ranked_playtime,
                    unranked_wins, unranked_losses, unranked_playtime, avatar
    ON users
    FOR EACH STATEMENT
    EXECUTE FUNCTION fn_refresh_leaderboard();
