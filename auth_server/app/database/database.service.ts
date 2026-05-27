import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

// variables d'environnement requises au démarrage
const required_env = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const key of required_env) {
    if (!process.env[key]) {
        throw new Error(`${key} environment variable is required`);
    }
}

// gestion du pool pg + helpers d'exécution (aucune query métier ici)
@Injectable()
export class DatabaseService implements OnModuleDestroy, OnModuleInit {
    private pool: Pool;

    constructor() {
        this.pool = new Pool({
            host:     process.env.DB_HOST!,
            port:     parseInt(process.env.DB_PORT!, 10),
            user:     process.env.DB_USER!,
            password: process.env.DB_PASSWORD!,
            database: process.env.DB_NAME!,
            max:      10,
        });
    }

    async onModuleInit() {
        await this.runBootstrapMigrations();
    }

    async onModuleDestroy() {
        // ferme proprement le pool pour éviter les open handles jest
        if (this.pool) {
            await this.pool.end();
        }
    }

    // exécute une requête sur le pool
    async query<T extends QueryResultRow = any>(sql: string, params?: any[]): Promise<QueryResult<T>> {
        return this.pool.query<T>(sql, params);
    }

    // emprunte un client du pool (transactions multi-statements)
    async getClient(): Promise<PoolClient> {
        return this.pool.connect();
    }

    private async runBootstrapMigrations(): Promise<void> {
        const migrations = [
            'CREATE EXTENSION IF NOT EXISTS "pgcrypto"',
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar VARCHAR(255) DEFAULT '/avatars/Viking-blue.webp'`,
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS coins INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS elo INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS unranked_wins INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS unranked_losses INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS unranked_playtime INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS ranked_wins INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS ranked_losses INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS ranked_playtime INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS last_ranked_match_at TIMESTAMPTZ',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
            'CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)',
            'CREATE INDEX IF NOT EXISTS idx_users_pseudo ON users (pseudo)',
            'CREATE INDEX IF NOT EXISTS idx_users_ranked ON users (elo DESC, ranked_wins DESC)',
            'CREATE INDEX IF NOT EXISTS idx_users_unranked ON users (unranked_wins DESC, elo DESC)',
            `CREATE TABLE IF NOT EXISTS user_avatar_unlocks (
                user_id     INTEGER      NOT NULL,
                avatar      VARCHAR(255) NOT NULL,
                unlocked_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
                PRIMARY KEY (user_id, avatar),
                CONSTRAINT fk_user_avatar_unlocks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )`,
            'CREATE INDEX IF NOT EXISTS idx_user_avatar_unlocks_user ON user_avatar_unlocks (user_id)',
            `INSERT INTO user_avatar_unlocks (user_id, avatar)
             SELECT user_id, avatar
             FROM (
                 SELECT id AS user_id, COALESCE(avatar, '/avatars/Viking-blue.webp') AS avatar FROM users
                 UNION
                 SELECT id AS user_id, '/avatars/Viking-blue.webp' AS avatar FROM users
             ) AS existing_user_avatars
             ON CONFLICT DO NOTHING`,
        ];

        for (const sql of migrations) {
            await this.pool.query(sql);
        }
    }
}
