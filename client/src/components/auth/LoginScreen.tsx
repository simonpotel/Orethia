import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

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
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#111] text-white">
            <div className="w-80 p-8 bg-[#1a1c21] border border-[#353942] rounded-lg shadow-2xl">
                <h1 className="text-xl font-bold mb-6 text-center uppercase tracking-widest text-slate-200">System Access</h1>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Password</label>
                        <Input
                            type="password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); setError(false); }}
                            disabled={isLocked}
                            placeholder="ENTER PASSWORD"
                            className="bg-[#0f1115] border-[#2d3a4b] text-center tracking-widest"
                            autoFocus
                        />
                    </div>
                    <Button
                        variant="primary"
                        className="w-full justify-center"
                        disabled={isLocked || !password}
                    >
                        Authenticate
                    </Button>
                </form>
                {error && !isLocked && (
                    <div className="mt-4 text-xs text-red-500 text-center font-bold uppercase animate-pulse">
                        Access Denied ({attemptsLeft} attempts left)
                    </div>
                )}
                {isLocked && (
                    <div className="mt-4 text-xs text-red-500 text-center font-bold uppercase">
                        Terminal Locked. Retry in {Math.ceil(lockTimeRemaining / 1000)}s
                    </div>
                )}
            </div>
        </div>
    );
}
