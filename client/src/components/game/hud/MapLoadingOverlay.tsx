import { useGameState } from '@/hooks/useGameState';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { DEFAULT_PROFILE_AVATAR, LOCAL_PROFILE_AVATAR_CATALOG } from '@/constants/avatars';
import type { LobbyPlayerInfo } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';

const AI_AVATAR = '/avatars/jarl.png';
const FALLBACK_AVATARS = LOCAL_PROFILE_AVATAR_CATALOG.map((avatar) => avatar.path);
const FADE_MS = 800;

function fallbackAvatarForPlayer(player: LobbyPlayerInfo): string {
    if (player.isAI) return AI_AVATAR;

    const source = `${player.id}:${player.pseudo}`;
    let hash = 0;
    for (let i = 0; i < source.length; i++) {
        hash = ((hash << 5) - hash + source.charCodeAt(i)) | 0;
    }
    return FALLBACK_AVATARS[Math.abs(hash) % FALLBACK_AVATARS.length] ?? DEFAULT_PROFILE_AVATAR;
}

function avatarForPlayer(player: LobbyPlayerInfo, selfPlayerId: number | null, userAvatar: string | null | undefined): string {
    if (player.id === selfPlayerId && userAvatar) return userAvatar;
    return player.avatar || fallbackAvatarForPlayer(player);
}

function MatchPlayerCard({
    player,
    avatar,
    index,
    variant,
    ranked,
    playerCount,
}: {
    player: LobbyPlayerInfo;
    avatar: string;
    index: number;
    variant: 'duel' | 'grid';
    ranked: boolean;
    playerCount: number;
}) {
    const isDuel = variant === 'duel';
    const isLargeParty = !isDuel && playerCount <= 4;
    const isCompactParty = !isDuel && playerCount >= 7;
    const ringClass = ranked
        ? 'border-[#60a5fa]/25 shadow-[0_0_60px_rgba(96,165,250,0.22)]'
        : 'border-[#F5D76E]/20 shadow-[0_0_55px_rgba(245,215,110,0.16)]';
    const glowClass = ranked ? 'bg-[rgba(96,165,250,0.12)]' : 'bg-[#F5D76E]/10';
    const statusClass = ranked ? 'text-[#60a5fa]' : 'text-[#F5D76E]';
    const cardWidthClass = isDuel
        ? 'w-[min(36vw,420px)] max-w-[42vw]'
        : isLargeParty
            ? 'w-[min(28vw,280px)] min-w-[180px]'
            : isCompactParty
                ? 'w-[min(20vw,190px)] min-w-[135px]'
                : 'w-[min(23vw,230px)] min-w-[155px]';
    const avatarSizeClass = isDuel
        ? 'h-40 w-40 sm:h-52 sm:w-52 lg:h-64 lg:w-64'
        : isLargeParty
            ? 'h-32 w-32 sm:h-44 sm:w-44 lg:h-52 lg:w-52'
            : isCompactParty
                ? 'h-24 w-24 sm:h-28 sm:w-28 lg:h-32 lg:w-32'
                : 'h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40';
    const nameSizeClass = isDuel
        ? 'text-2xl sm:text-4xl'
        : isLargeParty
            ? 'text-xl sm:text-3xl'
            : isCompactParty
                ? 'text-base sm:text-xl'
                : 'text-lg sm:text-2xl';

    return (
        <div
            className={`match-loading-player relative flex flex-col items-center text-center ${cardWidthClass}`}
            style={{ animationDelay: `${index * 120}ms` }}
        >
            <div className={`relative ${avatarSizeClass}`}>
                <div className={`absolute inset-[-10%] rounded-full border ${ringClass}`} />
                <div className={`match-loading-avatar-glow absolute inset-[-4%] rounded-full ${glowClass} blur-xl`} />
                <Avatar
                    src={avatar}
                    alt={player.pseudo}
                    shape="circle"
                    borderVariant="gold"
                    className="relative h-full w-full"
                />
            </div>

            <div className="mt-5 max-w-full">
                <div className={`${nameSizeClass} truncate font-black uppercase tracking-[0.08em] text-[#f4eef5] [text-shadow:0_8px_28px_rgba(0,0,0,0.75)]`}>
                    {player.pseudo}
                </div>
                <div className={`mt-2 text-[10px] font-black uppercase tracking-[0.28em] ${statusClass}`}>
                    {player.isAI ? 'AI' : `P${player.id}`}
                </div>
            </div>
        </div>
    );
}

