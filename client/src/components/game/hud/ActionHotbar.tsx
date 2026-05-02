import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { BOAT_INFO, BOAT_TYPES, BoatType, CampType, TROOP_INFO, TROOP_TYPES } from '@/network/client/messageTypes';

function boatLabel(type: number) {
    return BOAT_INFO[type]?.name ?? 'ship';
}

export function ActionHotbar() {
    const selectedCampId = useGameState((s) => s.selectedCampId);
    const selectedEntityId = useGameState((s) => s.editor.selectedEntityId);
    const camps = useGameState((s) => s.camps);
    const regions = useGameState((s) => s.regions);
    const troops = useGameState((s) => s.troops);
    const entities = useGameState((s) => s.entities);
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const troopPrices = useGameState((s) => s.gameConfig.troopPrices);
    const pendingShipLaunch = useGameState((s) => s.pendingShipLaunch);
    const pendingShipAttack = useGameState((s) => s.pendingShipAttack);

    const selectedCamp = selectedCampId !== null ? camps.get(selectedCampId) ?? null : null;
    const selectedTroop = selectedEntityId !== null ? troops.get(selectedEntityId) ?? null : null;
    const selectedEntity = selectedEntityId !== null ? entities.get(selectedEntityId) ?? null : null;

    const troopButtons = useMemo(
        // on prépare des actions courtes et toujours disponibles pour le centre du hud.
        () => TROOP_TYPES.map((type, index) => ({
            type,
            label: TROOP_INFO[type]?.name ?? `unit ${type}`,
            color: TROOP_INFO[type]?.color ?? '#f4eef5',
            price: troopPrices[index] ?? 0,
        })),
        [troopPrices],
    );

    const selectedCampIsOwner = selectedCamp?.ownerId === selfPlayerId;
    const selectedCampIsPort = selectedCamp?.campType === CampType.PORT;
    const selectedCampIsNeutral = selectedCamp?.ownerId === 0;
    const entityLabel = selectedTroop
        ? TROOP_INFO[selectedTroop.troopType]?.name ?? 'troop'
        : selectedEntity?.modelPath?.replace('.glb', '').replace(/_/g, ' ') ?? 'entity';
    const hasSelection = !!selectedCamp || !!selectedEntity || !!pendingShipLaunch || !!pendingShipAttack;

    // on rassemble les infos utiles dans une seule ligne pour éviter un gros bloc en bas.
    const summaryChips = [
        selectedTroop ? { label: 'hp', value: `${selectedTroop.hp}/${selectedTroop.maxHp}`, tone: 'text-[#4ade80]' } : null,
        selectedTroop ? { label: 'dmg', value: `${selectedTroop.damage}`, tone: 'text-[#f4eef5]' } : null,
        selectedTroop ? { label: 'rng', value: `${selectedTroop.range.toFixed(1)}`, tone: 'text-[#60a5fa]' } : null,
        selectedTroop ? { label: 'spd', value: `${selectedTroop.walkSpeed.toFixed(1)}`, tone: 'text-[#F5D76E]' } : null,
        selectedCamp ? { label: 'troops', value: `${selectedCamp.troopIds.length}`, tone: 'text-[#4ade80]' } : null,
        selectedCamp ? { label: 'def', value: `${selectedCamp.otherIds.length}`, tone: 'text-[#60a5fa]' } : null,
    ].filter(Boolean) as Array<{ label: string; value: string; tone: string }>;

    // on reconstruit les infos de région ici pour garder tout le détail du camp dans la barre du bas.
    const regionEntry = useMemo(() => {
        if (selectedCampId === null) return null;
        for (const [regionId, region] of regions) {
            if (!region.campIds.includes(selectedCampId)) continue;
            const r = Math.round(Math.min(1, Math.max(0, region.colorR)) * 255);
            const g = Math.round(Math.min(1, Math.max(0, region.colorG)) * 255);
            const b = Math.round(Math.min(1, Math.max(0, region.colorB)) * 255);
            return {
                regionId,
                color: `rgb(${r}, ${g}, ${b})`,
                campIds: region.campIds,
                controllingPlayerId: region.controllingPlayerId,
            };
        }
        return null;
    }, [regions, selectedCampId]);

    const regionOwnedByMe = useMemo(() => {
        if (!regionEntry) return 0;
        let count = 0;
        for (const campId of regionEntry.campIds) {
            const camp = camps.get(campId);
            if (camp && camp.ownerId === selfPlayerId) count++;
        }
        return count;
    }, [camps, regionEntry, selfPlayerId]);

    const otherCampIds = useMemo(() => {
        if (selectedCampId === null) return [];
        return Array.from(camps.keys())
            .filter((id) => id !== selectedCampId)
            .sort((a, b) => a - b);
    }, [camps, selectedCampId]);

    function getCampLabel(id: number) {
        const target = camps.get(id);
        return `${target?.campType === CampType.PORT ? 'port' : 'camp'} #${id}`;
    }

    return (
        <div className={`${ui.panel} pointer-events-auto relative w-[min(44rem,calc(100vw-0.75rem))] overflow-hidden`}>
            {selectedCamp && (
                <button
                    type="button"
                    onClick={() => game.selectCamp(null)}
                    className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-sm border border-[#3a352a] bg-[#14120f]/90 text-sm font-black text-[#8b9ba0] transition-colors hover:border-[#cba85d]/60 hover:text-[#f5d76e]"
                >
                    ×
                </button>
            )}

            <div className="flex max-h-[31vh] flex-col gap-1.5 overflow-y-auto px-1.5 py-1.5 sm:px-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    <div className="shrink-0 rounded-sm border border-[#3a352a] bg-[#14120f]/80 px-2 py-1">
                        <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">selection</div>
                        <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#f4eef5]">
                            {pendingShipAttack && `frigate #${pendingShipAttack.shipId}`}
                            {!pendingShipAttack && pendingShipLaunch && `${boatLabel(pendingShipLaunch.boatType)} #${pendingShipLaunch.fromPortId}`}
                            {!pendingShipAttack && !pendingShipLaunch && selectedCamp && `${selectedCampIsPort ? 'port' : 'camp'} #${selectedCampId}`}
                            {!pendingShipAttack && !pendingShipLaunch && !selectedCamp && selectedEntity && entityLabel}
                            {!hasSelection && 'none'}
                        </div>
                    </div>

                    {summaryChips.map((chip) => (
                        <div key={chip.label} className="shrink-0 rounded-sm border border-[#1a2325] bg-[#0d1417]/80 px-2 py-1">
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">{chip.label}</div>
                            <div className={`text-[10px] font-black uppercase ${chip.tone}`}>{chip.value}</div>
                        </div>
                    ))}

                    {!hasSelection && (
                        <div className="shrink-0 rounded-sm border border-[#1a2325] bg-[#0d1417]/80 px-2 py-1">
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">hint</div>
                            <div className="text-[10px] font-black uppercase text-[#f4eef5]">select camp or unit</div>
                        </div>
                    )}
                </div>

                {selectedCamp && (
                    <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3">
                            <div className={`${ui.card} p-2`}>
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">status</div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#f4eef5]">
                                    {selectedCampIsOwner ? 'owned' : selectedCampIsNeutral ? 'neutral' : 'hostile'}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2`}>
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">type</div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#f4eef5]">
                                    {selectedCampIsPort ? 'port' : 'camp'}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2`}>
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">region</div>
                                <div className="mt-0.5 flex items-center gap-2">
                                    <span className="text-[11px] font-black uppercase text-[#f4eef5]">
                                        {regionEntry ? `#${regionEntry.regionId}` : '--'}
                                    </span>
                                    {regionEntry && (
                                        <span className="h-2.5 w-2.5 rounded-sm border border-[#1a2325]" style={{ backgroundColor: regionEntry.color }} />
                                    )}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2`}>
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">control</div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#60a5fa]">
                                    {regionEntry ? `${regionOwnedByMe}/${regionEntry.campIds.length}` : '--'}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2 md:col-span-2`}>
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">bonus</div>
                                <div className={`mt-0.5 text-[11px] font-black uppercase ${regionEntry?.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'text-[#4ade80]' : 'text-[#8b9ba0]'}`}>
                                    {regionEntry?.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'active' : 'inactive'}
                                </div>
                            </div>
                        </div>

                        {selectedCamp.captureProgress > 0 && (
                            <div className={`${ui.card} p-2`}>
                                <div className="mb-1 flex items-center justify-between text-[9px] font-black uppercase tracking-[0.16em] text-[#F5D76E]">
                                    <span>capture</span>
                                    <span>{Math.round(selectedCamp.captureProgress * 100)}%</span>
                                </div>
                                <div className={ui.progressBase}>
                                    <div
                                        className={`${ui.progressFill} bg-[#F5D76E]`}
                                        style={{ width: `${Math.min(100, selectedCamp.captureProgress * 100)}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {selectedCamp && selectedCampIsOwner && !selectedCampIsPort && (
                    <div className="flex flex-col gap-1.5">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">mobilization</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                        {troopButtons.map((troop, index) => (
                            <Button
                                key={troop.type}
                                variant="simple"
                                size="sm"
                                onClick={() => selectedCampId !== null && game.sendCampInteract(selectedCampId, 1, troop.type)}
                                className="h-auto min-h-0 shrink-0 gap-1.5 px-2 py-1 text-[9px]"
                            >
                                <span className="h-3 w-1 rounded-full" style={{ backgroundColor: troop.color }} />
                                <span>{troop.label}</span>
                                <span className="text-[#8b9ba0]">{index + 1}</span>
                                <span className="text-[#F5D76E]">{troop.price}</span>
                            </Button>
                        ))}
                        </div>
                    </div>
                )}

                {selectedCamp && selectedCampIsOwner && selectedCampIsPort && (
                    <div className="flex flex-col gap-1.5">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">shipyard</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                        {BOAT_TYPES.map((type) => (
                            <Button
                                key={type}
                                variant="simple"
                                size="sm"
                                onClick={() => {
                                    if (selectedCampId === null) return;
                                    if (type === BoatType.TRANSPORT) {
                                        game.startShipDestinationSelection(selectedCampId, type);
                                        return;
                                    }
                                    game.sendCampInteract(selectedCampId, 2, type);
                                }}
                                className="h-auto min-h-0 shrink-0 gap-1.5 px-2 py-1 text-[9px]"
                            >
                                <span className="h-3 w-1 rounded-full" style={{ backgroundColor: BOAT_INFO[type]?.color ?? '#60a5fa' }} />
                                <span>{boatLabel(type)}</span>
                                <span className="text-[#60a5fa]">{type === BoatType.TRANSPORT ? 'route' : 'launch'}</span>
                            </Button>
                        ))}
                        </div>
                    </div>
                )}

                {selectedCamp && selectedCampIsOwner && otherCampIds.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">logistics</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {otherCampIds.map((targetCampId) => (
                                <Button
                                    key={targetCampId}
                                    variant="simple"
                                    size="sm"
                                    onClick={() => selectedCampId !== null && game.sendCampSendTroops(selectedCampId, targetCampId, 0, 0)}
                                    className="min-h-0 shrink-0 gap-1.5 px-2 py-1 text-[9px]"
                                >
                                    <span>{getCampLabel(targetCampId)}</span>
                                    <span className="text-[#60a5fa]">send</span>
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
