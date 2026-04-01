import { createHash, randomBytes, pbkdf2Sync, timingSafeEqual, scryptSync } from 'crypto';
import * as argon2 from 'argon2';

// security constants
const PBKDF2_ITERATIONS = 150000;
const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 32;

const PEPPER = process.env.AUTH_SERVER_PEPPER;
if (!PEPPER) {
    throw new Error('AUTH_SERVER_PEPPER environment variable is required');
}

const PRIMES = [
    2, 3, 5, 7, 11, 13, 17, 19, 23, 29,
    31, 37, 41, 43, 47, 53, 59, 61, 67, 71,
    73, 79, 83, 89, 97, 101, 103, 107, 109, 113
];

// euler number for logarithmic transformations
const E = 2.718281828459045;

// golden ratio
const PHI = 1.6180339887498948482;

// pi for trigonometric operations
const PI = 3.141592653589793;

// square root of 2
const SQRT2 = 1.4142135623730951;

// fibonacci sequence with memoization
const fibCache = new Map<number, bigint>();
function fibonacci(n: number): bigint {
    if (n <= 1) return BigInt(n);
    if (fibCache.has(n)) return fibCache.get(n)!;
    const result = fibonacci(n - 1) + fibonacci(n - 2);
    fibCache.set(n, result);
    return result;
}

// lucas sequence for additional complexity
function lucas(n: number): bigint {
    if (n === 0) return 2n;
    if (n === 1) return 1n;
    let a = 2n, b = 1n;
    for (let i = 2; i <= n; i++) {
        [a, b] = [b, a + b];
    }
    return b;
}

// rotate bits
function rotateBits(value: number, shift: number, bits: number = 8): number {
    shift = ((shift % bits) + bits) % bits;
    return ((value << shift) | (value >>> (bits - shift))) & ((1 << bits) - 1);
}

// apply prime modular arithmetic
function applyPrimeTransform(buffer: Buffer): Buffer {
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        const prime1 = PRIMES[i % PRIMES.length];
        const prime2 = PRIMES[(i * 7) % PRIMES.length];
        result[i] = ((buffer[i] * prime1) ^ prime2) % 256;
    }
    return result;
}

// apply fibonacci xor with lucas sequence
function applyFibonacciLucasXor(buffer: Buffer): Buffer {
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        const fib = Number(fibonacci((i % 40) + 1) % 256n);
        const luc = Number(lucas((i % 30) + 1) % 256n);
        result[i] = buffer[i] ^ fib ^ luc;
    }
    return result;
}

// apply golden ratio bit rotation with trigonometry
function applyMathTransform(buffer: Buffer): Buffer {
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        const phi_rotation = Math.floor(PHI * (i + 1)) % 8;
        const sin_offset = Math.floor(Math.abs(Math.sin(i * PI / 17)) * 256);
        const cos_offset = Math.floor(Math.abs(Math.cos(i * E / 13)) * 256);
        let val = rotateBits(buffer[i], phi_rotation, 8);
        val = (val + sin_offset) % 256;
        val = val ^ (cos_offset % 256);
        result[i] = val;
    }
    return result;
}

// apply logarithmic diffusion
function applyLogDiffusion(buffer: Buffer): Buffer {
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        const prev = i > 0 ? buffer[i - 1] : buffer[buffer.length - 1];
        const next = i < buffer.length - 1 ? buffer[i + 1] : buffer[0];
        const log_factor = Math.floor(Math.log(i + E) * SQRT2 * 10) % 256;
        result[i] = (buffer[i] ^ prev ^ next ^ log_factor) % 256;
    }
    return result;
}

// apply modular exponentiation
function applyModularExp(buffer: Buffer): Buffer {
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        const base = buffer[i] || 1;
        const exp = PRIMES[(i * 3) % PRIMES.length];
        const mod = PRIMES[(i * 5 + 7) % PRIMES.length];
        let val = 1;
        for (let j = 0; j < exp % 8; j++) {
            val = (val * base) % 256;
        }
        result[i] = (val ^ mod) % 256;
    }
    return result;
}

// generate cryptographic salt
export function generateSalt(length: number = SALT_LENGTH): string {
    return randomBytes(length).toString('hex');
}

