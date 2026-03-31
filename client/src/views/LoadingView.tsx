import { LobbyScene } from '@/components/lobby/LobbyScene';

export function LoadingView({ message = "Loading..." }: { message?: string }) {
    return (
        <LobbyScene>
            <div className="flex flex-col items-center gap-6">
                <div className="relative">
                    <div className="w-12 h-12 border-4 border-amber-500/30 rounded-full"></div>
                    <div className="absolute inset-0 w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <p className="text-white/80 text-lg font-medium tracking-wide">{message}</p>
            </div>
        </LobbyScene>
    );
}
