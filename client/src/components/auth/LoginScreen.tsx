import { useState } from 'react';

interface LoginScreenProps {
    onAuthenticate: (password: string) => Promise<boolean>;
    attemptsLeft: number;
    isLocked: boolean;
    lockTimeRemaining: number;
}

export function LoginScreen({ onAuthenticate, attemptsLeft, isLocked, lockTimeRemaining }: LoginScreenProps) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || !password) return;
        const success = await onAuthenticate(password);
        if (!success) {
            setError(true);
            setPassword('');
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#fff' }}>
            <form onSubmit={handleSubmit}>
                <label style={{ color: '#000', display: 'block', marginBottom: 8 }}>Password</label>
                <input
                    type="password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(false); }}
                    disabled={isLocked}
                    style={{ padding: 8, border: '1px solid #ccc', borderRadius: 4 }}
                />
            </form>
            {error && !isLocked && <p style={{ color: 'red', marginTop: 8 }}>Incorrect ({attemptsLeft} left)</p>}
            {isLocked && <p style={{ color: 'red', marginTop: 8 }}>Locked. Retry in {Math.ceil(lockTimeRemaining / 1000)}s</p>}
        </div>
    );
}
