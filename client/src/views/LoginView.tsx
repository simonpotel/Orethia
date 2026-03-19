import { Button } from '@/components/ui/Button';
import { BACKEND_CONFIG } from '@/config';
import { LobbyScene } from '@/components/lobby/LobbyScene';
import { useNavigate } from 'react-router-dom';

interface LoginViewProps {
    onConnect: (host: string, port: number, secure: boolean) => void;
}

export function LoginView({ onConnect }: LoginViewProps) {
    const navigate = useNavigate();

    return (
        <LobbyScene>
            <div className="backdrop-blur-md bg-black/60 rounded-2xl p-10 border border-[#dfbe73]/30 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col gap-8 items-center max-w-md w-full animate-fade-in relative overflow-hidden">
                {/* Decorative background label */}
                <div className="absolute -top-10 -right-10 text-9xl font-cinzel font-bold text-[#dfbe73]/5 select-none pointer-events-none uppercase italic">
                    Realm
                </div>

                <div className="flex flex-col items-center gap-4 mt-4 relative z-10">
                    <img src="/Logo_title_orethia.svg" alt="Orethia" className="h-16 w-auto mb-2 drop-shadow-[0_0_15px_rgba(203,168,93,0.4)]" />
                    <div className="h-px w-32 bg-gradient-to-r from-transparent via-[#dfbe73]/50 to-transparent" />
                    <h2 className="text-xl font-cinzel font-bold text-[#dfbe73] tracking-[0.3em] uppercase">Connect to server</h2>
                </div>
                
                <div className="w-full space-y-6 relative z-10">
                    <div className="bg-black/40 border border-[#dfbe73]/10 p-4 rounded-xl text-center">
                        <p className="text-[#a8a192] text-xs font-lato uppercase tracking-widest mb-1">Active Realm</p>
                        <p className="text-white font-cinzel font-bold tracking-wider">{BACKEND_CONFIG.host}</p>
                    </div>

                    <Button
                        onClick={() => {
                            onConnect(BACKEND_CONFIG.host, BACKEND_CONFIG.port, BACKEND_CONFIG.secure);
                        }}
                        className="w-full py-5 text-xl font-cinzel tracking-widest hover:scale-[1.02] transition-transform"
                    >
                        ENTER BATTLE
                    </Button>

                    <button 
                        onClick={() => navigate('/menu')}
                        className="w-full py-2 text-[#dfbe73]/60 hover:text-[#dfbe73] transition-colors flex items-center justify-center gap-2 text-[10px] font-cinzel uppercase tracking-[0.2em] border border-[#dfbe73]/10 rounded-lg hover:bg-[#dfbe73]/5"
                    >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Retour au Menu Principal
                    </button>
                </div>
            </div>
        </LobbyScene>
    );
}
