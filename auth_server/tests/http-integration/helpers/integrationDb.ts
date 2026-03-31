import * as fs from 'fs';
import * as path from 'path';
import { createConnection, Connection } from 'mysql2/promise';

const schemaSqlPath = path.resolve(__dirname, '../../../../database/schema.sql');

function env(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`missing env ${name}`);
    return value;
}

export async function connectDb(): Promise<Connection> {
    const host = env('DB_HOST');
    const port = parseInt(env('DB_PORT') || '3306', 10);
    const user = env('DB_USER');
    const password = env('DB_PASSWORD');
    const database = env('DB_NAME');

    // retry: au démarrage de docker, MySQL peut accepter la connexion TCP
    // mais pas encore être prêt à répondre aux requêtes
    const maxAttempts = 15;
    const delayMs = 1000;

    let lastErr: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const conn = await createConnection({ host, port, user, password, database });
            // ping explicite pour être sûr que le serveur répond
            await conn.query('SELECT 1');
            return conn;
        } catch (err) {
            lastErr = err;
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }

    throw lastErr;
}

export async function ensureSchema(conn: Connection): Promise<void> {
    const sql = fs.readFileSync(schemaSqlPath, 'utf8');
    const statements = sql
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);

    // exécuté à chaque fois car CREATE TABLE IF NOT EXISTS est utilisé
    for (const statement of statements) {
        await conn.query(statement);
    }
}

export async function resetAuthTables(conn: Connection): Promise<void> {
    // ordre important à cause des FK (tokens -> sessions -> users)
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DELETE FROM tokens');
    await conn.query('DELETE FROM sessions');
    await conn.query('DELETE FROM users');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
}

