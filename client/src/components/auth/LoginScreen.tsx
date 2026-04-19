import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ui } from '@/components/ui/theme';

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
        <div className="relative min-h-screen flex items-center justify-center p-6 bg-[#050507]">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <img
                    src="/wallpaper_orethia_loading.png"
                    alt=""
                    className="h-full w-full object-cover opacity-40 scale-110 blur-sm"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]" />
            </div>

            <div className={`relative z-10 w-full max-w-md ${ui.panel} p-8 shadow-2xl animate-in zoom-in-95 duration-500`}>
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 rounded-sm bg-[#e89a42]/5 border-2 border-[#e89a42]/40 flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(232,154,66,0.1)]">
                        <div className="w-8 h-8 border-4 border-[#e89a42]" />
                    </div>
                    <h1 className="text-2xl font-black text-[#f4eef5] tracking-[0.2em] uppercase">Orethia</h1>
                    <p className="text-[10px] font-black text-[#2a2a35] tracking-[0.3em] uppercase mt-2">Centralized Access Point</p>
                </div>

                <div className="flex p-1 bg-[#0d0d0f] rounded-sm mb-8 border-2 border-[#0d0d0f]">
                    <Button
                        type="button"
                        onClick={() => switchMode('login')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${
                            mode === 'login'
                                ? 'bg-[#1e1e24] text-[#e5c158]'
                                : 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]'
                        }`}
                    >
                        SIGN IN
                    </Button>
                    <Button
                        type="button"
                        onClick={() => switchMode('register')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${
                            mode === 'register'
                                ? 'bg-[#1e1e24] text-[#e5c158]'
                                : 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]'
                        }`}
                    >
                        REGISTER
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className={ui.label}>EMAIL ADDRESS</label>
                        <Input
                            type="email"
                            value={email}
                            onChange={(e) => { setEmail(e.target.value); onClearError(); }}
                            disabled={isLoading}
                            placeholder="OPERATOR_MAIL@SECURE.NET"
                            required
                            className="h-11"
                        />
                    </div>

                    {mode === 'register' && (
                        <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                            <label className={ui.label}>CODENAME</label>
                            <Input
                                type="text"
                                value={pseudo}
                                onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder="3-100 CHARACTERS"
                                minLength={3}
                                maxLength={100}
                                required
                                className="h-11"
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className={ui.label}>ACCESS CORE</label>
                        <Input
                            type="password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); onClearError(); }}
                            disabled={isLoading}
                            placeholder="••••••••••••"
                            minLength={mode === 'register' ? 8 : undefined}
                            required
                            className="h-11"
                        />
                    </div>

                    <Button
                        variant="primary"
                        className="w-full h-12 text-[11px] font-black tracking-[0.2em] shadow-[0_4px_15px_rgba(232,154,66,0.15)]"
                        disabled={isLoading}
                    >
                        {isLoading
                            ? 'ESTABLISHING CONNECTION...'
                            : mode === 'login' ? 'INITIALIZE AUTHENTICATION' : 'CREATE CORE IDENTITY'}
                    </Button>
                </form>

                {error && (
                    <div className="mt-6 p-3 bg-[#d94848]/10 border border-[#d94848]/50 rounded-sm text-[10px] text-[#fca5a5] text-center font-black uppercase tracking-widest animate-pulse">
                        ERROR: {error}
                    </div>
                )}
            </div>
        </div>
    );
}

