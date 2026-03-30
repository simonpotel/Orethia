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
        <LobbyScene hideLogo hideUI>
            <div className="backdrop-blur-xl bg-black/40 rounded-[2rem] p-12 border border-[#dfbe73]/20 shadow-[0_0_100px_rgba(0,0,0,0.6)] flex flex-col gap-10 items-center max-w-md w-full animate-scale-in relative overflow-hidden group hover:border-[#dfbe73]/40 transition-colors duration-700">
                {/* Subtle internal glow */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#dfbe73]/5 rounded-full blur-[60px] pointer-events-none group-hover:bg-[#dfbe73]/10 transition-colors duration-700" />
                
                <div className="flex flex-col items-center gap-6 relative z-10">
                    <img 
                        src="/Logo_title_orethia.svg" 
                        alt="Orethia" 
                        className="h-20 w-auto drop-shadow-[0_0_20px_rgba(203,168,93,0.3)] transition-transform duration-700 group-hover:scale-105" 
                    />
                    <div className="flex flex-col items-center">
                        <div className="h-px w-24 bg-gradient-to-r from-transparent via-[#dfbe73]/40 to-transparent mb-4" />
                        <h2 className="text-sm font-cinzel font-bold text-[#dfbe73]/80 tracking-[0.4em] uppercase">Connect to Realm</h2>
                    </div>
                </div>
                
                <div className="w-full space-y-8 relative z-10">
                    <div className="bg-black/20 border border-white/5 p-6 rounded-2xl text-center backdrop-blur-sm group-hover:border-[#dfbe73]/10 transition-colors duration-700">
                        <p className="text-[#a8a192]/60 text-[9px] font-cinzel font-bold uppercase tracking-[0.5em] mb-2">Active Realm</p>
                        <p className="text-white font-cinzel font-bold tracking-widest text-lg uppercase">{BACKEND_CONFIG.host}</p>
                    </div>

                    <div className="space-y-4">
                        <Button
                            variant="gold"
                            onClick={() => {
                                onConnect(BACKEND_CONFIG.host, BACKEND_CONFIG.port, BACKEND_CONFIG.secure);
                            }}
                            className="w-full py-6 text-sm font-cinzel font-bold tracking-[0.4em] uppercase shadow-[0_10px_30px_rgba(179,142,64,0.2)]"
                        >
                            ENTER BATTLE
                        </Button>

                        <button 
                            onClick={() => navigate('/menu')}
                            className="w-full py-3 text-[#dfbe73]/40 hover:text-[#dfbe73] transition-all flex items-center justify-center gap-3 text-[9px] font-cinzel font-bold uppercase tracking-[0.3em] border border-white/5 rounded-xl hover:bg-[#dfbe73]/5 hover:border-[#dfbe73]/20"
                        >
                            <svg className="w-3 h-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            Retour au Menu
                        </button>
                    </div>
                </div>
            </div>
        </LobbyScene>
    );
}