// Progress displayed while tiles stream and troop models preload.
export function MapLoadingOverlay() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const totalTiles = useGameState((s) => s.mapLoad.totalTiles);
    const tilesReceived = useGameState((s) => s.map.tiles.length);
    const troopModelsReady = useGameState((s) => s.mapLoad.troopModelsReady);
    const showWorldLoading = useGameState((s) => s.showWorldLoading);
    const awaitingServerStart = useGameState((s) => s.mapLoad.awaitingServerStart);
    const localReadySent = useGameState((s) => s.mapLoad.localReadySent);
    const lobbyPlayers = useGameState((s) => s.multiplayer.players);
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const matchType = useGameState((s) => s.multiplayer.matchType);

    const tilesReady = totalTiles > 0 && tilesReceived >= totalTiles;
    const fullyReady = tilesReady && troopModelsReady;
    const [phase, setPhase] = useState<'hidden' | 'visible' | 'fading'>(() => showWorldLoading ? 'visible' : 'hidden');

    useEffect(() => {
        if (!showWorldLoading) {
            if (phase === 'hidden') return;
            setPhase('fading');
            const hideTimer = window.setTimeout(() => {
                setPhase('hidden');
            }, FADE_MS);
            return () => window.clearTimeout(hideTimer);
        }

        if (!fullyReady) {
            setPhase('visible');
            return;
        }

        setPhase('visible');
        game.confirmGameLoaded();

        return undefined;
    }, [fullyReady, phase, showWorldLoading]);

    if (phase === 'hidden') return null;

    const tilePct = totalTiles > 0 ? Math.min(100, Math.round((tilesReceived / totalTiles) * 100)) : 0;
    const overallPct = Math.round(tilePct * 0.85 + (troopModelsReady ? 15 : 0));
    const label = !tilesReady
        ? t('hud.streaming_terrain', 'streaming terrain')
        : !troopModelsReady
            ? t('hud.preloading_units', 'preloading units')
            : localReadySent && awaitingServerStart
                ? t('hud.waiting_players_ready', 'waiting for players')
                : t('hud.training_ready', 'ready');
    const players: LobbyPlayerInfo[] = lobbyPlayers.length > 0 ? lobbyPlayers : [{
        id: selfPlayerId ?? 1,
        pseudo: user?.pseudo ?? t('hud.commander', 'Commander {{id}}', { id: selfPlayerId ?? 1 }),
        avatar: user?.avatar ?? DEFAULT_PROFILE_AVATAR,
        isAI: false,
    }];
    const isDuel = players.length === 2;
    const isRanked = matchType === 'ranked';
    const modeLabel = isRanked
        ? t('hud.ranked_match', 'ranked match')
        : t('hud.casual_match', 'casual match');

    return (
        <div
            className={`fixed inset-0 z-[3000] overflow-hidden bg-[#080c0e] pointer-events-auto transition-opacity duration-[800ms] ease-out ${phase === 'fading' ? 'opacity-0' : 'opacity-100'}`}
        >
            <div className="absolute inset-0 bg-[url('/wallpaper_orethia_loading.webp')] bg-cover bg-center opacity-70" />
            <div className={isRanked
                ? "absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(96,165,250,0.18),transparent_34%),linear-gradient(90deg,rgba(8,12,14,0.94),rgba(8,12,14,0.56)_45%,rgba(8,12,14,0.94))]"
                : "absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,215,110,0.14),transparent_32%),linear-gradient(90deg,rgba(8,12,14,0.92),rgba(8,12,14,0.52)_45%,rgba(8,12,14,0.92))]"
            } />
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#080c0e] to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080c0e] to-transparent" />

            <div className="relative z-10 flex h-full min-h-0 flex-col px-5 py-6 sm:px-8 sm:py-8">
                <div className="text-center">
                    <div className={`text-[10px] font-black uppercase tracking-[0.5em] ${isRanked ? 'text-[#60a5fa] [text-shadow:0_0_18px_rgba(96,165,250,0.65)]' : 'text-[#F5D76E] [text-shadow:0_0_18px_rgba(245,215,110,0.5)]'}`}>
                        {modeLabel}
                    </div>
                    <div className="mt-2 text-[9px] font-black uppercase tracking-[0.34em] text-[#f4eef5]/70">
                        {t('hud.loading_match', 'loading match')}
                    </div>
                </div>

                <div className="flex min-h-0 flex-1 items-center justify-center">
                    {isDuel ? (
                        <div className="grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-8">
                            <div className="flex justify-center">
                                <MatchPlayerCard
                                    player={players[0]}
                                    avatar={avatarForPlayer(players[0], selfPlayerId, user?.avatar)}
                                    index={0}
                                    variant="duel"
                                    ranked={isRanked}
                                    playerCount={players.length}
                                />
                            </div>
                            <div className={`px-1 text-xl font-black uppercase tracking-[0.18em] sm:text-4xl ${isRanked ? 'text-[#60a5fa] [text-shadow:0_0_28px_rgba(96,165,250,0.55)]' : 'text-[#F5D76E] [text-shadow:0_0_28px_rgba(245,215,110,0.5)]'}`}>
                                VS
                            </div>
                            <div className="flex justify-center">
                                <MatchPlayerCard
                                    player={players[1]}
                                    avatar={avatarForPlayer(players[1], selfPlayerId, user?.avatar)}
                                    index={1}
                                    variant="duel"
                                    ranked={isRanked}
                                    playerCount={players.length}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="flex w-full max-w-[min(94vw,1180px)] flex-wrap items-center justify-center gap-x-6 gap-y-7 sm:gap-x-10 sm:gap-y-8 lg:gap-x-12">
                            {players.map((player, index) => (
                                <MatchPlayerCard
                                    key={`${player.id}-${player.pseudo}`}
                                    player={player}
                                    avatar={avatarForPlayer(player, selfPlayerId, user?.avatar)}
                                    index={index}
                                    variant="grid"
                                    ranked={isRanked}
                                    playerCount={players.length}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <div className="mx-auto w-full max-w-xl pb-1 text-center">
                    <div className="mb-3 flex items-center justify-center gap-3">
                        <div className="text-2xl font-black tabular-nums text-[#f4eef5]">{overallPct}%</div>
                        <div className="text-[10px] font-black uppercase tracking-[0.28em] text-[#8b9ba0]">{label}</div>
                    </div>
                    <div className={`h-2 w-full overflow-hidden rounded-full border bg-[#0d1417]/80 shadow-[0_0_28px_rgba(0,0,0,0.42)] ${isRanked ? 'border-[#60a5fa]/25' : 'border-[#F5D76E]/20'}`}>
                        <div
                            className={`match-loading-progress h-full transition-[width] duration-150 ${isRanked ? 'bg-gradient-to-r from-[#60a5fa] via-[#93c5fd] to-[#F5D76E]' : 'bg-gradient-to-r from-[#F5D76E] via-[#fbbf24] to-[#60a5fa]'}`}
                            style={{ width: `${overallPct}%` }}
                        />
                    </div>
                    <div className="mt-3 text-[9px] uppercase tracking-[0.22em] text-[#8b9ba0]">
                        {totalTiles > 0
                            ? t('hud.tiles_loaded', 'tiles {{received}}/{{total}}', { received: tilesReceived, total: totalTiles })
                            : t('hud.preparing_players', 'preparing players')}
                    </div>
                </div>
            </div>
        </div>
    );
}
