import { Injectable, OnModuleDestroy } from '@nestjs/common';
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
export class DatabaseService implements OnModuleDestroy {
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
}
