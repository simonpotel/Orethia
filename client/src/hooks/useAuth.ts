import { useState, useCallback, useEffect } from 'react';

const EXPECTED_HASH = import.meta.env.VITE_ACCESS_HASH || '';
const MAX_ATTEMPTS = 3;
const RATE_LIMIT_MS = 60000;
const SESSION_KEY = 'climatic_auth';
const ATTEMPTS_KEY = 'climatic_attempts';

async function hashPassword(password: string): Promise<string> {
    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function getAttempts(): number[] {
    try {
        const stored = sessionStorage.getItem(ATTEMPTS_KEY);
        if (stored) return JSON.parse(stored);
    } catch { /* ignore */ }
    return [];
}

function cleanAttempts(attempts: number[]): number[] {
    const now = Date.now();
    return attempts.filter(ts => now - ts < RATE_LIMIT_MS);
}

export function useAuth() {
    const isProduction = window.location.hostname === 'climatic.simonpotel.com';
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        if (!isProduction) return true;
        return sessionStorage.getItem(SESSION_KEY) === 'ok';
    });
    const [attempts, setAttempts] = useState(() => cleanAttempts(getAttempts()));

    const isLocked = attempts.length >= MAX_ATTEMPTS;
    const attemptsLeft = MAX_ATTEMPTS - attempts.length;
    const lockTimeRemaining = isLocked && attempts.length > 0
        ? Math.max(0, RATE_LIMIT_MS - (Date.now() - Math.min(...attempts)))
        : 0;

    useEffect(() => {
        if (!isLocked) return;
        const interval = setInterval(() => {
            const cleaned = cleanAttempts(getAttempts());
            sessionStorage.setItem(ATTEMPTS_KEY, JSON.stringify(cleaned));
            setAttempts(cleaned);
        }, 1000);
        return () => clearInterval(interval);
    }, [isLocked]);

    const authenticate = useCallback(async (password: string): Promise<boolean> => {
        const cleaned = cleanAttempts(getAttempts());
        if (cleaned.length >= MAX_ATTEMPTS) return false;

        const hash = await hashPassword(password);
        if (hash === EXPECTED_HASH) {
            sessionStorage.setItem(SESSION_KEY, 'ok');
            setIsAuthenticated(true);
            return true;
        }

        const newAttempts = [...cleaned, Date.now()];
        sessionStorage.setItem(ATTEMPTS_KEY, JSON.stringify(newAttempts));
        setAttempts(newAttempts);
        return false;
    }, []);

    return { isAuthenticated, attemptsLeft, isLocked, lockTimeRemaining, authenticate };
}
