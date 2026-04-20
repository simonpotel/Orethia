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
            <div className={`relative z-10 w-full max-w-[420px] ${ui.panel} p-8 shadow-2xl animate-in zoom-in-95 duration-500`}>
                <div className="flex flex-col items-center mb-10">
                    <img 
                        src="/Logo_title_orethia.svg" 
                        alt="Orethia" 
                        className="w-full max-w-[280px] mb-3 drop-shadow-[0_0_15px_rgba(232,154,66,0.2)]" 
                    />
                    <div className="flex items-center gap-2">
                        <div className="h-[2px] w-4 bg-[#e89a42]/30" />
                        <p className="text-[10px] font-black text-[#e89a42]/50 tracking-[0.3em] uppercase">Join the Game</p>
                        <div className="h-[2px] w-4 bg-[#e89a42]/30" />
                    </div>
                </div>

                <div className="flex p-1 bg-[#0d0d0f] rounded-sm mb-8 border-2 border-[#0d0d0f]">
                    <Button
                        type="button"
                        onClick={() => switchMode('login')}
                        variant={mode === 'login' ? 'primary' : 'secondary'}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${
                            mode !== 'login' ? 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]' : ''
                        }`}
                    >
                        SIGN IN
                    </Button>
                    <Button
                        type="button"
                        onClick={() => switchMode('register')}
                        variant={mode === 'register' ? 'primary' : 'secondary'}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${
                            mode !== 'register' ? 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]' : ''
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
                            placeholder="mail@example.com"
                            required
                            className="h-12"
                        />
                    </div>

                    {mode === 'register' && (
                        <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                            <label className={ui.label}>PSEUDO</label>
                            <Input
                                type="text"
                                value={pseudo}
                                onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder="Your username"
                                minLength={3}
                                maxLength={24}
                                required
                                className="h-12"
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className={ui.label}>PASSWORD</label>
                        <Input
                            type="password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); onClearError(); }}
                            disabled={isLoading}
                            placeholder="••••••••••••"
                            minLength={mode === 'register' ? 8 : undefined}
                            required
                            className="h-12"
                        />
                    </div>

                    <div className="pt-4">
                        <Button
                            variant="primary"
                            className="w-full h-14 text-[11px] tracking-[0.2em]"
                            disabled={isLoading}
                        >
                            {isLoading
                                ? 'LOADING...'
                                : mode === 'login' ? 'SIGN IN' : 'REGISTER'}
                        </Button>
                    </div>
                </form>

                {error && (
                    <div className="mt-8 p-4 bg-[#d94848]/10 border-2 border-[#d94848]/40 rounded-sm text-[10px] text-[#fca5a5] text-center font-black uppercase tracking-widest animate-pulse">
                        FAULT DETECTED: {error}
                    </div>
                )}
            </div>
        </div>
    );
}
