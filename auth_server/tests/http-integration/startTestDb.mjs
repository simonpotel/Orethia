import { createConnection } from 'mysql2/promise';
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

// on évite d'utiliser des valeurs “réelles” d'un .env local: defaults aléatoires
// et on les fixe dans l'env pour que Docker et Jest partagent exactement les mêmes valeurs
setIfMissing('DB_HOST', '127.0.0.1');
setIfMissing('DB_PORT', String(20_000 + Math.floor(Math.random() * 10_000)));
setIfMissing('DB_USER', 'root');
setIfMissing('DB_PASSWORD', `test_db_pwd_${randHex(12)}`);
setIfMissing('DB_NAME', `test_auth_${randHex(6)}`);

const DB_HOST = process.env.DB_HOST;
const DB_PORT = parseInt(process.env.DB_PORT, 10);
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_NAME = process.env.DB_NAME;

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

async function waitForMysqlReady(maxAttempts = 30, delayMs = 1000) {
    for (let i = 1; i <= maxAttempts; i++) {
        try {
            const conn = await createConnection({
                host: DB_HOST,
                port: DB_PORT,
                user: DB_USER,
                password: DB_PASSWORD,
                database: DB_NAME,
            });
            await conn.query('SELECT 1');
            await conn.end();
            return;
        } catch {
            await sleep(delayMs);
        }
    }
    throw new Error('Temp MySQL is not ready for tests');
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
        // on veut une DB temp “propre” pour la suite intégration
        dockerRmForce(containerName);

        // pas de volume: tmpfs uniquement, puis suppression du conteneur en fin de test
        execSync(
            [
                'docker',
                'run',
                '-d',
                '--name',
                containerName,
                '--rm',
                '--tmpfs',
                '/var/lib/mysql:rw,nosuid,noexec,size=1g',
                '-e',
                `MYSQL_ROOT_PASSWORD=${DB_PASSWORD}`,
                '-e',
                `MYSQL_DATABASE=${DB_NAME}`,
                '-p',
                `${DB_PORT}:3306`,
                'mysql:8.0',
            ].join(' '),
            { cwd: AUTH_SERVER_DIR, stdio: 'inherit' },
        );

        started = true;
        await waitForMysqlReady();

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

