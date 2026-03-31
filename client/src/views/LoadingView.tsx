import { LobbyScene } from '@/components/lobby/LobbyScene';

export function LoadingView({ message = "Mobilisation..." }: { message?: string }) {
    return (
        <LobbyScene hideUI>
            <div className="medieval-scroll p-12 shadow-2xl flex flex-col items-center gap-6 animate-pulse">
                <div className="w-16 h-16 border-4 border-[#b38e40]/20 border-t-[#b38e40] rounded-full animate-spin" />
                <div className="flex flex-col items-center">
                    <h2 className="text-2xl font-black text-[#8b4513] tracking-[0.4em] uppercase font-cinzel">Mobilisation</h2>
                    <p className="text-[10px] text-[#4a3a2a]/60 font-bold tracking-[0.2em] uppercase mt-2 font-cinzel">{message}</p>
                </div>
            </div>
        </LobbyScene>
    );
}
