import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
    const { t } = useTranslation();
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
        <div className="relative min-h-screen flex items-center justify-center p-6 bg-[#080c0e] overflow-hidden">
            {/* Background Image */}
            <div className="absolute inset-0 z-0">
                <img
                    src="/photos/Lake.webp"
                    alt="Background"
                    className="w-full h-full object-cover opacity-50 scale-110"
                    style={{ objectPosition: 'center 40px' }}
                />
                <div className="absolute inset-0 bg-black/40" />
            </div>

            <div className={`relative z-10 w-full max-w-[400px] bg-[#0d0d0f]/90 border border-[#263335] p-8 shadow-2xl rounded-sm animate-in zoom-in-95 duration-500`}>
                <div className="flex flex-col items-center mb-8">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="w-full max-w-[200px] mb-6"
                    />
                    <p className="text-[10px] font-bold text-[#8b9ba0] tracking-[0.3em] uppercase">Join the Game</p>
                </div>

                <div className="relative flex bg-black/50 rounded-sm mb-10 h-12 p-1 border border-[#263335] overflow-hidden">
                    <div
                        className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#F5D76E] transition-all duration-300 ease-out rounded-[1px] ${mode === 'login' ? 'translate-x-0' : 'translate-x-full'
                            }`}
                    />


                    <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'login' ? 'text-[#1a1500]' : 'text-[#8b9ba0] hover:text-[#f4eef5]'
                            }`}
                    >
                        {t('auth.sign_in')}
                    </button>
                    <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'register' ? 'text-[#1a1500]' : 'text-[#8b9ba0] hover:text-[#f4eef5]'
                            }`}
                    >
                        {t('auth.sign_up')}
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">{t('auth.email')}</label>
                        <Input
                            type="email"
                            value={email}
                            onChange={(e) => { setEmail(e.target.value); onClearError(); }}
                            disabled={isLoading}
                            placeholder="mail@example.com"
                            required
                            className="h-12 bg-black/30 border-[#263335] text-white"
                        />
                    </div>

                    {mode === 'register' && (
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">{t('auth.username')}</label>
                            <Input
                                type="text"
                                value={pseudo}
                                onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder="Your username"
                                required
                                minLength={3}
                                maxLength={100}
                                className="h-12 bg-black/30 border-[#263335] text-white"
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">{t('auth.password')}</label>
                        <Input
                            type="password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); onClearError(); }}
                            disabled={isLoading}
                            placeholder="••••••••"
                            required
                            minLength={mode === 'register' ? 8 : undefined}
                            className="h-12 bg-black/30 border-[#263335] text-white"
                        />
                    </div>

                    <div className="">
                        <Button
                            variant="primary"
                            className="w-full"
                            disabled={isLoading}
                        >
                            {isLoading
                                ? t('common.loading')
                                : mode === 'login' ? t('auth.sign_in') : t('auth.sign_up')}
                        </Button>
                    </div>
                </form>

                {error && (
                    <div className="mt-8 p-4 bg-[#d94848]/10 border border-[#d94848]/30 rounded-sm text-[10px] text-[#fca5a5] text-center font-bold uppercase tracking-widest">
                        {error}
                    </div>
                )}
            </div>
        </div>
    );
}
