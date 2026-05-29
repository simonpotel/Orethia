import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NumInput } from '@/components/ui/NumInput';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { SocialPanel } from '@/components/social/SocialPanel';
import { useGameState } from '@/hooks/useGameState';
import { AI_DIFFICULTY_OPTIONS } from '@/constants/ai';
import { AIDifficulty, CUSTOM_ISLAND_MAX_COUNT, type AIDifficulty as AIDifficultyValue } from '@/network/client/messageTypes';
import { BIOMES, makeEvenBiomePercentages } from '@/constants/biomes';
import { BiomePercentSlider } from '@/components/lobby/BiomePercentSlider';
import { MapSizePresetSelect, MAP_SIZE_PRESETS } from '@/components/lobby/MapSizePresetSelect';


interface CustomLobbyPageViewProps {
    onOpenPlay: () => void;
}

const MIN_SATELLITE_ISLANDS = 0;
const DEFAULT_SATELLITE_ISLANDS = 3;

export function CustomLobbyPageView({ onOpenPlay }: CustomLobbyPageViewProps) {
    const { t } = useTranslation();
    const [joinCode, setJoinCode] = useState('');
    const [seed, setSeed] = useState<number>(-1);
    const [radius, setRadius] = useState<number>(MAP_SIZE_PRESETS[0].radius);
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

    const handleCreate = () => {
        game.createLobby(seed, radius, satelliteIslandCount, maxPlayers, true, Math.min(aiCount, maxAiSlots), aiDifficulty, biomePercentages);
    };

    const handleJoin = () => {
        if (!joinCode.trim()) return;
        game.joinLobbyByCode(joinCode.trim());
    };

    const inputClass = "w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors rounded-sm";
    const labelClass = "block text-[#8c8577] text-[10px] font-cinzel mb-1 tracking-widest uppercase";

    return (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 lg:gap-8 min-h-0">
            {/* Left: Social sidebar for invitations */}
            <aside className="w-full lg:w-[340px] flex flex-col h-auto lg:h-full z-30">
                <div className="flex-1 bg-[#1a1814]/80 border border-[#3a352a] backdrop-blur-md overflow-hidden relative group">
                    <SocialPanel variant="sidebar" className="h-full border-none shadow-none" />
                </div>
            </aside>

            {/* Middle: Creation and Join or Active Lobby */}
            <section className="flex-1 flex flex-col gap-6 overflow-y-auto pr-2">
                {lobbyId !== null ? (
                    <div className="bg-[#1a1814]/60 border border-[#cba85d]/30 p-8 lg:p-12 backdrop-blur-md relative overflow-hidden flex flex-col items-center text-center">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#cba85d] to-transparent" />

                        <div className="mb-8">
                            <h2 className="font-cinzel text-3xl text-[#cba85d] font-bold tracking-[0.3em] mb-2 uppercase">{t('custom_lobby.room_ready')}</h2>
                            <p className="text-[#8c8577] font-lato text-sm">{t('custom_lobby.room_ready_desc')}</p>
                        </div>

                        <div className="bg-black/40 border border-[#3a352a] p-8 rounded-sm mb-10 w-full max-w-md">
                            <label className="block text-[#8c8577] text-[10px] font-cinzel mb-4 tracking-[0.2em] uppercase">{t('custom_lobby.room_entry_code')}</label>
                            <div className="flex flex-col items-center gap-3">
                                <div className="text-6xl font-cinzel text-white tracking-[0.2em] font-bold select-all cursor-pointer hover:text-[#cba85d] transition-colors">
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

                        <div className="w-full max-w-2xl mb-10">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#3a352a]" />
                                <h3 className="font-cinzel text-xs text-[#8c8577] tracking-[0.2em] uppercase">
                                    {t('custom_lobby.participants', { count: players.length })}
                                </h3>
                                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#3a352a]" />
                            </div>

                            <div className="flex flex-wrap justify-center gap-4">
                                {players.map(p => (
                                    <div key={p.id} className="bg-[#2a2620]/40 border border-[#3a352a] px-4 py-3 rounded-sm flex items-center gap-3 min-w-[160px] animate-in fade-in slide-in-from-bottom-2 duration-500">
                                        <div className="w-8 h-8 rounded-sm bg-[#cba85d]/10 border border-[#cba85d]/30 flex items-center justify-center text-[#cba85d] font-cinzel text-xs font-bold">
                                            {p.pseudo.slice(0, 2).toUpperCase()}
                                        </div>
                                        <div className="text-left">
                                            <div className="text-[#e0dcd0] font-bold text-sm leading-tight">{p.pseudo}</div>
                                            <div className="text-[#8c8577] text-[9px] font-cinzel tracking-wider">
                                                {p.isAI ? t('custom_lobby.ai') : (p.id === 1 ? t('custom_lobby.host') : t('custom_lobby.player_number', { id: p.id }))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {Array.from({ length: Math.max(0, lobbyMaxPlayers - players.length) }).map((_, i) => (
                                    <div key={`empty-${i}`} className="border border-[#3a352a]/30 border-dashed px-4 py-3 rounded-sm flex items-center gap-3 min-w-[160px] opacity-40">
                                        <div className="w-8 h-8 rounded-sm border border-[#3a352a] flex items-center justify-center text-[#3a352a] font-cinzel text-xs">
                                            ?
                                        </div>
                                        <div className="text-left">
                                            <div className="text-[#3a352a] font-bold text-sm leading-tight italic">{t('custom_lobby.waiting')}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col items-center gap-4">
                            {isHost ? (
                                <>
                                    <div className="flex items-center gap-4 px-6 py-3 border border-[#3a352a] bg-white/5 rounded-full">
                                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                        <span className="text-[#e0dcd0] font-cinzel text-xs tracking-widest">{t('custom_lobby.you_are_host')}</span>
                                    </div>

                                    <p className="text-[#8c8577] text-xs font-lato italic max-w-sm mt-4">
                                        {t('custom_lobby.host_hint')}
                                    </p>

                                    <Button
                                        onClick={() => game.startLobby()}
                                        variant="gold"
                                        className="mt-4 px-12 py-4 bg-[#cba85d] text-black font-bold hover:scale-105 transition-transform"
                                        disabled={players.length < 2}
                                    >
                                        {t('custom_lobby.start_game')}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-4 px-6 py-3 border border-[#3a352a] bg-white/5 rounded-full">
                                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                                        <span className="text-[#e0dcd0] font-cinzel text-xs tracking-widest">{t('custom_lobby.waiting_for_host')}</span>
                                    </div>
                                    <p className="text-[#8c8577] text-xs font-lato italic max-w-sm mt-4">
                                        {t('custom_lobby.waiting_for_host_hint')}
                                    </p>
                                </>
                            )}

                            <Button
                                onClick={() => game.leaveLobby()}
                                variant="simple"
                                className="mt-2 border-rose-900/50 text-rose-400 hover:bg-rose-900/20 px-8"
                            >
                                {t('custom_lobby.leave_expedition')}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="bg-[#1a1814]/40 border border-[#3a352a]/50 p-6 lg:p-8 backdrop-blur-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#cba85d]/30 to-transparent" />

                        <h2 className="font-cinzel text-xl text-[#cba85d] font-bold tracking-[0.2em] mb-6">{t('custom_lobby.title')}</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* CREATE SECTION */}
                            <div className="space-y-6">
                                <h3 className="font-cinzel text-xs text-white/90 tracking-[0.15em] border-b border-[#3a352a] pb-2">{t('custom_lobby.host_game')}</h3>

                                <div className="space-y-4">
                                    <div>
                                        <label className={labelClass}>{t('custom_lobby.seed')}</label>
                                        <NumInput value={seed} onChange={v => setSeed(Math.trunc(v) || -1)} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>{t('custom_lobby.map_size')}</label>
                                        <MapSizePresetSelect value={radius} onChange={setRadius} />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelClass}>{t('custom_lobby.max_players')}</label>
                                            <NumInput value={maxPlayers} min={1} max={10} onChange={v => setMaxPlayers(Math.trunc(v) || 4)} className={inputClass} />
                                        </div>
                                        <div>
                                            <label className={labelClass}>{t('custom_lobby.ai_players')}</label>
                                            <NumInput value={aiCount} min={0} max={maxAiSlots} onChange={v => setAiCount(Math.max(0, Math.min(maxAiSlots, Math.trunc(v) || 0)))} className={inputClass} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClass}>{t('custom_lobby.small_islands')}</label>
                                        <NumInput
                                            value={satelliteIslandCount}
                                            min={MIN_SATELLITE_ISLANDS}
                                            max={CUSTOM_ISLAND_MAX_COUNT}
                                            onChange={v => setSatelliteIslandCount(clampSatelliteIslandCount(v))}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClass}>{t('custom_lobby.ai_difficulty')}</label>
                                        <select
                                            className={inputClass}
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
                                    <div>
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

                                    <Button onClick={handleCreate} variant="simple" size="md" className="mt-2 w-full max-w-[280px]" disabled={isCreatingRoom}>
                                        {isCreatingRoom ? t('custom_lobby.creating_room') : t('custom_lobby.create_private_room')}
                                    </Button>
                                    {lobbyJoinError && (
                                        <p className="text-xs font-lato text-rose-400">
                                            {lobbyJoinError}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* JOIN SECTION */}
                            <div className="space-y-6">
                                <h3 className="font-cinzel text-xs text-white/90 tracking-[0.15em] border-b border-[#3a352a] pb-2">{t('custom_lobby.join_by_code')}</h3>

                                <div className="space-y-4 pt-2">
                                    <p className="text-[#8c8577] text-xs font-lato leading-relaxed">
                                        {t('custom_lobby.join_by_code_desc')}
                                    </p>
                                    <Input
                                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#cba85d] text-lg sm:text-xl font-cinzel text-center tracking-[0.28em] sm:tracking-[0.38em] px-3 py-3 focus:outline-none focus:border-[#cba85d] transition-all uppercase placeholder:text-[#3a352a] placeholder:tracking-normal"
                                        placeholder={t('custom_lobby.enter_code')}
                                        value={joinCode}
                                        maxLength={6}
                                        onChange={e => setJoinCode(e.target.value.toUpperCase())}
                                    />
                                    <Button onClick={handleJoin} variant="simple" size="md" className="w-full max-w-[240px]">
                                        {t('custom_lobby.connect_to_room')}
                                    </Button>
                                </div>

                                <div className="mt-12 p-4 bg-orange-900/10 border border-orange-900/20 rounded-sm">
                                    <h4 className="font-cinzel text-[10px] text-orange-400 tracking-widest uppercase mb-1">{t('custom_lobby.pro_tip')}</h4>
                                    <p className="text-[11px] text-[#8c8577] font-lato italic">
                                        {t('custom_lobby.pro_tip_desc')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="mt-2 text-center">
                    <Button
                        variant="simple"
                        onClick={() => {
                            if (lobbyId !== null) {
                                game.leaveLobby();
                            } else {
                                onOpenPlay();
                            }
                        }}
                        className="text-[#8c8577] hover:text-[#cba85d] text-[10px] font-cinzel tracking-[0.2em] transition-colors"
                    >
                        {lobbyId !== null ? t('custom_lobby.leave_room_return_hub') : t('custom_lobby.return_to_hub')}
                    </Button>
                </div>
            </section>
        </div>
    );
}
