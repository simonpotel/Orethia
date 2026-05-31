import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NumInput } from '@/components/ui/NumInput';
import { NumberStepper } from '@/components/ui/NumberStepper';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { SocialPanel } from '@/components/social/SocialPanel';
import { useGameState } from '@/hooks/useGameState';
import { AI_DIFFICULTY_OPTIONS } from '@/constants/ai';
import { AIDifficulty, CUSTOM_ISLAND_MAX_COUNT, type AIDifficulty as AIDifficultyValue } from '@/network/client/messageTypes';
import { BIOMES, makeEvenBiomePercentages } from '@/constants/biomes';
import { BiomePercentSlider } from '@/components/lobby/BiomePercentSlider';
import { LobbyInvitePanel } from '@/components/lobby/LobbyInvitePanel';
import { MapSizePresetSelect, DEFAULT_MAP_SIZE_PRESET } from '@/components/lobby/MapSizePresetSelect';


const MIN_SATELLITE_ISLANDS = 0;
const DEFAULT_SATELLITE_ISLANDS = 3;

export function CustomLobbyPageView() {
    const { t } = useTranslation();
    const [joinCode, setJoinCode] = useState('');
    const [lobbyAction, setLobbyAction] = useState<'create' | 'join'>('create');
    const [isMobileSocialOpen, setIsMobileSocialOpen] = useState(false);
    const [seed, setSeed] = useState<number>(-1);
    const [radius, setRadius] = useState<number>(DEFAULT_MAP_SIZE_PRESET.radius);
    const [satelliteIslandCount, setSatelliteIslandCount] = useState<number>(DEFAULT_SATELLITE_ISLANDS);
    const [maxPlayers, setMaxPlayers] = useState<number>(4);
    const [aiCount, setAiCount] = useState<number>(0);
    const [aiDifficulty, setAiDifficulty] = useState<AIDifficultyValue>(AIDifficulty.HERSIR);
    const [biomePercentages, setBiomePercentages] = useState<number[]>(() => makeEvenBiomePercentages(BIOMES.length));


    const lobbyId = useGameState(s => s.multiplayer.lobbyId);
    const lobbyCode = useGameState(s => s.multiplayer.lobbyCode);
    const players = useGameState(s => s.multiplayer.players);
    const lobbyMaxPlayers = useGameState(s => s.multiplayer.maxPlayers) || 4;
    const lobbyJoinError = useGameState(s => s.multiplayer.lobbyJoinError);
    const status = useGameState(s => s.status);

    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const isHost = selfPlayerId === 1;
    const maxAiSlots = Math.max(0, maxPlayers - 1);
    const isCreatingRoom = status === AppStatus.WAITING_JOINT;
    const clampSatelliteIslandCount = (value: number) => Math.max(
        MIN_SATELLITE_ISLANDS,
        Math.min(CUSTOM_ISLAND_MAX_COUNT, Math.trunc(value) || MIN_SATELLITE_ISLANDS)
    );
    const clampMaxPlayers = (value: number) => Math.max(1, Math.min(10, Math.trunc(value) || 1));
    const clampAiCount = (value: number, slotLimit = maxAiSlots) => Math.max(0, Math.min(slotLimit, Math.trunc(value) || 0));

    const handleMaxPlayersChange = (value: number) => {
        const nextMaxPlayers = clampMaxPlayers(value);
        setMaxPlayers(nextMaxPlayers);
        setAiCount(current => clampAiCount(current, Math.max(0, nextMaxPlayers - 1)));
    };

    const handleAiCountChange = (value: number) => {
        setAiCount(clampAiCount(value));
    };

    const handleCreate = () => {
        game.createLobby(seed, radius, satelliteIslandCount, maxPlayers, true, Math.min(aiCount, maxAiSlots), aiDifficulty, biomePercentages);
    };

    const handleJoin = () => {
        if (!joinCode.trim()) return;
        game.joinLobbyByCode(joinCode.trim());
    };

    const inputClass = "w-full h-12 bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors rounded-sm";
    const fieldClass = "flex min-w-0 flex-col justify-end";
    const labelClass = "block min-h-[24px] text-[#8c8577] text-[10px] font-cinzel mb-1 tracking-widest uppercase leading-tight";
    return (
        <div className="flex-1 min-h-0 w-full h-auto lg:h-full flex flex-col lg:flex-row gap-4 lg:gap-6 xl:gap-8 overflow-visible">
            {/* Left: Social sidebar for invitations */}
            <aside className="relative z-30 h-auto w-full lg:h-full lg:w-[340px] lg:shrink-0">
                <div className="h-auto w-full lg:h-full lg:w-[340px]">
                    <SocialPanel
                        variant="sidebar"
                        className="h-auto lg:h-full lg:min-h-0 border-none shadow-none"
                        isMobileCollapsed={!isMobileSocialOpen}
                        onMobileToggle={() => setIsMobileSocialOpen((value) => !value)}
                    />
                </div>
            </aside>

            {/* Middle: Creation and Join or Active Lobby */}
            <section className="min-h-0 flex-1 flex flex-col items-center justify-center overflow-visible">
                {lobbyId !== null ? (
                    <div className="mx-auto flex w-full max-w-[1080px] flex-col bg-[#1a1814]/60 border border-[#cba85d]/30 p-4 sm:p-5 lg:p-6 xl:p-8 backdrop-blur-md relative overflow-visible text-center">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#cba85d] to-transparent" />

                        <div className="mb-4 sm:mb-5 lg:mb-6">
                            <h2 className="font-cinzel text-2xl sm:text-3xl text-[#cba85d] font-bold tracking-[0.16em] sm:tracking-[0.24em] uppercase">
                                {t('custom_lobby.room_ready')}
                            </h2>
                            <p className="mt-2 text-[#8c8577] font-lato text-sm">
                                {t('custom_lobby.room_ready_desc')}
                            </p>
                        </div>

                        <div className="grid w-full gap-4 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] lg:gap-6">
                            <div className="bg-black/40 border border-[#3a352a] p-4 sm:p-5 lg:p-6 rounded-sm flex flex-col items-center justify-center">
                                <label className="block text-[#8c8577] text-[10px] font-cinzel mb-3 tracking-[0.2em] uppercase">
                                    {t('custom_lobby.room_entry_code')}
                                </label>
                                <div className="flex flex-col items-center gap-3">
                                    <div className="text-4xl sm:text-5xl lg:text-[3.6rem] font-cinzel text-white tracking-[0.18em] sm:tracking-[0.2em] font-bold select-all cursor-pointer hover:text-[#cba85d] transition-colors">
                                        {lobbyCode || '......'}
                                    </div>
                                    {lobbyCode && (
                                        <Button
                                            variant="simple"
                                            onClick={() => {
                                                const link = `${window.location.origin}/join/${lobbyCode}`;
                                                navigator.clipboard.writeText(link);
                                                alert(t('custom_lobby.invite_copied'));
                                            }}
                                            className="text-[10px] font-cinzel text-[#cba85d] hover:text-white transition-colors tracking-widest uppercase border-b border-[#cba85d]/30 pb-0.5"
                                        >
                                            {t('custom_lobby.copy_invite_link')}
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <div className="bg-black/20 border border-[#3a352a]/70 p-4 sm:p-5 lg:p-6 rounded-sm flex flex-col min-h-0">
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#3a352a]" />
                                    <h3 className="font-cinzel text-xs text-[#8c8577] tracking-[0.2em] uppercase">
                                        {t('custom_lobby.participants', { count: players.length })}
                                    </h3>
                                    <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#3a352a]" />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                    {players.map(p => (
                                        <div key={p.id} className="bg-[#2a2620]/40 border border-[#3a352a] px-3 py-3 rounded-sm flex items-center gap-3 min-h-[72px] animate-in fade-in slide-in-from-bottom-2 duration-500">
                                            <div className="w-8 h-8 rounded-sm bg-[#cba85d]/10 border border-[#cba85d]/30 flex items-center justify-center text-[#cba85d] font-cinzel text-xs font-bold shrink-0">
                                                {p.pseudo.slice(0, 2).toUpperCase()}
                                            </div>
                                            <div className="min-w-0 text-left">
                                                <div className="truncate text-[#e0dcd0] font-bold text-sm leading-tight">{p.pseudo}</div>
                                                <div className="text-[#8c8577] text-[9px] font-cinzel tracking-wider">
                                                    {p.isAI ? t('custom_lobby.ai') : (p.id === 1 ? t('custom_lobby.host') : t('custom_lobby.player_number', { id: p.id }))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {Array.from({ length: Math.max(0, lobbyMaxPlayers - players.length) }).map((_, i) => (
                                        <div key={`empty-${i}`} className="border border-[#3a352a]/30 border-dashed px-3 py-3 rounded-sm flex items-center gap-3 min-h-[72px] opacity-40">
                                            <div className="w-8 h-8 rounded-sm border border-[#3a352a] flex items-center justify-center text-[#3a352a] font-cinzel text-xs shrink-0">
                                                ?
                                            </div>
                                            <div className="min-w-0 text-left">
                                                <div className="truncate text-[#3a352a] font-bold text-sm leading-tight italic">
                                                    {t('custom_lobby.waiting')}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {isHost && lobbyCode && (
                            <LobbyInvitePanel lobbyId={lobbyId} lobbyCode={lobbyCode} />
                        )}

                        <div className="mt-4 sm:mt-5 lg:mt-6 flex flex-col items-center gap-3 lg:gap-4">
                            {isHost ? (
                                <>
                                    <div className="flex items-center gap-4 px-5 py-3 border border-[#3a352a] bg-white/5 rounded-full">
                                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                        <span className="text-[#e0dcd0] font-cinzel text-xs tracking-widest">{t('custom_lobby.you_are_host')}</span>
                                    </div>

                                    <p className="text-[#8c8577] text-xs font-lato italic max-w-sm">
                                        {t('custom_lobby.host_hint')}
                                    </p>

                                    <Button
                                        onClick={() => game.startLobby()}
                                        variant="gold"
                                        className="px-10 sm:px-12 py-3 lg:py-4 bg-[#cba85d] text-black font-bold hover:scale-105 transition-transform"
                                        disabled={players.length < 2}
                                    >
                                        {t('custom_lobby.start_game')}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-4 px-5 py-3 border border-[#3a352a] bg-white/5 rounded-full">
                                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                                        <span className="text-[#e0dcd0] font-cinzel text-xs tracking-widest">{t('custom_lobby.waiting_for_host')}</span>
                                    </div>
                                    <p className="text-[#8c8577] text-xs font-lato italic max-w-sm">
                                        {t('custom_lobby.waiting_for_host_hint')}
                                    </p>
                                </>
                            )}

                            <Button
                                onClick={() => game.leaveLobby()}
                                variant="simple"
                                className="border-rose-900/50 text-rose-400 hover:bg-rose-900/20 px-8"
                            >
                                {t('custom_lobby.leave_expedition')}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex w-full max-w-[1040px] flex-col bg-[#1a1814]/40 border border-[#3a352a]/50 p-6 sm:p-7 lg:p-8 backdrop-blur-sm relative overflow-visible md:min-h-[min(650px,calc(100vh-12rem))]">
                        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#cba85d]/30 to-transparent" />

                        <h2 className="text-center font-cinzel text-xl text-[#cba85d] font-bold tracking-[0.18em] mb-6">{t('custom_lobby.title')}</h2>

                        <div className="mx-auto mb-6 grid w-full max-w-[580px] grid-cols-2 gap-1 border border-[#3a352a] bg-[#0a0908]/70 p-1">
                            <button
                                type="button"
                                aria-pressed={lobbyAction === 'create'}
                                onClick={() => setLobbyAction('create')}
                                className={`min-h-10 px-3 py-2 text-center font-cinzel text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${lobbyAction === 'create'
                                    ? 'bg-[#cba85d] text-black'
                                    : 'text-[#8c8577] hover:bg-white/5 hover:text-[#e0dcd0]'
                                    }`}
                            >
                                {t('custom_lobby.host_game')}
                            </button>
                            <button
                                type="button"
                                aria-pressed={lobbyAction === 'join'}
                                onClick={() => setLobbyAction('join')}
                                className={`min-h-10 px-3 py-2 text-center font-cinzel text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${lobbyAction === 'join'
                                    ? 'bg-[#cba85d] text-black'
                                    : 'text-[#8c8577] hover:bg-white/5 hover:text-[#e0dcd0]'
                                    }`}
                            >
                                {t('custom_lobby.join_by_code')}
                            </button>
                        </div>

                        {lobbyAction === 'create' ? (
                            <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col space-y-5">
                                <h3 className="text-center font-cinzel text-xs text-white/90 tracking-[0.15em] border-b border-[#3a352a] pb-2">{t('custom_lobby.host_game')}</h3>

                                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3 xl:grid-cols-12">
                                    <div className={`${fieldClass} md:col-span-3 xl:col-span-12`}>
                                        <label className={labelClass}>{t('custom_lobby.map_size')}</label>
                                        <MapSizePresetSelect value={radius} onChange={setRadius} />
                                    </div>
                                    <div className={`${fieldClass} xl:col-span-4`}>
                                        <label className={labelClass}>{t('custom_lobby.seed')}</label>
                                        <NumInput value={seed} onChange={v => setSeed(Math.trunc(v) || -1)} className={inputClass} />
                                    </div>
                                    <div className={`${fieldClass} xl:col-span-4`}>
                                        <label className={labelClass}>{t('custom_lobby.small_islands')}</label>
                                        <NumberStepper
                                            value={satelliteIslandCount}
                                            onChange={v => setSatelliteIslandCount(clampSatelliteIslandCount(v))}
                                            min={MIN_SATELLITE_ISLANDS}
                                            max={CUSTOM_ISLAND_MAX_COUNT}
                                            label={t('custom_lobby.small_islands')}
                                        />
                                    </div>
                                    <div className={`${fieldClass} xl:col-span-4`}>
                                        <label className={labelClass}>{t('custom_lobby.max_players')}</label>
                                        <NumberStepper
                                            value={maxPlayers}
                                            onChange={handleMaxPlayersChange}
                                            min={1}
                                            max={10}
                                            label={t('custom_lobby.max_players')}
                                        />
                                    </div>
                                    <div className={`${fieldClass} xl:col-span-4`}>
                                        <label className={labelClass}>{t('custom_lobby.ai_players')}</label>
                                        <NumberStepper
                                            value={aiCount}
                                            onChange={handleAiCountChange}
                                            min={0}
                                            max={maxAiSlots}
                                            label={t('custom_lobby.ai_players')}
                                        />
                                    </div>
                                    <div className={`${fieldClass} md:col-span-2 xl:col-span-8 ${aiCount === 0 ? 'opacity-45 grayscale' : ''}`}>
                                        <label className={labelClass}>{t('custom_lobby.ai_difficulty')}</label>
                                        <select
                                            className={`${inputClass} ${aiCount === 0 ? 'cursor-not-allowed text-[#8c8577]' : ''}`}
                                            value={aiDifficulty}
                                            disabled={aiCount === 0}
                                            onChange={e => setAiDifficulty((parseInt(e.target.value) || AIDifficulty.HERSIR) as AIDifficultyValue)}
                                        >
                                            {AI_DIFFICULTY_OPTIONS.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.name} - {t(`ai.${option.name.toLowerCase()}_title`)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="md:col-span-3 xl:col-span-12">
                                        <div className="flex justify-between items-end mb-1">
                                            <label className={labelClass + " mb-0"}>{t('custom_lobby.biomes')}</label>
                                            <span className="text-[#cba85d] text-xs font-lato">{t('custom_lobby.type_count', { count: BIOMES.length })}</span>
                                        </div>
                                        <BiomePercentSlider
                                            biomes={BIOMES}
                                            percentages={biomePercentages}
                                            onChange={setBiomePercentages}
                                        />
                                    </div>

                                    <div className="flex justify-center md:col-span-3 xl:col-span-12">
                                        <Button onClick={handleCreate} variant="simple" size="md" className="w-full max-w-[280px]" disabled={isCreatingRoom}>
                                            {isCreatingRoom ? t('custom_lobby.creating_room') : t('custom_lobby.create_private_room')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col space-y-5 text-center">
                                <h3 className="text-center font-cinzel text-xs text-white/90 tracking-[0.15em] border-b border-[#3a352a] pb-2">{t('custom_lobby.join_by_code')}</h3>

                                <div className="mx-auto w-full max-w-xl space-y-4 pt-1">
                                    <div className="mx-auto max-w-md space-y-4">
                                        <p className="text-[#8c8577] text-xs font-lato leading-relaxed text-center">
                                            {t('custom_lobby.join_by_code_desc')}
                                        </p>
                                        <Input
                                            className="w-full bg-[#0a0908] border border-[#3a352a] text-[#cba85d] text-lg sm:text-xl font-cinzel text-center tracking-[0.28em] sm:tracking-[0.38em] px-3 py-3 focus:outline-none focus:border-[#cba85d] transition-all uppercase placeholder:text-[#3a352a] placeholder:tracking-normal"
                                            placeholder={t('custom_lobby.enter_code')}
                                            value={joinCode}
                                            maxLength={6}
                                            onChange={e => setJoinCode(e.target.value.toUpperCase())}
                                        />
                                        <Button onClick={handleJoin} variant="simple" size="md" className="mx-auto w-full max-w-[240px]">
                                            {t('custom_lobby.connect_to_room')}
                                        </Button>
                                        {lobbyJoinError && (
                                            <p className="text-xs font-lato text-rose-400">
                                                {lobbyJoinError}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="mx-auto max-w-md p-3 bg-orange-900/10 border border-orange-900/20 rounded-sm">
                                    <h4 className="font-cinzel text-[10px] text-orange-400 tracking-widest uppercase mb-1">{t('custom_lobby.pro_tip')}</h4>
                                    <p className="text-[11px] text-[#8c8577] font-lato italic">
                                        {t('custom_lobby.pro_tip_desc')}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

            </section>
        </div>
    );
}
