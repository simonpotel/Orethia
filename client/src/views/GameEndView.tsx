import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Particles } from '@/components/ui/UIParticle';
import { DEFAULT_PROFILE_AVATAR, LOCAL_PROFILE_AVATAR_CATALOG } from '@/constants/avatars';
import type { LobbyPlayerInfo } from '@/network/client/messageTypes';

const AI_AVATAR = '/avatars/jarl.png';
const FALLBACK_AVATARS = LOCAL_PROFILE_AVATAR_CATALOG.map((avatar) => avatar.path);

const REASON_KEYS: Record<number, string> = {
    0: 'conquest',
    1: 'forfeit',
    2: 'last_standing',
};

function fallbackAvatarForPlayer(player: LobbyPlayerInfo): string {
    if (player.isAI) return AI_AVATAR;
    const source = `${player.id}:${player.pseudo}`;
    let hash = 0;
    for (let i = 0; i < source.length; i++) hash = ((hash << 5) - hash + source.charCodeAt(i)) | 0;
    return FALLBACK_AVATARS[Math.abs(hash) % FALLBACK_AVATARS.length] ?? DEFAULT_PROFILE_AVATAR;
}

function getAvatar(player: LobbyPlayerInfo | null): string {
    return player?.avatar || (player ? fallbackAvatarForPlayer(player) : DEFAULT_PROFILE_AVATAR);
}

export function GameEndView() {
    const { t } = useTranslation();
    const state = useGameState();
    const winnerId = state.winnerId;
    const selfPlayerId = state.multiplayer.selfPlayerId;
    const isWinner = winnerId !== null && winnerId === selfPlayerId;
    const reasonKey = REASON_KEYS[state.gameEndReason ?? -1] ?? 'unknown';
    const reasonLabel = t(`game_end.reasons.${reasonKey}`);

    const winner = useMemo(
        () => state.multiplayer.players.find((player) => player.id === winnerId) ?? null,
        [state.multiplayer.players, winnerId]
    );
    const players = useMemo(
        () => [...state.multiplayer.players].sort((a, b) => {
            if (a.id === winnerId) return -1;
            if (b.id === winnerId) return 1;
            return a.id - b.id;
        }),
        [state.multiplayer.players, winnerId]
    );

    const winnerName = winner?.pseudo || (winnerId ? `Player ${winnerId}` : 'Unknown');

    return (
        <div className="relative flex min-h-screen w-screen items-center justify-center overflow-hidden bg-[#080c0e] px-5 py-8 text-[#f4eef5]">
            <div className="absolute inset-0 bg-[url('/wallpaper_orethia_loading.webp')] bg-cover bg-center opacity-40" />
            <div className={`absolute inset-0 ${isWinner
                ? 'bg-[radial-gradient(circle_at_center,rgba(245,215,110,0.20),transparent_34%),linear-gradient(180deg,rgba(8,12,14,0.70),rgba(8,12,14,0.96))]'
                : 'bg-[radial-gradient(circle_at_center,rgba(217,72,72,0.18),transparent_34%),linear-gradient(180deg,rgba(8,12,14,0.72),rgba(8,12,14,0.96))]'
            }`} />
            <div className="absolute inset-0 opacity-45">
                <Particles theme={isWinner ? 'gold' : 'white'} density={65} />
            </div>

            <main className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">
                <div className={`font-cinzel text-[10px] font-black uppercase tracking-[0.55em] ${isWinner ? 'text-[#F5D76E]' : 'text-[#f87171]'}`}>
                    {reasonLabel}
                </div>

                <h1 className={`mt-4 font-cinzel text-5xl font-black uppercase tracking-[0.16em] sm:text-7xl ${isWinner ? 'text-[#F5D76E] [text-shadow:0_0_34px_rgba(245,215,110,0.46)]' : 'text-[#d94848] [text-shadow:0_0_34px_rgba(217,72,72,0.38)]'}`}>
                    {isWinner ? t('game_end.victory') : t('game_end.defeat')}
                </h1>

                <div className="relative mt-9 h-44 w-44 sm:h-56 sm:w-56">
                    <div className={`absolute inset-[-14%] rounded-full border ${isWinner ? 'border-[#F5D76E]/35 shadow-[0_0_90px_rgba(245,215,110,0.28)]' : 'border-[#d94848]/35 shadow-[0_0_90px_rgba(217,72,72,0.22)]'}`} />
                    <Avatar
                        src={getAvatar(winner)}
                        alt={winnerName}
                        shape="circle"
                        borderVariant="gold"
                        className="relative h-full w-full"
                    />
                </div>

                <div className="mt-7 max-w-full truncate font-cinzel text-3xl font-black uppercase tracking-[0.10em] text-[#f4eef5] sm:text-5xl">
                    {winnerName}
                </div>
                <div className="mt-2 text-[10px] font-black uppercase tracking-[0.34em] text-[#8b9ba0]">
                    {isWinner ? t('game_end.operation_concluded') : t('game_end.winner', { id: winnerId })}
                </div>

                {players.length > 0 && (
                    <div className="mt-10 flex max-w-full flex-wrap justify-center gap-3">
                        {players.map((player) => {
                            const playerWon = player.id === winnerId;
                            const isSelf = player.id === selfPlayerId;
                            return (
                                <div
                                    key={`${player.id}-${player.pseudo}`}
                                    className={`flex items-center gap-2 px-2 py-1.5 ${playerWon ? 'text-[#F5D76E]' : 'text-[#8b9ba0]'}`}
                                >
                                    <Avatar
                                        src={getAvatar(player)}
                                        alt={player.pseudo}
                                        borderVariant={playerWon ? 'gold' : 'none'}
                                        className="h-9 w-9"
                                    />
                                    <span className="max-w-[150px] truncate text-xs font-black uppercase tracking-[0.12em]">
                                        {player.pseudo}{isSelf ? ` · ${t('social.you')}` : ''}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}

                <Button
                    variant={isWinner ? 'gold' : 'simple'}
                    onClick={() => game.returnToLobby()}
                    className="mt-10 min-h-12 px-8 font-cinzel text-[11px] font-black uppercase tracking-[0.22em]"
                >
                    {t('game_end.deploy_to_base', t('game_end.back_to_lobby'))}
                </Button>
            </main>
        </div>
    );
}
