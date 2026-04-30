import * as fs from 'fs';
import * as path from 'path';
import { Client } from 'pg';

const schemaSqlPath = path.resolve(__dirname, '../../../../database/schema.sql');

function env(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`missing env ${name}`);
    return value;
}

export async function connectDb(): Promise<Client> {
    const host     = env('DB_HOST');
    const port     = parseInt(env('DB_PORT') || '5432', 10);
    const user     = env('DB_USER');
    const password = env('DB_PASSWORD');
    const database = env('DB_NAME');

    // retry : au démarrage du conteneur postgres peut accepter la connexion tcp
    // sans être encore prêt à répondre aux requêtes
    const maxAttempts = 15;
    const delayMs     = 1000;

    let lastErr: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const client = new Client({ host, port, user, password, database });
        try {
            await client.connect();
            await client.query('SELECT 1');
            return client;
        } catch (err) {
            lastErr = err;
            await client.end().catch(() => {});
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }

    throw lastErr;
}

export async function ensureSchema(conn: Client): Promise<void> {
    const sql = fs.readFileSync(schemaSqlPath, 'utf8');

    // postgresql supporte l'exécution de plusieurs statements en une seule query
    await conn.query(sql);
}

export async function resetAuthTables(conn: Client): Promise<void> {
    // truncate en cascade gère les dépendances FK sans désactiver les contraintes
    await conn.query(`
        TRUNCATE TABLE
            friendship_read_markers,
            friendship_messages,
            friendships,
            match_players,
            matches,
            tokens,
            sessions,
            users
        RESTART IDENTITY CASCADE
    `);
}
