/// <reference types="node" />

import { randomBytes } from 'crypto';

// configuration globale Jest pour éviter que les imports attendent des variables d'env

function randHex(bytes: number): string {
    return randomBytes(bytes).toString('hex');
}

function setIfMissing(key: string, value: string): void {
    if (!process.env[key]) process.env[key] = value;
}

setIfMissing('AUTH_SERVER_PEPPER', `test_pepper_${randHex(8)}`);

// requis au chargement du module AuthService (vérification module-level)
setIfMissing('GAME_SERVER_HOST', '127.0.0.1');
setIfMissing('GAME_SERVER_PORT', '3001');
setIfMissing('GAME_SERVER_SECURE', 'false');

// requis au chargement du module DatabaseService (même si on mock la DB dans certains tests)
// on évite d'utiliser des valeurs “réelles” d'un .env local: on génère des defaults aléatoires
// IMPORTANT: on n'écrase pas les valeurs déjà définies (ex: runner d'intégration qui démarre Docker)
setIfMissing('DB_HOST', '127.0.0.1');
setIfMissing('DB_PORT', String(20_000 + Math.floor(Math.random() * 10_000)));
setIfMissing('DB_USER', 'root');
setIfMissing('DB_PASSWORD', `test_db_pwd_${randHex(12)}`);
setIfMissing('DB_NAME', `test_auth_${randHex(6)}`);

// réduire les délais lockout pour rendre les tests rapides
setIfMissing('AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS', '2');
setIfMissing('AUTH_SERVER_LOCKOUT_MS', '2000');

setIfMissing('NODE_ENV', 'test');

