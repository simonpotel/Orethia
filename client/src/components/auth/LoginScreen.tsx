import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MarketHeader } from '@/components/market/MarketHeader';
import { ParticlesWrapper } from '@/components/ui/UIParticle';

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
                setConfirmError(t('auth.passwords_no_match', 'Les mots de passe ne correspondent pas'));
                return;
            }
            setConfirmError(null);
            await onRegister(email, pseudo, password);
        }
    };

    return (
        <div className="min-h-screen flex bg-black relative">
            <MarketHeader onEnterGame={() => { }} />

            {/* Left side - Wallpaper with logo */}
            <div className="hidden md:flex relative w-1/2 overflow-hidden">
                <img
                    src="/photos/Mysterious.webp"
                    alt="Orethia"
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/50" />
                <div className="relative z-10 w-full flex flex-col items-center pt-32 px-8">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="w-full max-w-[280px] drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]"
                    />
                </div>
            </div>

            {/* Right side - Form */}
            <div className="relative w-full md:w-1/2 flex items-center justify-center p-8 pt-28 bg-black">
                <div className="w-full max-w-[460px] animate-in fade-in slide-in-from-right-4 duration-500">
                    {/* Mobile logo */}
                    <div className="flex md:hidden justify-center mb-10">
                        <img src="/Logo_title_orethia.svg" alt="Orethia" className="w-full max-w-[200px]" />
                    </div>

                    <div className="mb-10">
                        <p className="text-[10px] font-bold text-[#F5D76E] tracking-[0.3em] uppercase mb-3">
                            {mode === 'login' ? t('auth.sign_in_subtitle', 'Connectez-vous pour continuer') : t('auth.sign_up_subtitle', 'Rejoindre le jeu')}
                        </p>
                        <h1 className="text-3xl font-bold text-white tracking-tight">
                            {mode === 'login' ? t('auth.welcome_back', 'Bienvenue') : t('auth.create_account', 'Créer un compte')}
                        </h1>
                    </div>

                    <div className="relative flex bg-[#0d0d0f] rounded-sm mb-8 h-11 p-1 border border-[#263335] overflow-hidden">
                        <div
                            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#F5D76E] transition-all duration-300 ease-out rounded-[1px] ${mode === 'login' ? 'translate-x-0' : 'translate-x-full'
                                }`}
                        />
                        <Button
                            variant="simple"
                            type="button"
                            onClick={() => switchMode('login')}
                            className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'login' ? 'text-[#1a1500]' : 'text-[#8b9ba0] hover:text-[#f4eef5]'}`}
                        >
                            {t('auth.sign_in', 'Connexion')}
                        </Button>
                        <Button
                            variant="simple"
                            type="button"
                            onClick={() => switchMode('register')}
                            className={`flex-1 relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-none bg-transparent cursor-pointer ${mode === 'register' ? 'text-[#1a1500]' : 'text-[#8b9ba0] hover:text-[#f4eef5]'}`}
                        >
                            {t('auth.sign_up', 'Inscription')}
                        </Button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="block text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">Email</label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); onClearError(); }}
                                disabled={isLoading}
                                placeholder="mail@example.com"
                                required
                                className="w-full h-12 bg-[#0d0d0f] border-[#263335] text-white"
                            />
                        </div>

                        {mode === 'register' && (
                            <div className="space-y-2">
                                <label className="block text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">Pseudo</label>
                                <Input
                                    type="text"
                                    value={pseudo}
                                    onChange={(e) => { setPseudo(e.target.value); onClearError(); }}
                                    disabled={isLoading}
                                    placeholder="Your username"
                                    required
                                    className="w-full h-12 bg-[#0d0d0f] border-[#263335] text-white"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="block text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">Password</label>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setConfirmError(null); onClearError(); }}
                                disabled={isLoading}
                                placeholder="••••••••"
                                required
                                className="w-full h-12 bg-[#0d0d0f] border-[#263335] text-white"
                            />
                        </div>

                        {mode === 'register' && (
                            <div className="space-y-2">
                                <label className="block text-[10px] font-bold text-[#8b9ba0] uppercase tracking-widest ml-1">Confirm Password</label>
                                <Input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => { setConfirmPassword(e.target.value); setConfirmError(null); onClearError(); }}
                                    disabled={isLoading}
                                    placeholder="••••••••"
                                    required
                                    className={`w-full h-12 bg-[#0d0d0f] text-white ${confirmError ? 'border-[#d94848]' : 'border-[#263335]'}`}
                                />
                                {confirmError && (
                                    <p className="text-[10px] text-[#fca5a5] font-bold uppercase tracking-widest ml-1 mt-1">{confirmError}</p>
                                )}
                            </div>
                        )}

                        <div className="pt-2">
                            <ParticlesWrapper theme="gold" density={24} alwaysOn className="w-full block">
                                <Button
                                    variant="gold"
                                    className="w-full"
                                    disabled={isLoading}
                                >
                                    {isLoading
                                        ? t('common.loading', 'Chargement...')
                                        : mode === 'login' ? t('auth.sign_in', 'Connexion').toUpperCase() : t('auth.sign_up', 'Inscription').toUpperCase()}
                                </Button>
                            </ParticlesWrapper>
                        </div>
                    </form>

                    {error && (
                        <div className="mt-6 p-4 bg-[#d94848]/10 border border-[#d94848]/30 rounded-sm text-[10px] text-[#fca5a5] text-center font-bold uppercase tracking-widest">
                            {error}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
