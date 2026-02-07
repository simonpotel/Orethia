import { createHash, randomBytes, pbkdf2Sync, timingSafeEqual, scryptSync } from 'crypto';

// security constants
const PBKDF2_ITERATIONS = 150000;
const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 32;

const PEPPER = process.env.AUTH_PEPPER;
if (!PEPPER) {
    throw new Error('AUTH_PEPPER environment variable is required');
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

// multi-layer secure hash
export function hashPassword(password: string, salt: string): string {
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
    const final = pbkdf2Sync(
        layer8,
        salt,
        PBKDF2_ITERATIONS,
        KEY_LENGTH,
        'sha512'
    );

    return final.toString('base64');
}

// timing-safe password verification
export function verifyPassword(
    password: string,
    salt: string,
    storedHash: string
): boolean {
    const computedHash = hashPassword(password, salt);
    const storedBuffer = Buffer.from(storedHash, 'base64');
    const computedBuffer = Buffer.from(computedHash, 'base64');

    if (storedBuffer.length !== computedBuffer.length) {
        return false;
    }

    return timingSafeEqual(storedBuffer, computedBuffer);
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
