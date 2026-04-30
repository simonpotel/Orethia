import { Client } from 'pg';
import * as path from 'path';
import { execSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { randomBytes } from 'crypto';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const AUTH_SERVER_DIR = path.resolve(currentDir, '../..'); // auth_server/
const containerName = 'database_test';

function randHex(bytes) {
    return randomBytes(bytes).toString('hex');
}

function setIfMissing(key, value) {
    if (!process.env[key]) process.env[key] = value;
}

// valeurs isolées pour la db de test – port aléatoire pour éviter les conflits
setIfMissing('DB_HOST', '127.0.0.1');
setIfMissing('DB_PORT', String(20_000 + Math.floor(Math.random() * 10_000)));
setIfMissing('DB_USER', 'test_user');
setIfMissing('DB_PASSWORD', `test_db_pwd_${randHex(12)}`);
setIfMissing('DB_NAME', `test_auth_${randHex(6)}`);

const DB_HOST     = process.env.DB_HOST;
const DB_PORT     = parseInt(process.env.DB_PORT, 10);
const DB_USER     = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_NAME     = process.env.DB_NAME;

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

async function waitForPostgresReady(maxAttempts = 90, delayMs = 1000) {
    for (let i = 1; i <= maxAttempts; i++) {
        const client = new Client({
            host:     DB_HOST,
            port:     DB_PORT,
            user:     DB_USER,
            password: DB_PASSWORD,
            database: DB_NAME,
        });
        try {
            await client.connect();
            await client.query('SELECT 1');
            await client.end();
            return;
        } catch {
            await client.end().catch(() => {});
            await sleep(delayMs);
        }
    }
    throw new Error('postgresql de test non disponible après le délai maximum');
}

function dockerRmForce(name) {
    try {
        execSync(['docker', 'rm', '-f', name].join(' '), { stdio: 'ignore' });
    } catch {
        // ok
    }
}

async function main() {
    let started = false;
    let exitCode = 1;
    try {
        // db temp isolée, sans volume persistant
        dockerRmForce(containerName);

        execSync(
            [
                'docker', 'run', '-d',
                '--name', containerName,
                '--rm',
                '--tmpfs', '/var/lib/postgresql/data:rw,nosuid,noexec,size=1g',
                '-e', `POSTGRES_USER=${DB_USER}`,
                '-e', `POSTGRES_PASSWORD=${DB_PASSWORD}`,
                '-e', `POSTGRES_DB=${DB_NAME}`,
                '-p', `${DB_PORT}:5432`,
                'postgres:16-alpine',
            ].join(' '),
            { cwd: AUTH_SERVER_DIR, stdio: 'inherit' },
        );

        started = true;
        await waitForPostgresReady();

        const jestBin = path.resolve(AUTH_SERVER_DIR, 'node_modules/jest/bin/jest.js');
        const res = spawnSync(
            process.execPath,
            [jestBin, 'tests/http-integration', '--runInBand'],
            { cwd: AUTH_SERVER_DIR, stdio: 'inherit' },
        );

        exitCode = res.status ?? 1;
    } finally {
        if (started) {
            dockerRmForce(containerName);
        }
    }

    process.exitCode = exitCode;
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
