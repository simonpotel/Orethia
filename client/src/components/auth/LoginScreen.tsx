// écran de connexion / inscription
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

type Mode = 'login' | 'register';

interface LoginScreenProps {
    onLogin: (email: string, password: string) => Promise<void>;
    onRegister: (email: string, pseudo: string, password: string) => Promise<void>;
    isLoading: boolean;
    error: string | null;
    onClearError: () => void;
}

export function LoginScreen({ onLogin, onRegister, isLoading, error, onClearError }: LoginScreenProps) {
    const [mode, setMode] = useState<Mode>('login');
    const [email, setEmail] = useState('');
    const [pseudo, setPseudo] = useState('');
    const [password, setPassword] = useState('');

    const switchMode = (m: Mode) => {
        setMode(m);
        setEmail('');
        setPseudo('');
        setPassword('');
        onClearError();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading) return;
        if (mode === 'login') {
            await onLogin(email, password);
        } else {
            await onRegister(email, pseudo, password);
        }
    };

    return (
        <div className="relative min-h-screen text-white">
            <div className="absolute inset-0">
                <img
                    src="/wallpaper_orethia_loading.png"
                    alt=""
                    className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/70 to-black/80" />
            </div>

            <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
                <div className="w-full max-w-md p-6 sm:p-8 bg-[#1a1c21]/85 border border-[#353942] rounded-lg shadow-2xl backdrop-blur-md">
                    <h1 className="sr-only">Orethia</h1>

                    {/* onglets login / register */}
                    <div className="flex mb-6 border border-[#353942] rounded overflow-hidden">
                        <button
                            type="button"
                            onClick={() => switchMode('login')}
                            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                                mode === 'login'
                                    ? 'bg-[#cba85d] text-[#111]'
                                    : 'bg-transparent text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            Sign in
                        </button>
                        <button
                            type="button"
                            onClick={() => switchMode('register')}
                            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                                mode === 'register'
                                    ? 'bg-[#cba85d] text-[#111]'
                                    : 'bg-transparent text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            Sign up
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Email</label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder="example@mail.com"
                                className="bg-[#0f1115]/80 border-[#2d3a4b]"
                                required
                            />
                        </div>

                        {mode === 'register' && (
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Username</label>
                                <Input
                                    type="text"
                                    value={pseudo}
                                    onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                    disabled={isLoading}
                                    placeholder="3 to 100 characters"
                                    className="bg-[#0f1115]/80 border-[#2d3a4b]"
                                    minLength={3}
                                    maxLength={100}
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Password</label>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder={mode === 'register' ? 'Min. 8 chars: upper, lower, number' : '••••••••'}
                                className="bg-[#0f1115]/80 border-[#2d3a4b]"
                                minLength={mode === 'register' ? 8 : undefined}
                                required
                            />
                        </div>

                        <Button
                            variant="primary"
                            className="w-full justify-center"
                            disabled={isLoading}
                        >
                            {isLoading
                                ? 'Loading...'
                                : mode === 'login' ? 'Sign in' : 'Sign up'}
                        </Button>
                    </form>

                    {error && (
                        <div className="mt-4 text-xs text-red-400 text-center font-bold uppercase animate-pulse">
                            {error}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
