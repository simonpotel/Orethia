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
            <div className="medieval-scroll p-12 shadow-[0_0_120px_rgba(0,0,0,0.8)] flex flex-col gap-10 items-center max-w-sm w-full animate-scale-in relative overflow-hidden group transition-all duration-700 rounded-sm">
                
                <div className="flex flex-col items-center gap-6 relative z-10">
                    <img 
                        src="/Logo_title_orethia.svg" 
                        alt="Orethia" 
                        className="h-16 w-auto drop-shadow-[0_0_20px_rgba(203,168,93,0.3)] transition-transform duration-700 group-hover:scale-105" 
                    />
                    <div className="flex flex-col items-center">
                        <div className="h-px w-24 bg-[#b38e40]/30 mb-4" />
                        <h2 className="text-sm font-cinzel font-bold text-[#8b4513] tracking-[0.4em] uppercase">Royaumes</h2>
                    </div>
                </div>
                
                <div className="w-full space-y-8 relative z-10">
                    <div className="bg-black/5 border border-[#b38e40]/20 p-6 rounded-sm text-center backdrop-blur-sm group-hover:border-[#b38e40]/40 transition-colors duration-700">
                        <p className="text-[#8b4513]/60 text-[9px] font-cinzel font-bold uppercase tracking-[0.5em] mb-2">Domaine Actuel</p>
                        <p className="text-[#4a3a2a] font-cinzel font-bold tracking-widest text-lg uppercase">{BACKEND_CONFIG.host}</p>
                    </div>

                    <div className="space-y-4">
                        <button
                            onClick={() => {
                                onConnect(BACKEND_CONFIG.host, BACKEND_CONFIG.port, BACKEND_CONFIG.secure);
                            }}
                            className="gold-button-engraved w-full h-16 text-xs flex items-center justify-center"
                        >
                            ENTRER EN BATAILLE
                        </button>

                        <button 
                            onClick={() => navigate('/menu')}
                            className="w-full py-3 text-[#8b4513]/40 hover:text-[#8b4513] transition-all flex items-center justify-center gap-3 text-[9px] font-cinzel font-bold uppercase tracking-[0.3em] font-black"
                        >
                            Retour au Menu
                        </button>
                    </div>
                </div>
            </div>
        </LobbyScene>
    );
}
