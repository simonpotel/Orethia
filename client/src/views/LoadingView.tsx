import { LobbyScene } from '@/components/lobby/LobbyScene';

export function LoadingView({ message = "Loading..." }: { message?: string }) {
    return (
        <LobbyScene>
            <div className="flex flex-col items-center gap-6">
                <div className="relative">
                    <div className="w-12 h-12 border-4 border-[#F5D76E]/30 rounded-full" />
                    <div className="absolute inset-0 w-12 h-12 border-4 border-[#F5D76E] border-t-transparent rounded-full animate-spin" />
                </div>
                <p className="text-[#f4eef5]/80 text-lg font-medium tracking-[0.3em] uppercase">{message}</p>
            </div>
        </LobbyScene>
    );
}