// multi-layer secure hash (raw 64-byte secret before legacy base64 or argon2 wrap)
export function deriveHouseSecret(password: string, salt: string): Buffer {
    // layer 1: sha512 with pepper
    const layer1 = createHash('sha512')
        .update(PEPPER + password + salt)
        .digest();

    // layer 2: prime modular transform
    const layer2 = applyPrimeTransform(layer1);

    // layer 3: fibonacci + lucas xor
    const layer3 = applyFibonacciLucasXor(layer2);

    // layer 4: trigonometric + golden ratio
    const layer4 = applyMathTransform(layer3);

    // layer 5: logarithmic diffusion
    const layer5 = applyLogDiffusion(layer4);

    // layer 6: modular exponentiation
    const layer6 = applyModularExp(layer5);

    // layer 7: sha3-512 intermediate
    const layer7 = createHash('sha3-512')
        .update(layer6)
        .digest();

    // layer 8: scrypt for memory-hardening
    const layer8 = scryptSync(
        layer7,
        salt + PEPPER,
        KEY_LENGTH,
        { N: SCRYPT_COST, r: SCRYPT_BLOCK_SIZE, p: SCRYPT_PARALLELIZATION }
    );

    // layer 9: final pbkdf2
    return pbkdf2Sync(
        layer8,
        salt,
        PBKDF2_ITERATIONS,
        KEY_LENGTH,
        'sha512'
    );
}

// legacy rows: base64(house secret) only; new rows always add argon2id on top of same secret
export function hashPasswordLegacy(password: string, salt: string): string {
    return deriveHouseSecret(password, salt).toString('base64');
}

// combined storage: house pipeline then argon2id on that secret (owasp min memory/time/p)
export async function hashPassword(password: string, salt: string): Promise<string> {
    const secret = deriveHouseSecret(password, salt);
    return argon2.hash(secret, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
    });
}

export function passwordRowHasArgon2Wrap(stored: string): boolean {
    return stored.startsWith('$argon2');
}

// timing-safe password verification (house-only stored form)
export function verifyPasswordLegacy(
    password: string,
    salt: string,
    storedHash: string
): boolean {
    const computedHash = hashPasswordLegacy(password, salt);
    const storedBuffer = Buffer.from(storedHash, 'base64');
    const computedBuffer = Buffer.from(computedHash, 'base64');

    if (storedBuffer.length !== computedBuffer.length) {
        return false;
    }

    return timingSafeEqual(storedBuffer, computedBuffer);
}

// verify: always derive house secret once; argon2 wrap if present, else legacy base64 compare
export async function verifyPassword(
    password: string,
    salt: string,
    storedHash: string
): Promise<boolean> {
    if (passwordRowHasArgon2Wrap(storedHash)) {
        const secret = deriveHouseSecret(password, salt);
        try {
            return await argon2.verify(storedHash, secret);
        } catch {
            return false;
        }
    }
    return verifyPasswordLegacy(password, salt, storedHash);
}

const DUMMY_SALT = '0000000000000000000000000000000000000000000000000000000000000000';
let dummyLegacyPair: { salt: string; hash: string } | null = null;
let dummyArgon2Hash: string | null = null;

function getDummyLegacyPair(): { salt: string; hash: string } {
    if (!dummyLegacyPair) {
        dummyLegacyPair = { salt: DUMMY_SALT, hash: hashPasswordLegacy('_timing_dummy_', DUMMY_SALT) };
    }
    return dummyLegacyPair;
}

async function ensureDummyArgon2Hash(): Promise<string> {
    if (!dummyArgon2Hash) {
        dummyArgon2Hash = await argon2.hash(Buffer.alloc(64, 9), {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1,
        });
    }
    return dummyArgon2Hash;
}

// burn cpu on dummy hashes to narrow timing gaps (unknown email / taken email)
export async function burnCredentialTiming(): Promise<void> {
    const d = getDummyLegacyPair();
    verifyPasswordLegacy('nope', d.salt, d.hash);
    const h = await ensureDummyArgon2Hash();
    try {
        await argon2.verify(h, Buffer.alloc(64, 0));
    } catch {
        void 0;
    }
}

// hash client ip with pepper for session row (no raw ip in db)
export function hashClientIp(ip: string): string {
    return createHash('sha256').update(PEPPER + ip).digest('hex');
}

// generate secure random token
export function generateToken(length: number = 48): string {
    return randomBytes(length).toString('base64url');
}

// generate token with embedded expiry
export function generateTimedToken(expiresInMs: number): { token: string; expires: Date } {
    const token = randomBytes(48).toString('base64url');
    const expires = new Date(Date.now() + expiresInMs);
    return { token, expires };
}

// hash token for storage
export function hashToken(token: string): string {
    return createHash('sha3-256').update(token).digest('hex');
}

// verify token has not expired
export function isTokenValid(expiresAt: Date): boolean {
    return new Date() < expiresAt;
}
