import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MarketHeader } from '@/components/market/MarketHeader';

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
    const [confirmPassword, setConfirmPassword] = useState('');
    const [confirmError, setConfirmError] = useState<string | null>(null);

    const switchMode = (m: Mode) => {
        setMode(m);
        setEmail('');
        setPseudo('');
        setPassword('');
        setConfirmPassword('');
        setConfirmError(null);
        onClearError();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading) return;
        if (mode === 'login') {
            await onLogin(email, password);
        } else {
            if (password !== confirmPassword) {
                setConfirmError(t('auth.passwords_no_match'));
                return;
            }
            setConfirmError(null);
            await onRegister(email, pseudo, password);
        }
    };

    return (
        <div className="min-h-screen flex bg-black relative overflow-hidden">
            <MarketHeader onEnterGame={() => { }} />

            {/* Full background image */}
            <div className="absolute inset-0">
                <img
                    src="/photos/Snow2House.png"
                    alt="Orethia"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-black/40 to-black/80" />
            </div>

            {/* Form — centered */}
            <div className="relative z-10 w-full flex items-center justify-center p-8 pt-28">
                <div className="w-full max-w-[460px] animate-in fade-in slide-in-from-right-4 duration-500">
                    {/* Mobile logo */}
                    <div className="flex md:hidden justify-center mb-10">
                        <img src="/Logo_title_orethia.svg" alt="Orethia" className="w-full max-w-[200px]" />
                    </div>

                    <div className="mb-10">
                        <p className="text-[10px] font-bold text-white/60 tracking-[0.3em] uppercase mb-3">
                            {mode === 'login' ? t('auth.sign_in_subtitle') : t('auth.sign_up_subtitle')}
                        </p>
                        <h1 className="text-3xl font-bold text-white tracking-tight">
                            {mode === 'login' ? t('auth.welcome_back') : t('auth.create_account')}
                        </h1>
                    </div>

                    <div className="relative flex bg-black/50 backdrop-blur-sm rounded-sm mb-8 h-11 p-1 border border-white/15 overflow-hidden">
                        <div
                            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white transition-all duration-300 ease-out rounded-[1px] ${mode === 'login' ? 'translate-x-0' : 'translate-x-full'}`}
                        />
                        <Button
                            variant="simple"
                            type="button"
                            onClick={() => switchMode('login')}
                            className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'login' ? 'text-black' : 'text-white/60 hover:text-white'}`}
                        >
                            {t('auth.sign_in')}
                        </Button>
                        <Button
                            variant="simple"
                            type="button"
                            onClick={() => switchMode('register')}
                            className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'register' ? 'text-black' : 'text-white/60 hover:text-white'}`}
                        >
                            {t('auth.sign_up')}
                        </Button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="block text-[10px] font-bold text-white/50 uppercase tracking-widest ml-1">{t('auth.email')}</label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder={t('auth.email_placeholder')}
                                required
                                className="w-full h-12 bg-black/50 backdrop-blur-sm border-white/20 text-white placeholder:text-white/30"
                            />
                        </div>

                        {mode === 'register' && (
                            <div className="space-y-2">
                                <label className="block text-[10px] font-bold text-white/50 uppercase tracking-widest ml-1">{t('auth.username')}</label>
                                <Input
                                    type="text"
                                    value={pseudo}
                                    onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                    disabled={isLoading}
                                    placeholder={t('auth.username_placeholder')}
                                    required
                                    className="w-full h-12 bg-black/50 backdrop-blur-sm border-white/20 text-white placeholder:text-white/30"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="block text-[10px] font-bold text-white/50 uppercase tracking-widest ml-1">{t('auth.password')}</label>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setConfirmError(null); onClearError(); }}
                                disabled={isLoading}
                                placeholder="********"
                                required
                                className="w-full h-12 bg-black/50 backdrop-blur-sm border-white/20 text-white placeholder:text-white/30"
                            />
                        </div>

                        {mode === 'register' && (
                            <div className="space-y-2">
                                <label className="block text-[10px] font-bold text-white/50 uppercase tracking-widest ml-1">{t('auth.confirm_password')}</label>
                                <Input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => { setConfirmPassword(e.target.value); setConfirmError(null); onClearError(); }}
                                    disabled={isLoading}
                                    placeholder="********"
                                    required
                                    className={`w-full h-12 bg-black/50 backdrop-blur-sm text-white placeholder:text-white/30 ${confirmError ? 'border-red-400/60' : 'border-white/20'}`}
                                />
                                {confirmError && (
                                    <p className="text-[10px] text-red-300 font-bold uppercase tracking-widest ml-1 mt-1">{confirmError}</p>
                                )}
                            </div>
                        )}

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-12 bg-white text-black text-[10px] font-black uppercase tracking-[0.25em] hover:bg-white/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading
                                    ? t('common.loading')
                                    : mode === 'login' ? t('auth.sign_in').toUpperCase() : t('auth.sign_up').toUpperCase()}
                            </button>
                        </div>
                    </form>

                    {error && (
                        <div className="mt-6 p-4 bg-red-950/40 border border-red-400/30 rounded-sm text-[10px] text-red-300 text-center font-bold uppercase tracking-widest">
                            {error}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
