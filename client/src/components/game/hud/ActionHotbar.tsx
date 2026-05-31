import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { BOAT_INFO, BOAT_TYPES, BoatType, CampType, TROOP_INFO, TROOP_TYPES } from '@/network/client/messageTypes';
import { troopAsset, uiAsset } from '@/components/game/uiAssets';

function boatLabel(type: number) {
    return BOAT_INFO[type]?.name ?? 'ship';
}

const RECRUITMENT_READY_EPSILON = 0.05;

function formatRecruitmentTime(seconds: number) {
    if (seconds <= RECRUITMENT_READY_EPSILON) return '0';
    if (seconds < 1) return '<1';
    return Math.ceil(seconds).toString();
}

export function ActionHotbar() {
    const { t } = useTranslation();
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
    const selectedTroopIds = useGameState((s) => s.selectedTroopIds);
    const selectedGroundPoint = useGameState((s) => s.selectedGroundPoint);

    const selectedCamp = selectedCampId !== null ? camps.get(selectedCampId) ?? null : null;
    const selectedTroop = selectedEntityId !== null ? troops.get(selectedEntityId) ?? null : null;
    const selectedEntity = selectedEntityId !== null ? entities.get(selectedEntityId) ?? null : null;
    const selectedCampTroopPriceMultiplier = selectedCamp?.troopPriceMultiplier ?? 1;

    const troopButtons = useMemo(
        () => TROOP_TYPES.map((type, index) => ({
            type,
            label: TROOP_INFO[type]?.name ?? `unit ${type}`,
            color: TROOP_INFO[type]?.color ?? '#f4eef5',
            price: (troopPrices[index] ?? 0) * selectedCampTroopPriceMultiplier,
        })),
        [selectedCampTroopPriceMultiplier, troopPrices],
    );

    const selectedCampIsOwner = selectedCamp?.ownerId === selfPlayerId;
    const selectedCampIsPort = selectedCamp?.campType === CampType.PORT;
    const selectedCampIsNeutral = selectedCamp?.ownerId === 0;
    const serverRecruitmentRemaining = selectedCamp?.recruitmentCooldownRemaining ?? 0;
    const recruitmentTotal = selectedCamp?.recruitmentCooldownTotal ?? 0;
    const [localRecruitmentRemaining, setLocalRecruitmentRemaining] = useState(0);
    const recruitmentSyncRef = useRef({ campId: null as number | null, remaining: 0 });
    const contentScrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const previous = recruitmentSyncRef.current;
        const campChanged = previous.campId !== selectedCampId;
        const restarted = serverRecruitmentRemaining > previous.remaining + 0.25;
        const cleared = serverRecruitmentRemaining <= RECRUITMENT_READY_EPSILON;

        if (campChanged || restarted || cleared) {
            recruitmentSyncRef.current = {
                campId: selectedCampId,
                remaining: serverRecruitmentRemaining,
            };
            setLocalRecruitmentRemaining(serverRecruitmentRemaining);
            return;
        }

        if (serverRecruitmentRemaining < previous.remaining) {
            recruitmentSyncRef.current = {
                campId: selectedCampId,
                remaining: serverRecruitmentRemaining,
            };
            setLocalRecruitmentRemaining((current) => Math.min(current, serverRecruitmentRemaining));
        }
    }, [selectedCampId, serverRecruitmentRemaining]);

    useEffect(() => {
        let lastTick = performance.now();
        const timer = window.setInterval(() => {
            const now = performance.now();
            const elapsed = (now - lastTick) / 1000;
            lastTick = now;
            setLocalRecruitmentRemaining((current) => (
                current > RECRUITMENT_READY_EPSILON ? Math.max(0, current - elapsed) : current
            ));
        }, 100);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        contentScrollRef.current?.scrollTo({ top: 0 });
    }, [selectedCampId, selectedEntityId, selectedGroundPoint]);

    const recruitmentRemaining = recruitmentSyncRef.current.campId !== selectedCampId
        ? serverRecruitmentRemaining
        : serverRecruitmentRemaining <= RECRUITMENT_READY_EPSILON || localRecruitmentRemaining <= RECRUITMENT_READY_EPSILON
            ? 0
            : Math.min(serverRecruitmentRemaining, localRecruitmentRemaining);
    const isRecruiting = selectedCampIsOwner && !selectedCampIsPort && recruitmentRemaining > RECRUITMENT_READY_EPSILON;
    const recruitmentProgress = recruitmentTotal > 0
        ? Math.max(0, Math.min(isRecruiting ? 99 : 100, ((recruitmentTotal - recruitmentRemaining) / recruitmentTotal) * 100))
        : 100;
    const recruitmentTimeLabel = formatRecruitmentTime(recruitmentRemaining);
    const selectedEntityIsShip = !!selectedEntity && Object.values(BOAT_INFO).some((boat) => boat.model === selectedEntity.modelPath);
    const selectedPortTroopCount = selectedCampId !== null && selectedCampIsPort
        ? Array.from(selectedTroopIds).filter((troopId) => {
            const troop = troops.get(troopId);
            const entity = entities.get(troopId);
            const isAttachedToPort = troop?.campId === selectedCampId && (selectedCamp?.troopIds.includes(troopId) ?? false);
            if (isAttachedToPort) return true;
            if (!troop || !entity || troop.campId !== -1 || !selectedCamp) return false;
            const dx = entity.x - selectedCamp.x;
            const dz = entity.z - selectedCamp.z;
            return dx * dx + dz * dz <= 18 * 18;
        }).length
        : 0;
    const availablePortTroopCount = selectedCampIsPort
        ? game.selectedTroopsOnCamp(selectedCampId ?? -1).length
        : 0;
    const shipCrewCount = selectedPortTroopCount > 0 ? selectedPortTroopCount : availablePortTroopCount;
    const canLaunchShip = selectedCampIsOwner && selectedCampIsPort && shipCrewCount > 0;
    const entityLabel = selectedTroop
        ? TROOP_INFO[selectedTroop.troopType]?.name ?? 'troop'
        : selectedEntity?.modelPath?.replace('.glb', '').replace(/_/g, ' ') ?? 'entity';
    const hasSelection = !!selectedCamp || !!selectedEntity || !!pendingShipLaunch || !!pendingShipAttack || !!selectedGroundPoint;

    // on rassemble les infos utiles dans une seule ligne pour éviter un gros bloc en bas.
    const summaryChips = [
        selectedTroop ? { label: 'hp', value: `${selectedTroop.hp}/${selectedTroop.maxHp}`, tone: 'text-[#4ade80]', icon: uiAsset('Heart') } : null,
        selectedTroop ? { label: 'dmg', value: `${selectedTroop.damage}`, tone: 'text-[#f4eef5]', icon: uiAsset('Sword') } : null,
        selectedTroop ? { label: 'rng', value: `${selectedTroop.range.toFixed(1)}`, tone: 'text-[#60a5fa]', icon: uiAsset('Bow') } : null,
        selectedTroop ? { label: 'spd', value: `${selectedTroop.walkSpeed.toFixed(1)}`, tone: 'text-[#F5D76E]', icon: uiAsset('Support') } : null,
        selectedCamp ? { label: 'troops', value: `${selectedCamp.troopIds.length}`, tone: 'text-[#4ade80]', icon: uiAsset('House') } : null,
        selectedCamp && selectedCampIsOwner && !selectedCampIsPort
            ? {
                label: t('hud.queue_short'),
                value: isRecruiting ? `${recruitmentTimeLabel}s` : t('hud.training_ready'),
                tone: isRecruiting ? 'text-[#F5D76E]' : 'text-[#4ade80]',
                icon: uiAsset('Gold'),
            }
            : null,
        selectedCampIsPort ? { label: 'crew', value: `${shipCrewCount}`, tone: shipCrewCount > 0 ? 'text-[#4ade80]' : 'text-[#ef4444]', icon: uiAsset('Support') } : null,
        selectedCamp ? { label: 'def', value: `${selectedCamp.otherIds.length}`, tone: 'text-[#60a5fa]', icon: uiAsset('Shield') } : null,
    ].filter(Boolean) as Array<{ label: string; value: string; tone: string; icon: string }>;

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



    return (
        <div className={`${ui.panel} pointer-events-none relative w-[min(68rem,calc(100vw-0.75rem))] overflow-hidden`}>
            {(selectedCamp || selectedGroundPoint) && (
                <Button
                    variant="simple"
                    type="button"
                    onClick={() => {
                        if (selectedCamp) game.selectCamp(null);
                        if (selectedGroundPoint) game.clearGroundPoint();
                    }}
                    className="pointer-events-auto absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-sm border border-[#3a352a] bg-[#14120f]/90 text-sm font-black text-[#8b9ba0] transition-colors hover:border-[#cba85d]/60 hover:text-[#f5d76e]"
                >
                    ×
                </Button>
            )}

            <div ref={contentScrollRef} className="flex max-h-[42vh] flex-col gap-1.5 overflow-y-auto px-1.5 py-1.5 sm:px-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    <div className="shrink-0 rounded-sm border border-[#3a352a] bg-[#14120f]/80 px-2 py-1">
                        <div className="flex items-center gap-2">
                            <img
                                src={selectedCampIsPort || pendingShipLaunch || pendingShipAttack ? uiAsset('Boat') : uiAsset('House')}
                                alt="Selection"
                                className="h-7 w-7 shrink-0 object-contain opacity-95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
                            />
                            <div className="min-w-0">
                                <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">{t('hud.selection')}</div>
                                <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#f4eef5]">
                                    {pendingShipAttack && t('hud.ship_number', { id: pendingShipAttack.shipId })}
                                    {!pendingShipAttack && pendingShipLaunch && `${boatLabel(pendingShipLaunch.boatType)} #${pendingShipLaunch.fromPortId}`}
                                    {!pendingShipAttack && !pendingShipLaunch && selectedCamp && `${selectedCampIsPort ? t('hud.port') : t('hud.camp')} #${selectedCampId}`}
                                    {!pendingShipAttack && !pendingShipLaunch && !selectedCamp && selectedGroundPoint && t('hud.position', { x: Math.round(selectedGroundPoint.x), z: Math.round(selectedGroundPoint.z) })}
                                    {!pendingShipAttack && !pendingShipLaunch && !selectedCamp && !selectedGroundPoint && selectedEntity && entityLabel}
                                    {!hasSelection && t('hud.none')}
                                </div>
                            </div>
                        </div>
                    </div>

                    {summaryChips.map((chip) => (
                        <div key={chip.label} className="shrink-0 rounded-sm border border-[#1a2325] bg-[#0d1417]/80 px-2 py-1">
                            <div className="flex items-center gap-1.5">
                                <img src={chip.icon} alt={chip.label} className="h-5 w-5 shrink-0 object-contain opacity-95" />
                                <div>
                                    <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">{chip.label}</div>
                                    <div className={`text-[10px] font-black uppercase ${chip.tone}`}>{chip.value}</div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {!hasSelection && (
                        <div className="shrink-0 rounded-sm border border-[#1a2325] bg-[#0d1417]/80 px-2 py-1">
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">{t('hud.hint')}</div>
                            <div className="text-[10px] font-black uppercase text-[#f4eef5]">{t('hud.select_camp_or_unit')}</div>
                        </div>
                    )}
                </div>

                {selectedCamp && (
                    <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3">
                            <div className={`${ui.card} p-2`}>
                                <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                    <img src={uiAsset('Shield')} alt="Status" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.status')}</span>
                                </div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#f4eef5]">
                                    {selectedCampIsOwner ? t('hud.owned') : selectedCampIsNeutral ? t('hud.neutral') : t('hud.hostile')}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2`}>
                                <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                    <img src={selectedCampIsPort ? uiAsset('Boat') : uiAsset('House')} alt="Type" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.type')}</span>
                                </div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#f4eef5]">
                                    {selectedCampIsPort ? t('hud.port') : t('hud.camp')}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2`}>
                                <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                    <img src={uiAsset('Tree')} alt="Region" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.region')}</span>
                                </div>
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
                                <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                    <img src={uiAsset('House')} alt="Control" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.control')}</span>
                                </div>
                                <div className="mt-0.5 text-[11px] font-black uppercase text-[#60a5fa]">
                                    {regionEntry ? `${regionOwnedByMe}/${regionEntry.campIds.length}` : '--'}
                                </div>
                            </div>

                            <div className={`${ui.card} p-2 md:col-span-2`}>
                                <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                    <img src={uiAsset('Gold')} alt="Bonus" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.bonus')}</span>
                                </div>
                                <div className={`mt-0.5 text-[11px] font-black uppercase ${regionEntry?.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'text-[#4ade80]' : 'text-[#8b9ba0]'}`}>
                                    {regionEntry?.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? t('hud.active') : t('hud.inactive')}
                                </div>
                            </div>

                            {selectedCampIsOwner && !selectedCampIsPort && (
                                <div className={`${ui.card} p-2 md:col-span-3`}>
                                    <div className="flex items-center justify-between gap-2 text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                                        <span className="flex items-center gap-1.5">
                                            <img src={uiAsset('Support')} alt="Training" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                            <span>{t('hud.training_queue')}</span>
                                        </span>
                                        <span className={isRecruiting ? 'text-[#F5D76E]' : 'text-[#4ade80]'}>
                                            {isRecruiting
                                                ? t('hud.training_remaining', { time: recruitmentTimeLabel })
                                                : t('hud.training_ready')}
                                        </span>
                                    </div>
                                    <div className={`${ui.progressBase} mt-1`}>
                                        <div
                                            className={`${ui.progressFill} ${isRecruiting ? 'bg-[#F5D76E]' : 'bg-[#4ade80]'}`}
                                            style={{ width: `${isRecruiting ? recruitmentProgress : 100}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {selectedCamp && selectedCampIsOwner && !selectedCampIsPort && (
                    <div className="flex flex-col gap-1.5">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{t('hud.mobilization')}</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {troopButtons.map((troop, index) => (
                                <Button
                                    key={troop.type}
                                    variant="simple"
                                    size="sm"
                                    data-tutorial-target="recruit"
                                    disabled={isRecruiting}
                                    onClick={() => {
                                        if (selectedCampId === null || isRecruiting) return;
                                        game.sendCampInteract(selectedCampId, 1, troop.type);
                                        window.dispatchEvent(new CustomEvent('orethia-tutorial-troop-recruiting'));
                                    }}
                                    className="pointer-events-auto h-auto min-h-0 shrink-0 gap-1.5 px-2 py-1 text-[9px]"
                                >
                                    <img src={troopAsset(troop.type)} alt={troop.label} className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span className="h-3 w-1 rounded-full" style={{ backgroundColor: troop.color }} />
                                    <span>{troop.label}</span>
                                    <span className="text-[#8b9ba0]">{index + 1}</span>
                                    <div className="flex items-center gap-0.5 text-[#F5D76E]">
                                        <img src={uiAsset('Gold')} alt="" className="w-3 h-3 object-contain" />
                                        <span>{troop.price}</span>
                                    </div>
                                </Button>
                            ))}
                        </div>
                    </div>
                )}

                {selectedCamp && selectedCampIsOwner && selectedCampIsPort && (
                    <div className="flex flex-col gap-1.5">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{t('hud.shipyard')}</div>
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                            {BOAT_TYPES.map((type) => (
                                <Button
                                    key={type}
                                    variant="simple"
                                    size="sm"
                                    disabled={!canLaunchShip}
                                    onClick={() => {
                                        if (selectedCampId === null || !canLaunchShip) return;
                                        if (type === BoatType.TRANSPORT) {
                                            game.startShipDestinationSelection(selectedCampId, type);
                                            return;
                                        }
                                        game.launchShipFromPort(selectedCampId, type);
                                    }}
                                    className="pointer-events-auto h-auto min-h-0 w-full justify-start gap-1.5 px-2 py-1 text-[9px]"
                                >
                                    <img src={uiAsset('Boat')} alt={boatLabel(type)} className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span className="h-3 w-1 shrink-0 rounded-full" style={{ backgroundColor: BOAT_INFO[type]?.color ?? '#60a5fa' }} />
                                    <span className="min-w-0 flex-1 truncate text-left">{boatLabel(type)}</span>
                                    <span className="text-[#60a5fa]">{type === BoatType.TRANSPORT ? t('hud.route_short') : t('hud.launch')}</span>
                                </Button>
                            ))}
                        </div>
                    </div>
                )}

                {selectedCamp && (
                    <div className="flex flex-col gap-1.5 mt-1">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{t('hud.actions')}</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {(selectedTroopIds.size > 0 || !selectedCampIsOwner) && (
                                <Button
                                    variant="gold"
                                    size="sm"
                                    disabled={!selectedCampIsOwner && selectedTroopIds.size === 0}
                                    onClick={() => {
                                        if (selectedCampId !== null) {
                                            game.sendTroopMoveTo(selectedCamp.x, selectedCamp.z, 0);
                                            game.clearTroopSelection();
                                        }
                                    }}
                                    className="pointer-events-auto shrink-0"
                                    title={!selectedCampIsOwner && selectedTroopIds.size === 0 ? t('hud.select_troops_to_capture') : undefined}
                                >
                                    <img src={uiAsset('Sword')} alt="Send Troops" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>
                                        {selectedCampIsOwner
                                            ? t('hud.send_selected_troops_here')
                                            : selectedTroopIds.size === 0
                                                ? t('hud.select_troops_to_capture')
                                                : selectedCampIsNeutral
                                                    ? t('hud.capture_with_selected_count', { count: selectedTroopIds.size })
                                                    : t('hud.attack_with_selected_count', { count: selectedTroopIds.size })}
                                    </span>
                                </Button>
                            )}

                            <Button
                                variant="gold"
                                size="sm"
                                onClick={() => selectedCampId !== null && game.startTroopSendReverse(selectedCampId)}
                                className="pointer-events-auto shrink-0"
                            >
                                <img src={uiAsset('House')} alt="Send from Camp" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                <span>{t('hud.send_troops_from_camp')}</span>
                            </Button>

                            {selectedCampIsOwner && selectedCamp.troopIds.length > 0 && (
                                <Button
                                    variant="simple"
                                    size="sm"
                                    onClick={() => selectedCampId !== null && game.startTroopSendSelection(selectedCampId)}
                                    className="pointer-events-auto h-auto min-h-0 shrink-0 gap-1.5 px-2 py-2 text-[9px]"
                                >
                                    <img src={uiAsset('Support')} alt="Deploy" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.deploy_troops_to')}</span>
                                </Button>
                            )}
                        </div>
                    </div>
                )}
                {!selectedCamp && selectedEntity && selectedEntityIsShip && (
                    <div className="flex flex-col gap-1.5 mt-1">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{t('hud.ship')}</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            <Button
                                variant="simple"
                                size="sm"
                                onClick={() => game.disembarkTransportShip(selectedEntity.id)}
                                className="pointer-events-auto h-auto min-h-0 shrink-0 gap-1.5 px-2 py-2 text-[9px] bg-[#0d1417] border border-[#1a2325] hover:border-[#34d399]/50 hover:bg-[#34d399]/10 text-[#34d399] transition-colors"
                            >
                                <img src={uiAsset('Support')} alt="Disembark" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                <span>{t('hud.disembark_troops')}</span>
                            </Button>
                        </div>
                    </div>
                )}
                {selectedGroundPoint && (
                    <div className="flex flex-col gap-1.5 mt-1">
                        <div className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{t('hud.actions')}</div>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {selectedTroopIds.size > 0 && (
                                <Button
                                    variant="simple"
                                    size="sm"
                                    onClick={() => {
                                        game.sendTroopMoveTo(selectedGroundPoint.x, selectedGroundPoint.z, 0);
                                        game.clearTroopSelection();
                                        game.clearGroundPoint();
                                    }}
                                    className="pointer-events-auto h-auto min-h-0 shrink-0 gap-1.5 px-2 py-2 text-[9px] bg-[#0d1417] border border-[#1a2325] hover:border-[#4ade80]/50 hover:bg-[#4ade80]/10 text-[#4ade80] transition-colors"
                                >
                                    <img src={uiAsset('Sword')} alt="Send Troops" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                    <span>{t('hud.send_selected_troops_here')}</span>
                                </Button>
                            )}

                            <Button
                                variant="gold"
                                size="sm"
                                onClick={() => {
                                    game.updateState(s => {
                                        s.pendingTroopSendReverse = { toCampId: -1 }; // -1 indicates ground point
                                        s.selectedCampId = null;
                                    });
                                }}
                                className="pointer-events-auto shrink-0"
                            >
                                <img src={uiAsset('House')} alt="Send from Camp" className="h-4 w-4 shrink-0 object-contain opacity-95" />
                                <span>{t('hud.send_troops_from_camp')}</span>
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
export function SkillHotbar() {
    const { t } = useTranslation();
    const skillCooldowns = useGameState(s => s.skillCooldowns);
    const skills = useGameState(s => s.skills);
    const selectedTroopIds = useGameState(s => s.selectedTroopIds);
    const troops = useGameState(s => s.troops);
    const gameStarted = useGameState(s => s.gameStarted);

    if (!gameStarted || skills.length === 0) return null;

    const skillIconById: Record<number, string> = {
        0: 'Bloodlust',
        1: 'Warhorn',
        2: 'Runemend',
        3: 'Hailstorm',
        4: 'Bulwark',
        5: 'Bonebreaker',
        6: 'Siegefall',
    };

    return (
        <div className="flex flex-col gap-2 pointer-events-auto bg-[#0d1417]/80 backdrop-blur-md px-2 py-3 rounded-xl border border-[#1a2325] shadow-2xl">
            {skills.map((skill) => {
                const cdState = skillCooldowns.get(skill.id);
                const remaining = cdState?.remaining || 0;
                const total = cdState?.total || 1;
                const isOnCooldown = remaining > 0;
                const hasSelectedCaster = Array.from(selectedTroopIds).some((troopId) => troops.get(troopId)?.troopType === skill.troopType);
                const progress = (remaining / total) * 100;
                const name = t(`hud.skills.${skill.id}.name`, skill.name);
                const description = t(`hud.skills.${skill.id}.description`, skill.description);
                const iconName = skillIconById[skill.id] ?? skill.icon;

                return (
                    <div key={skill.id} className="relative group">
                        <Button
                            variant="simple"
                            size="sm"
                            onClick={() => !isOnCooldown && hasSelectedCaster && game.useSkill(skill.id)}
                            disabled={isOnCooldown || !hasSelectedCaster}
                            className="relative h-14 w-14 min-h-0 px-0 py-0"
                            aria-label={name}
                        >
                            <img
                                src={`/ui/${iconName}-icon.png`}
                                alt={skill.name}
                                className="h-8 w-8 object-contain"
                            />

                            {isOnCooldown && (
                                <div className="absolute inset-0 rounded-lg overflow-hidden">
                                    <div
                                        className="absolute bottom-0 left-0 w-full bg-black/70 transition-all duration-100 ease-linear"
                                        style={{ height: `${progress}%` }}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="text-[10px] font-black text-[#8b9ba0]">
                                            {remaining.toFixed(1)}s
                                        </span>
                                    </div>
                                </div>
                            )}
                        </Button>

                        <div className="absolute right-full top-1/2 -translate-y-1/2 mr-3 w-44 p-2 bg-[#0d1417]/95 border border-[#1a2325] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
                            <div className="text-[9px] font-black uppercase tracking-widest mb-0.5 text-[#F5D76E]">
                                {name}
                            </div>
                            <div className="text-[8px] text-[#8b9ba0] leading-tight">
                                {description}
                            </div>
                            <div className="mt-1 text-[8px] font-bold text-[#8b9ba0] uppercase">
                                {isOnCooldown
                                    ? t('hud.skill_recharging', { time: remaining.toFixed(1) })
                                    : t('hud.skill_cooldown', { time: skill.cooldown })}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
