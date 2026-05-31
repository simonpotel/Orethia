import { MessageType, EffectType, AIDifficulty, CUSTOM_ISLAND_COUNT_DISABLED, type AIDifficulty as AIDifficultyValue, type PacketEffectCreate } from '@/network/client/messageTypes';
import { SoundManager } from '@/components/audio/SoundManager';
import { encodeChatSend, encodeVRPosition, encodeCampInteract, encodeCampSendTroops, encodeLobbyCreate, encodeLobbyJoinCode, encodeLobbyCheck, encodeShipOrder, encodeTroopMoveTo, encodeUseSkill } from '@/network/client/messageParser';
import { initialGameState, AppStatus } from '@/store/stateTypes';
import { collectPendingMapTiles } from '@/store/mapBatching';
import type { EffectState, GameState, MatchType } from '@/store/stateTypes';
import { PreferencesService } from '@/services/preferencesService';
import { evictVisualPosCache } from '@/components/game/entities/interpolationRegistry';

// nombre de tiles ajoutées au state React par frame (spawn progressif)
// incrémental : le composant Terrain ne met à jour que les nouvelles matrices
const TILES_PER_FRAME = 400;
const MAX_ACTIVE_VISUAL_EFFECTS = 110;
const EFFECT_ACTIVE_LIMITS = new Map<number, number>([
    [EffectType.EXPLOSION, 14],
    [EffectType.MELEE_HIT, 34],
    [EffectType.ARROW, 30],
    [EffectType.CROSSBOW_BOLT, 22],
    [EffectType.MAGIC_HIT, 18],
    [EffectType.HEAL, 12],
    [EffectType.MAGIC, 12],
    [EffectType.POISON, 10],
    [EffectType.SHIELD, 10],
]);

// classe centrale pour la connexion serveur et synchronisation des états
export class Game {
    // public client: Client; // old
    public worker: Worker;
    public state: GameState;
    private listeners: ((state: GameState) => void)[] = [];
    private notificationsSuspended = false;
    private joinTimeout: ReturnType<typeof setTimeout> | null = null;
    private maintenanceInterval: ReturnType<typeof setInterval> | null = null;
    private pendingAIQuickStart = false;
    private gameLoadedAckSent = false;
    private tileFlushTimer: ReturnType<typeof setTimeout> | null = null;

    // buffer de tiles en attente de spawn progressif
    private pendingTiles: import('@/network/client/messageTypes').PacketMapTile[] = [];
    private tileFlushRaf: number | null = null;

    // callback pour le debug
    public onDebugMessage: ((buffer: ArrayBuffer, isSent: boolean) => void) | null = null;

    private capturePacketProbe = {
        // campId -> id du joueur en train de capturer (pour afficher son pseudo)
        activeCampIds: new Map<number, number>(),
        packetTypes: new Map<number, number>(),
        packetCount: 0,
        startedAtMs: 0
    };

    private resetCapturePacketProbe() {
        this.capturePacketProbe.activeCampIds.clear();
        this.capturePacketProbe.packetTypes.clear();
        this.capturePacketProbe.packetCount = 0;
        this.capturePacketProbe.startedAtMs = 0;
    }

    private countCaptureProbePacket(type: number) {
        this.capturePacketProbe.packetCount++;
        this.capturePacketProbe.packetTypes.set(type, (this.capturePacketProbe.packetTypes.get(type) ?? 0) + 1);
    }

    private shouldApplyCampEntitiesUpdate(payload: import('@/network/client/messageTypes').PacketCampEntities) {
        const current = this.state.camps.get(payload.campId);
        if (!current) return true;
        const currentCooldownRemaining = current.recruitmentCooldownRemaining ?? 0;
        const nextCooldownRemaining = payload.recruitmentCooldownRemaining ?? 0;
        if (
            current.x !== payload.x ||
            current.y !== payload.y ||
            current.z !== payload.z ||
            current.ownerId !== payload.ownerId ||
            current.campType !== (payload.campType ?? 0) ||
            (current.troopPriceMultiplier ?? 1) !== (payload.troopPriceMultiplier ?? 1) ||
            (currentCooldownRemaining > 0) !== (nextCooldownRemaining > 0) ||
            Math.abs(currentCooldownRemaining - nextCooldownRemaining) > 0.05 ||
            Math.abs((current.recruitmentCooldownTotal ?? 0) - (payload.recruitmentCooldownTotal ?? 0)) > 0.05
        ) {
            return true;
        }
        if (current.troopIds.length !== payload.troopIds.length || current.otherIds.length !== payload.otherIds.length) {
            return true;
        }
        for (let i = 0; i < current.troopIds.length; i++) {
            if (current.troopIds[i] !== payload.troopIds[i]) return true;
        }
        for (let i = 0; i < current.otherIds.length; i++) {
            if (current.otherIds[i] !== payload.otherIds[i]) return true;
        }
        return false;
    }

    private areMapsShallowEqual<K, V>(prev: Map<K, V>, next: Map<K, V>) {
        if (prev.size !== next.size) return false;
        for (const [key, value] of prev) {
            if (!next.has(key) || next.get(key) !== value) return false;
        }
        return true;
    }

    private areSetsShallowEqual<T>(prev: Set<T>, next: Set<T>) {
        if (prev.size !== next.size) return false;
        for (const value of prev) {
            if (!next.has(value)) return false;
        }
        return true;
    }

    private pruneOldestEffects(
        effects: Map<number, EffectState>,
        maxCount: number,
        predicate: (effect: EffectState) => boolean = () => true
    ) {
        const matching = Array.from(effects.entries())
            .filter(([, effect]) => predicate(effect))
            .sort(([, a], [, b]) => a.startTime - b.startTime);
        const overflow = matching.length - maxCount;
        if (overflow <= 0) return;
        for (let i = 0; i < overflow; i++) {
            effects.delete(matching[i][0]);
        }
    }

    private pruneVisualEffects(effects: Map<number, EffectState>, now: number) {
        effects.forEach((effect, id) => {
            if (now - effect.startTime > effect.duration) {
                effects.delete(id);
            }
        });

        EFFECT_ACTIVE_LIMITS.forEach((limit, effectId) => {
            this.pruneOldestEffects(effects, limit, effect => effect.effectId === effectId);
        });
        this.pruneOldestEffects(effects, MAX_ACTIVE_VISUAL_EFFECTS);
    }

    private addVisualEffect(state: GameState, payload: PacketEffectCreate) {
        const now = Date.now() / 1000;
        const id = Math.max(0, ...Array.from(state.effects.keys())) + 1;
        state.effects.set(id, {
            ...payload,
            id,
            startTime: now
        });
        this.pruneVisualEffects(state.effects, now);
    }

    private tryApplyLightweightWorkerUpdates(updates: any[]) {
        if (updates.length === 0) return false;
        if (!updates.every((update) => update.type === MessageType.S2C_TIME_UPDATE || update.type === MessageType.S2C_INCOME_TIMER)) {
            return false;
        }

        const nextState: GameState = { ...this.state };
        for (const update of updates) {
            if (update.type === MessageType.S2C_TIME_UPDATE) {
                nextState.timeOfDay = update.payload.timeOfDay;
            } else if (update.type === MessageType.S2C_INCOME_TIMER) {
                nextState.nextIncomeIn = update.payload.timeUntilNextIncome;
            }
        }
        this.state = nextState;
        this.notifyListeners();
        return true;
    }

    constructor() {
        // worker network optimisé
        this.worker = new Worker(new URL('../workers/gameNetwork.worker.ts', import.meta.url), { type: 'module' });
        const savedOptions = PreferencesService.load();
        this.state = {
            ...initialGameState,
            entities: new Map(),
            troops: new Map(),
            camps: new Map(),
            regions: new Map(),
            gameStarted: false,
            showStartMessage: false,
            captureStatusMessage: null,
            winnerId: null,
            gameEndReason: null,
            eliminatedPlayers: new Set(),
            lobbyCountdown: null,
            selectedTroopIds: new Set(),
            troopGroups: {},
            options: savedOptions
        };

        this.worker.onmessage = (e) => {
            const msg = e.data;
            switch (msg.type) {
                case 'CONNECTED':
                    this.updateState(s => {
                        // N'écrase le statut vers CONNECTED que si on était déconnecté.
                        // Si on était déjà PLAYING ou IN_LOBBY, on conserve notre état en cours.
                        if (s.status === AppStatus.DISCONNECTED) {
                            s.status = AppStatus.CONNECTED;
                        }
                    });
                    break;
                case 'DISCONNECTED':
                    // vider le buffer de spawn progressif avant de reset le state
                    this.pendingTiles = [];
                    this.gameLoadedAckSent = false;
                    if (this.tileFlushTimer !== null) {
                        clearTimeout(this.tileFlushTimer);
                        this.tileFlushTimer = null;
                    }
                    this.resetCapturePacketProbe();
                    if (this.tileFlushRaf !== null) {
                        cancelAnimationFrame(this.tileFlushRaf);
                        this.tileFlushRaf = null;
                    }
                    this.updateState(s => {
                        s.status = AppStatus.DISCONNECTED;
                        s.showWorldLoading = false;
                        s.captureStatusMessage = null;
                        s.captureStatusProgress = 0;
                        s.map = { ...initialGameState.map };
                        s.entities.clear();
                        s.troops.clear();
                        s.camps.clear();
                        s.regions.clear();
                        s.pendingShipLaunch = null;
                        s.pendingShipAttack = null;
                        s.pendingTroopSend = null;
                    });
                    break;
                case 'BATCH':
                    this.handleWorkerBatch(msg.payload);
                    break;
                case 'ERROR':
                    console.error("network error", msg.error);
                    break;
                case 'AUTH_FAILED':
                    // le token a été rejeté par le game_server: forcer un refresh côté auth
                    // puis laisser App.tsx re-poster CONNECT via le passage en DISCONNECTED
                    import('@/store/authStore').then(({ authStore }) => {
                        authStore.refreshUser().catch(() => { /* ignore */ });
                    });
                    break;
                case 'DEBUG_PACKET':
                    if (this.onDebugMessage) {
                        this.onDebugMessage(msg.buffer, msg.direction === 'OUT');
                    }
                    break;
            }
        };

        // Nettoyage des effets et cooldowns
        this.maintenanceInterval = setInterval(() => {
            const now = Date.now() / 1000;
            let hasExpired = false;
            let hasCooldownUpdate = false;

            this.state.effects.forEach(effect => {
                if (now - effect.startTime > effect.duration) {
                    hasExpired = true;
                }
            });

            this.state.skillCooldowns.forEach(cd => {
                if (cd.remaining > 0) hasCooldownUpdate = true;
            });

            if (hasExpired || hasCooldownUpdate) {
                this.updateState(s => {
                    if (hasExpired) {
                        s.effects.forEach((effect, id) => {
                            if (now - effect.startTime > effect.duration) {
                                s.effects.delete(id);
                            }
                        });
                    }
                    if (hasCooldownUpdate) {
                        s.skillCooldowns.forEach((cd, skillId) => {
                            if (cd.remaining > 0) {
                                let newRemaining = cd.remaining - 0.1;
                                if (newRemaining < 0) newRemaining = 0;
                                s.skillCooldowns.set(skillId, { ...cd, remaining: newRemaining });
                            }
                        });
                    }
                });
            }
        }, 100);
    }

    // traitement du batch reçu du worker
    public handleWorkerBatch(updates: any[]) {
        let captureStatusChanged = false;
        let nextCaptureStatusMessage: string | null | undefined;
        let nextCaptureStatusProgress: number | undefined;

        for (const update of updates) {
            if (update.type === MessageType.S2C_CAMP_ENTITIES) {
                const payload = update.payload;
                const wasCapturing = this.capturePacketProbe.activeCampIds.has(payload.campId)
                    || (this.state.camps.get(payload.campId)?.captureProgress ?? 0) > 0;
                const isCapturing = payload.captureProgress > 0;

                if (!wasCapturing && isCapturing) {
                    if (this.capturePacketProbe.activeCampIds.size === 0) {
                        this.capturePacketProbe.packetCount = 0;
                        this.capturePacketProbe.startedAtMs = Date.now();
                    }
                    this.capturePacketProbe.activeCampIds.set(payload.campId, payload.capturingPlayerId);
                    captureStatusChanged = true;
                } else if (isCapturing && this.capturePacketProbe.activeCampIds.get(payload.campId) !== payload.capturingPlayerId) {
                    // captureur a changé (rare): met à jour pour rafraichir le message
                    this.capturePacketProbe.activeCampIds.set(payload.campId, payload.capturingPlayerId);
                    captureStatusChanged = true;
                }

                if (this.capturePacketProbe.activeCampIds.size > 0) {
                    this.countCaptureProbePacket(update.type);
                    nextCaptureStatusProgress = Math.max(nextCaptureStatusProgress ?? 0, payload.captureProgress);
                }

                if (wasCapturing && !isCapturing) {
                    this.capturePacketProbe.activeCampIds.delete(payload.campId);
                    captureStatusChanged = true;
                    if (this.capturePacketProbe.activeCampIds.size === 0) {
                        this.capturePacketProbe.packetCount = 0;
                        this.capturePacketProbe.packetTypes.clear();
                        this.capturePacketProbe.startedAtMs = 0;
                        nextCaptureStatusProgress = 0;
                    }
                }
            } else if (this.capturePacketProbe.activeCampIds.size > 0) {
                this.countCaptureProbePacket(update.type);
            }
        }

        if (captureStatusChanged && this.capturePacketProbe.activeCampIds.size > 0) {
            const entries = Array.from(this.capturePacketProbe.activeCampIds.entries()).sort((a, b) => a[0] - b[0]);
            const lobbyPlayers = this.state.multiplayer.players;
            const resolvePseudo = (pid: number): string => {
                if (pid <= 0) return 'Inconnu';
                const info = lobbyPlayers.find(p => p.id === pid);
                return info?.pseudo ?? `Joueur #${pid}`;
            };
            // groupe par captureur pour un message compact: "X capture camps #1, #3"
            const byPlayer = new Map<number, number[]>();
            for (const [campId, playerId] of entries) {
                const list = byPlayer.get(playerId) ?? [];
                list.push(campId);
                byPlayer.set(playerId, list);
            }
            const parts: string[] = [];
            for (const [playerId, campIds] of byPlayer) {
                const plural = campIds.length > 1 ? 's' : '';
                parts.push(`${resolvePseudo(playerId)} capture camp${plural} #${campIds.join(', #')}`);
            }
            nextCaptureStatusMessage = `Capture en cours: ${parts.join(' / ')}`;
        } else if (captureStatusChanged && this.capturePacketProbe.activeCampIds.size === 0) {
            nextCaptureStatusMessage = null;
        }
        // 0. fast path tiles: respecte l'ordre réseau.
        // Si MAP_CONFIG et MAP_TILE arrivent dans le même batch, on doit vider
        // l'ancienne file AVANT d'empiler les tiles de la nouvelle map.
        const { resetQueue, tiles } = collectPendingMapTiles(updates);
        if (resetQueue) {
            this.pendingTiles = [];
            if (this.tileFlushRaf !== null) {
                cancelAnimationFrame(this.tileFlushRaf);
                this.tileFlushRaf = null;
            }
        }
        if (tiles.length > 0) {
            this.pendingTiles.push(...tiles);
            this.scheduleTileFlush();
        }

        for (const update of updates) {
            if (update.type === MessageType.S2C_ENTITY_MOVE) {
                const { payload } = update;
                const e = this.state.entities.get(payload.id);
                if (e) {
                    e.x = payload.x; e.y = payload.y; e.z = payload.z;
                    e.rotX = payload.rotX; e.rotY = payload.rotY; e.rotZ = payload.rotZ;
                    e.destX = payload.destX; e.destY = payload.destY; e.destZ = payload.destZ;
                    e.velX = payload.velX; e.velY = payload.velY; e.velZ = payload.velZ;
                    e.animId = payload.moveAnimId;
                    e.finalAnimId = payload.finalAnimId;
                }
            } else if (update.type === MessageType.S2C_ENTITY_UPDATE) {
                const { payload } = update;
                const e = this.state.entities.get(payload.id);
                if (e) {
                    Object.assign(e, payload);
                    if (!e.collision) { e.bbHalfX = 0; e.bbHalfY = 0; e.bbHalfZ = 0; }
                }
            }
        }

        // 2. slow path: filtrage des updates nécessitant une notif react (créations, suppressions, lobby...)
        const reactUpdates = updates.filter(u => {
            if (u.type === MessageType.S2C_ENTITY_MOVE || u.type === MessageType.S2C_MAP_TILE) return false;
            if (u.type === MessageType.S2C_ENTITY_UPDATE && this.state.entities.has(u.payload.id)) return false;
            if (u.type === MessageType.S2C_CAMP_ENTITIES && !this.shouldApplyCampEntitiesUpdate(u.payload)) return false;
            return true;
        });

        if (
            nextCaptureStatusMessage === undefined &&
            this.tryApplyLightweightWorkerUpdates(reactUpdates)
        ) {
            return;
        }

        if (reactUpdates.length > 0 || nextCaptureStatusMessage !== undefined || nextCaptureStatusProgress !== undefined) {
            let shouldAutoStartAI = false;
            let clearPendingAIQuickStart = false;
            this.updateState(s => {
                if (nextCaptureStatusMessage !== undefined) {
                    s.captureStatusMessage = nextCaptureStatusMessage;
                }
                if (nextCaptureStatusProgress !== undefined) {
                    s.captureStatusProgress = Math.min(1, Math.max(0, nextCaptureStatusProgress));
                }
                for (const update of reactUpdates) {
                    const { type, payload } = update;
                    switch (type) {
                        case MessageType.S2C_ENTITY_CREATE: {
                            const nextEntity = { ...payload };
                            if (!nextEntity.collision) {
                                nextEntity.bbHalfX = 0;
                                nextEntity.bbHalfY = 0;
                                nextEntity.bbHalfZ = 0;
                            }
                            s.entities.set(nextEntity.id, nextEntity);
                            break;
                        }
                        case MessageType.S2C_ENTITY_UPDATE: {
                            const prevEntity = s.entities.get(payload.id);
                            const nextEntity = prevEntity ? { ...prevEntity, ...payload } : { ...payload };
                            if (!nextEntity.collision) {
                                nextEntity.bbHalfX = 0;
                                nextEntity.bbHalfY = 0;
                                nextEntity.bbHalfZ = 0;
                            }
                            s.entities.set(nextEntity.id, nextEntity);
                            break;
                        }
                        case MessageType.S2C_ENTITY_DELETE:
                            evictVisualPosCache(payload.id);
                            s.entities.delete(payload.id);
                            break;
                        case MessageType.S2C_LOBBY_JOINED:
                            // On a une réponse du serveur, on annule le timeout de join
                            if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
                            if (payload.success) {
                                s.status = AppStatus.IN_LOBBY;
                                s.multiplayer.lobbyId = payload.lobbyId;
                                s.multiplayer.selfPlayerId = payload.playerId;
                                s.multiplayer.maxPlayers = payload.maxPlayers;
                                s.multiplayer.lobbyJoinError = null;
                                if (this.pendingAIQuickStart) {
                                    shouldAutoStartAI = true;
                                }
                            } else {
                                s.status = AppStatus.CONNECTED;
                                const reasons = ["Lobby full", "Game already started", "Lobby not found"];
                                s.multiplayer.lobbyJoinError = reasons[payload.reason - 1] || "Failed to join lobby";
                                s.multiplayer.lobbyCode = null;
                                if (this.pendingAIQuickStart) {
                                    clearPendingAIQuickStart = true;
                                }

                                // Si le lobby est fermé ou inexistant, on le marque inactif pour griser le bouton
                                if (payload.reason === 2 || payload.reason === 3) {
                                    s.multiplayer.inactiveLobbies.add(payload.lobbyId);
                                }
                            }
                            break;
                        case MessageType.S2C_LOBBY_STATUS:
                            if (!payload.exists || payload.started) {
                                s.multiplayer.inactiveLobbies.add(payload.lobbyId);
                            }
                            break;
                        case MessageType.S2C_START_LOAD:
                            s.showWorldLoading = true;
                            break;
                        case MessageType.S2C_START_END:
                            s.showWorldLoading = false;
                            break;
                        case MessageType.S2C_MAP_CONFIG:
                            s.map.seed = payload.seed;
                            s.map.radius = payload.radius;
                            s.map.islandCount = payload.islandCount;
                            s.map.tiles = [];
                            s.mapLoad = {
                                totalTiles: payload.tileCount ?? 0,
                                troopModelsReady: s.mapLoad.troopModelsReady,
                                awaitingServerStart: s.mapLoad.awaitingServerStart,
                                localReadySent: s.mapLoad.localReadySent,
                            };
                            break;
                        case MessageType.S2C_TROOP_MODELS: {
                            s.mapLoad = { ...s.mapLoad, troopModelsReady: true };
                            break;
                        }
                        case MessageType.S2C_CHAT_LIST:
                            if (payload.messages) s.chat = payload.messages;
                            break;
                        case MessageType.S2C_CHAT_NEW:
                            if (payload.message) {
                                s.chat = [...s.chat, payload.message];
                                if (s.chat.length > 50) s.chat = s.chat.slice(-50);
                            }
                            break;
                        case MessageType.S2C_REGION_LIST:
                            // description statique d'une region (envoyée 1x par region au join)
                            s.regions.set(payload.regionId, {
                                campIds: payload.campIds,
                                colorR: payload.colorR,
                                colorG: payload.colorG,
                                colorB: payload.colorB,
                                centerX: payload.centerX,
                                centerZ: payload.centerZ,
                                controllingPlayerId: payload.controllingPlayerId
                            });
                            break;
                        case MessageType.S2C_REGION_CONTROL: {
                            // mise à jour ciblée du joueur en contrôle total (ou 0 = aucun)
                            const region = s.regions.get(payload.regionId);
                            if (region) {
                                s.regions.set(payload.regionId, { ...region, controllingPlayerId: payload.controllingPlayerId });
                            }
                            break;
                        }
                        case MessageType.S2C_CAMP_ENTITIES:
                            s.camps.set(payload.campId, {
                                x: payload.x,
                                y: payload.y,
                                z: payload.z,
                                troopIds: payload.troopIds,
                                otherIds: payload.otherIds,
                                ownerId: payload.ownerId,
                                captureProgress: payload.captureProgress,
                                capturingPlayerId: payload.capturingPlayerId,
                                campType: payload.campType ?? 0,
                                recruitmentCooldownRemaining: payload.recruitmentCooldownRemaining ?? 0,
                                recruitmentCooldownTotal: payload.recruitmentCooldownTotal ?? 0,
                                troopPriceMultiplier: payload.troopPriceMultiplier ?? 1
                            });
                            break;
                        case MessageType.S2C_TROOP_CREATE:
                            // ajoute l'entité et les stats de la troupe
                            if (!payload.entityState.collision) {
                                payload.entityState.bbHalfX = 0;
                                payload.entityState.bbHalfY = 0;
                                payload.entityState.bbHalfZ = 0;
                            }
                            s.entities.set(payload.entityState.id, payload.entityState);
                            s.troops.set(payload.troopState.id, payload.troopState);
                            break;
                        case MessageType.S2C_TROOP_UPDATE: {
                            // met à jour les stats de la troupe
                            const prevTroop = s.troops.get(payload.id);
                            if (prevTroop && payload.hp < prevTroop.hp) {
                                SoundManager.playSound('hit');
                            }
                            s.troops.set(payload.id, payload);
                            break;
                        }
                        case MessageType.S2C_TROOP_DELETE:
                            // supprime de entities et troops
                            evictVisualPosCache(payload.id);
                            s.entities.delete(payload.id);
                            s.troops.delete(payload.id);
                            break;
                        case MessageType.S2C_TROOP_STAT_UPDATE: {
                            // met à jour une stat individuelle
                            const troop = s.troops.get(payload.id);
                            if (troop) {
                                const statMap: Record<number, keyof import('@/network/client/messageTypes').TroopState> = {
                                    0: 'price', 1: 'hp', 2: 'maxHp', 3: 'damage',
                                    4: 'hitSpeed', 5: 'buildTime', 6: 'walkSpeed', 7: 'range'
                                };
                                const key = statMap[payload.statType];
                                if (key) {
                                    if (key === 'hp' && payload.value < troop.hp) {
                                        SoundManager.playSound('hit');
                                    }
                                    s.troops.set(payload.id, { ...troop, [key]: payload.value });
                                }
                            }
                            break;
                        }
                        case MessageType.S2C_GAME_PREPARE:
                            // Le serveur annonce le début imminent. On affiche le loading
                            // et on confirme via C2S_GAME_LOADED dès que possible.
                            console.log("[Network] S2C_GAME_PREPARE received, waiting for local load before LOADED.");
                            this.gameLoadedAckSent = false;
                            s.showWorldLoading = true;
                            s.mapLoad = { ...s.mapLoad, awaitingServerStart: true, localReadySent: false };
                            break;
                        case MessageType.S2C_GAME_START:
                            console.log("[Network] S2C_GAME_START received! Transitioning to PLAYING status.");
                            this.gameLoadedAckSent = false;
                            s.status = AppStatus.PLAYING;
                            s.gameStarted = true;
                            s.showStartMessage = true;
                            s.showWorldLoading = false;
                            s.mapLoad = { ...s.mapLoad, awaitingServerStart: false };
                            s.lobbyCountdown = null;
                            break;
                        case MessageType.S2C_GAME_END:
                            this.resetCapturePacketProbe();
                            queueMicrotask(() => {
                                import('@/store/authStore').then(({ authStore }) => {
                                    authStore.refreshUser().catch(() => { /* ignore */ });
                                });
                            });
                            s.status = AppStatus.GAME_END;
                            s.gameStarted = false;
                            s.showStartMessage = false;
                            s.captureStatusMessage = null;
                            s.captureStatusProgress = 0;
                            s.winnerId = payload.winnerId;
                            s.gameEndReason = payload.reason ?? null;
                            s.entities.clear();
                            s.troops.clear();
                            s.camps.clear();
                            s.regions.clear();
                            s.pendingShipLaunch = null;
                            s.pendingShipAttack = null;
                            s.pendingTroopSend = null;
                            s.selectedTroopIds = new Set();
                            s.troopGroups = {};
                            s.eliminatedPlayers = new Set();
                            s.skills = [];
                            break;
                        case MessageType.S2C_LOBBY_COUNTDOWN:
                            s.lobbyCountdown = payload.secondsLeft === -1 ? null : payload.secondsLeft;
                            break;
                        case MessageType.S2C_WEATHER_CHANGE:
                            s.weather.current = payload.weatherId;
                            break;
                        case MessageType.S2C_TIME_UPDATE:
                            s.timeOfDay = payload.timeOfDay;
                            break;
                        case MessageType.S2C_PLAYER_GOLD_UPDATE:
                            const current = s.players.get(payload.playerId) || { gold: 0 };
                            s.players.set(payload.playerId, { ...current, gold: payload.gold });
                            break;
                        case MessageType.S2C_PLAYER_ELIMINATED: {
                            const next = new Set(s.eliminatedPlayers);
                            next.add(payload.playerId);
                            s.eliminatedPlayers = next;
                            break;
                        }
                        case MessageType.S2C_GAME_CONFIG:
                            s.gameConfig = {
                                troopPrices: payload.troopPrices,
                                goldPerCamp: payload.goldPerCamp,
                                incomeInterval: payload.incomeInterval,
                            };
                            break;
                        case MessageType.S2C_INCOME_TIMER:
                            s.nextIncomeIn = payload.timeUntilNextIncome;
                            break;
                        case MessageType.S2C_VR_PLAYER_UPDATE:
                            if (payload.isActive) {
                                s.vrPlayers.set(payload.playerId, payload);
                            } else {
                                s.vrPlayers.delete(payload.playerId);
                            }
                            break;
                        case MessageType.S2C_EFFECT_CREATE: {
                            this.addVisualEffect(s, payload);

                            if (payload.effectId === EffectType.MAGIC || payload.effectId === EffectType.HEAL || payload.effectId === EffectType.POISON) {
                                SoundManager.playSound('spell');
                            }
                            break;
                        }
                        case MessageType.S2C_LOBBY_CODE:
                            s.multiplayer.lobbyCode = payload.code;
                            break;
                        case MessageType.S2C_LOBBY_PLAYERS:
                            s.multiplayer.players = payload.players;
                            break;
                        case MessageType.S2C_SKILL_COOLDOWN_UPDATE:
                            s.skillCooldowns.set(payload.skillId, {
                                remaining: payload.remaining,
                                total: payload.total
                            });
                            break;
                        case MessageType.S2C_SKILL_LIST:
                            s.skills = payload.skills ?? [];
                            break;
                    }
                }
            });

            if (clearPendingAIQuickStart) {
                this.pendingAIQuickStart = false;
            }
            if (shouldAutoStartAI) {
                this.pendingAIQuickStart = false;
                this.startLobby();
            }

            const hasGameStart = reactUpdates.some(u => u.type === MessageType.S2C_GAME_START);
            if (hasGameStart) {
                setTimeout(() => {
                    this.updateState(st => { st.showStartMessage = false; });
                }, 5700);
            }
        }
    }

    // spawn progressif : expose TILES_PER_FRAME tiles par frame dans le state React
    private scheduleTileFlush() {
        if (this.tileFlushRaf !== null || this.tileFlushTimer !== null) return;
        const flush = () => {
            this.tileFlushRaf = null;
            this.tileFlushTimer = null;
            if (this.pendingTiles.length === 0) return;

            const batchSize = document.hidden ? TILES_PER_FRAME * 4 : TILES_PER_FRAME;
            const batch = this.pendingTiles.splice(0, batchSize);
            this.updateState(s => {
                // on crée un nouveau tableau pour déclencher le useMemo dans Terrain
                s.map.tiles = [...s.map.tiles, ...batch];
            });

            // si il reste des tiles, on planifie le prochain flush
            if (this.pendingTiles.length > 0) {
                this.scheduleTileFlush();
            }
        };

        if (document.hidden) {
            this.tileFlushTimer = setTimeout(flush, 0);
        } else {
            this.tileFlushRaf = requestAnimationFrame(flush);
        }
    }

    // envoi de données (via le worker)
    public joinLobby(lobbyId: number) {
        this.startJoinWithTimeout();
        // join via le browser → toujours un lobby normal (les customs ne sont pas listés)
        this.updateState(s => {
            s.multiplayer.isCustomLobby = false;
            s.multiplayer.matchType = 'unranked';
        });
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, lobbyId, true);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.JOIN_LOBBY, data: buffer }, [buffer]);
    }

    public sendChat(message: string) {
        const buffer = encodeChatSend(message);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_CHAT_SEND, data: buffer }, [buffer]);
    }

    private isAlreadyEngaged(): boolean {
        const s = this.state.status;
        return s === AppStatus.WAITING_JOINT || s === AppStatus.IN_LOBBY || s === AppStatus.PLAYING;
    }

    // isCustom=true → lobby privé (onglet Lobby) : non listé dans le browser, pas d'auto-start
    // isCustom=false → lobby normal (browser) : listé publiquement et auto-start à 2 joueurs
    public createLobby(seed: number, radius: number, islandCount: number, maxPlayers: number, isCustom: boolean, aiCount: number = 0, aiDifficulty: AIDifficultyValue = AIDifficulty.HERSIR, biomePercentages: number[] = [], matchType: MatchType = 'unranked') {
        if (this.isAlreadyEngaged()) {
            console.warn(`[gameStore] createLobby ignored: already engaged (status=${this.state.status})`);
            return;
        }
        this.startJoinWithTimeout();
        this.updateState(s => {
            s.multiplayer.isCustomLobby = isCustom;
            s.multiplayer.lobbyCode = null;
            s.multiplayer.matchType = matchType;
        });
        const buffer = encodeLobbyCreate(seed, radius, islandCount, maxPlayers, isCustom, aiCount, aiDifficulty, biomePercentages, matchType);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_LOBBY_CREATE, data: buffer }, [buffer]);
    }

    public setMatchType(matchType: MatchType | null) {
        this.updateState(s => { s.multiplayer.matchType = matchType; });
    }

    public createAIGame(aiDifficulty: AIDifficultyValue) {
        if (this.isAlreadyEngaged()) {
            console.warn(`[gameStore] createAIGame ignored: already engaged (status=${this.state.status})`);
            return;
        }
        this.pendingAIQuickStart = true;
        this.createLobby(Date.now() % 1000000, 100, CUSTOM_ISLAND_COUNT_DISABLED, 2, true, 1, aiDifficulty);
    }

    public joinLobbyByCode(code: string) {
        if (this.isAlreadyEngaged()) {
            console.warn(`[gameStore] joinLobbyByCode ignored: already engaged (status=${this.state.status})`);
            return;
        }
        this.startJoinWithTimeout();
        const lobbyCode = code.trim().toUpperCase();
        // rejoindre par code → forcément un lobby custom
        this.updateState(s => {
            s.multiplayer.isCustomLobby = true;
            s.multiplayer.lobbyCode = lobbyCode;
            s.multiplayer.matchType = s.multiplayer.matchType ?? 'unranked';
        });
        const buffer = encodeLobbyJoinCode(lobbyCode);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_LOBBY_JOIN_CODE, data: buffer }, [buffer]);
    }

    private startJoinWithTimeout() {
        if (this.joinTimeout) clearTimeout(this.joinTimeout);
        this.gameLoadedAckSent = false;
        this.pendingTiles = [];
        this.updateState(s => {
            s.status = AppStatus.WAITING_JOINT;
            s.multiplayer.lobbyJoinError = null;
            s.showWorldLoading = false;
            s.mapLoad = { ...initialGameState.mapLoad };
        });
        // Si le serveur ne répond pas en 5s, on reset l'état
        this.joinTimeout = setTimeout(() => {
            if (this.state.status === AppStatus.WAITING_JOINT) {
                this.updateState(s => {
                    s.status = AppStatus.CONNECTED;
                    s.multiplayer.lobbyJoinError = 'Lobby not found or unavailable';
                    s.multiplayer.matchType = null;
                });
            }
        }, 5000);
    }

    public startLobby() {
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_LOBBY_START, data: new ArrayBuffer(0) });
    }

    public checkLobby(lobbyId: number) {
        if (lobbyId < 0) return;
        const buffer = encodeLobbyCheck(lobbyId);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_LOBBY_CHECK, data: buffer }, [buffer]);
    }

    public leaveLobby() {
        this.pendingAIQuickStart = false;
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_LOBBY_LEAVE, data: new ArrayBuffer(0) });
        this.returnToLobby();
    }

    public sendVRPosition(x: number, y: number, z: number, rotX: number, rotY: number, rotZ: number, isActive: boolean) {
        const buffer = encodeVRPosition(x, y, z, rotX, rotY, rotZ, isActive);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_VR_POSITION, data: buffer }, [buffer]);
    }

    public selectEntity(entityId: number | null) {
        this.updateState(s => {
            s.editor.selectedEntityId = entityId;
            if (entityId !== null) {
                s.selectedCampId = null;
                s.selectedGroundPoint = null;
                s.pendingShipAttack = null;
            }
        });
    }

    public selectCamp(campId: number | null) {
        this.updateState(s => { s.selectedCampId = campId; s.selectedGroundPoint = null; });
    }

    public selectGroundPoint(x: number, z: number) {
        this.updateState(s => { s.selectedGroundPoint = { x, z }; s.selectedCampId = null; });
    }

    public clearGroundPoint() {
        this.updateState(s => { s.selectedGroundPoint = null; });
    }

    // sélectionne un ou plusieurs troops 
    public selectTroops(troopIds: number[]) {
        this.updateState(s => {
            s.selectedTroopIds = new Set(troopIds);
            s.selectedCampId = null;
        });
    }

    // ajoute ou retire une troupe de la sélection courante
    public toggleTroopSelection(troopId: number) {
        this.updateState(s => {
            const next = new Set(s.selectedTroopIds);
            if (next.has(troopId)) next.delete(troopId);
            else next.add(troopId);
            s.selectedTroopIds = next;
        });
    }

    public clearTroopSelection() {
        if (this.state.selectedTroopIds.size === 0) return;
        this.updateState(s => { s.selectedTroopIds = new Set(); });
    }

    // assigne les troupes sélectionnées au groupe num (1-9)
    public setTroopGroup(num: number) {
        const ids = Array.from(this.state.selectedTroopIds);
        if (ids.length === 0) return;
        this.updateState(s => { s.troopGroups = { ...s.troopGroups, [num]: ids }; });
    }

    // sélectionne le groupe num (1-9)
    public selectTroopGroup(num: number) {
        const ids = this.state.troopGroups[num];
        if (!ids || ids.length === 0) return;
        // filtre les troupes toujours en vie
        const alive = ids.filter(id => this.state.troops.has(id));
        if (alive.length === 0) return;
        this.selectTroops(alive);
    }

    // envoie un ordre de déplacement libre pour les troupes sélectionnées
    public sendTroopMoveTo(targetX: number, targetZ: number, mode: number = 0) {
        const ids = Array.from(this.state.selectedTroopIds);
        if (ids.length === 0) return;
        const buffer = encodeTroopMoveTo(ids, targetX, targetZ, mode);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_TROOP_MOVE_TO, data: buffer }, [buffer]);
    }

    // stop immédiat des troupes sélectionnées
    public stopSelectedTroops() {
        this.sendTroopMoveTo(0, 0, 1);
    }

    public selectedTroopsOnCamp(campId: number): number[] {
        const camp = this.state.camps.get(campId);
        if (!camp) return [];

        const isLooseTroopAtCamp = (troopId: number): boolean => {
            const troop = this.state.troops.get(troopId);
            const entity = this.state.entities.get(troopId);
            if (!troop || !entity || troop.campId !== -1) return false;

            const dx = entity.x - camp.x;
            const dz = entity.z - camp.z;
            return dx * dx + dz * dz <= 18 * 18;
        };

        const ids: number[] = [];
        for (const troopId of this.state.selectedTroopIds) {
            const troop = this.state.troops.get(troopId);
            if (!troop) continue;
            const isAttachedToCamp = troop.campId === campId && camp.troopIds.includes(troopId);
            if (!isAttachedToCamp && !isLooseTroopAtCamp(troopId)) continue;
            ids.push(troopId);
        }
        if (ids.length > 0) return ids;

        const campTroopIds = camp.troopIds.filter((troopId) => {
            const troop = this.state.troops.get(troopId);
            return troop?.campId === campId;
        });
        const knownCampTroops = new Set(campTroopIds);
        const looseTroopIds: number[] = [];
        for (const troopId of this.state.troops.keys()) {
            if (knownCampTroops.has(troopId)) continue;
            if (isLooseTroopAtCamp(troopId)) looseTroopIds.push(troopId);
        }

        return [...campTroopIds, ...looseTroopIds];
    }

    public startShipDestinationSelection(fromPortId: number, boatType: number) {
        const troopIds = this.selectedTroopsOnCamp(fromPortId);
        if (troopIds.length === 0) return;
        this.updateState(s => {
            s.pendingShipLaunch = { fromPortId, boatType, troopIds };
            s.selectedCampId = null;
        });
    }

    public launchShipFromPort(fromPortId: number, boatType: number) {
        const troopIds = this.selectedTroopsOnCamp(fromPortId);
        if (troopIds.length === 0) return;
        this.sendCampSendTroops(fromPortId, -1, 2, boatType, troopIds);
        this.updateState(s => { s.selectedCampId = null; });
    }

    public cancelShipDestinationSelection() {
        this.updateState(s => { s.pendingShipLaunch = null; });
    }

    public selectShipForAttack(shipId: number) {
        this.updateState(s => {
            s.pendingShipAttack = { shipId };
            s.editor.selectedEntityId = shipId;
            s.selectedCampId = null;
            s.selectedGroundPoint = null;
        });
    }

    public cancelShipAttack() {
        this.updateState(s => { s.pendingShipAttack = null; });
    }

    public sendShipOrder(targetCampId: number, targetX: number = 0, targetZ: number = 0) {
        const pending = this.state.pendingShipAttack;
        if (!pending) return;
        const buffer = encodeShipOrder(pending.shipId, targetCampId, targetX, targetZ);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_SHIP_ORDER, data: buffer }, [buffer]);
        this.updateState(s => { s.pendingShipAttack = null; });
    }

    public sendShipMoveTo(targetX: number, targetZ: number) {
        this.sendShipOrder(-2, targetX, targetZ);
    }

    public sendShipToPort(toPortId: number) {
        const pending = this.state.pendingShipLaunch;
        if (!pending || pending.fromPortId === toPortId) return;
        this.sendCampSendTroops(pending.fromPortId, toPortId, 2, pending.boatType, pending.troopIds);
        this.updateState(s => { s.pendingShipLaunch = null; });
    }

    public disembarkTransportShip(shipId: number) {
        this.sendCampSendTroops(-1, -1, 3, shipId, []);
        this.updateState(s => {
            if (s.editor.selectedEntityId === shipId) {
                s.editor.selectedEntityId = null;
            }
        });
    }

    public startTroopSendSelection(fromCampId: number) {
        this.updateState(s => {
            s.pendingTroopSend = { fromCampId, toCampId: null };
            s.selectedCampId = null;
            s.pendingShipLaunch = null;
            s.pendingShipAttack = null;
        });
    }

    public setTroopSendDestination(toCampId: number) {
        this.updateState(s => {
            if (s.pendingTroopSend) {
                s.pendingTroopSend = { ...s.pendingTroopSend, toCampId };
            }
        });
    }

    public cancelTroopSend() {
        this.updateState(s => { s.pendingTroopSend = null; s.pendingTroopSendReverse = null; });
    }

    public startTroopSendReverse(toCampId: number) {
        this.updateState(s => {
            s.pendingTroopSendReverse = { toCampId };
            s.selectedCampId = null;
            s.pendingShipLaunch = null;
            s.pendingShipAttack = null;
        });
    }

    public setTroopSendReverseSource(fromCampId: number) {
        this.updateState(s => {
            if (s.pendingTroopSendReverse) {
                s.pendingTroopSend = {
                    fromCampId,
                    toCampId: s.pendingTroopSendReverse.toCampId,
                    x: s.pendingTroopSendReverse.x,
                    z: s.pendingTroopSendReverse.z
                };
                s.pendingTroopSendReverse = null;
            }
        });
    }

    public confirmTroopSend(fromCampId: number, toCampId: number, counts: Record<number, number>, destX?: number, destZ?: number) {
        const camp = this.state.camps.get(fromCampId);
        if (!camp) return;

        let targetX = destX;
        let targetZ = destZ;

        if (toCampId !== -1) {
            const destCamp = this.state.camps.get(toCampId);
            if (!destCamp) return;
            targetX = destCamp.x;
            targetZ = destCamp.z;
        }

        if (targetX === undefined || targetZ === undefined) return;

        const toSend: number[] = [];
        const sentByType: Record<number, number> = {};
        for (const troopId of camp.troopIds) {
            const troop = this.state.troops.get(troopId);
            if (!troop) continue;
            const type = troop.troopType;
            const wanted = counts[type] ?? 0;
            const sent = sentByType[type] ?? 0;
            if (sent < wanted) {
                toSend.push(troopId);
                sentByType[type] = sent + 1;
            }
        }

        if (toSend.length > 0) {
            for (let i = 0; i < toSend.length; i += 50) {
                const batch = toSend.slice(i, i + 50);
                const buffer = encodeTroopMoveTo(batch, targetX, targetZ, 0);
                this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_TROOP_MOVE_TO, data: buffer }, [buffer]);
            }
        }

        this.updateState(s => { s.pendingTroopSend = null; });
    }

    public sendCampInteract(campId: number, actionType: number, troopType: number = 0) {
        const buffer = encodeCampInteract(campId, actionType, troopType);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_CAMP_INTERACT, data: buffer }, [buffer]);
    }

    public sendCampSendTroops(fromCampId: number, toCampId: number, mode: number = 0, count: number = 0, troopIds: number[] = []) {
        const buffer = encodeCampSendTroops(fromCampId, toCampId, mode, count, troopIds);
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_CAMP_SEND_TROOPS, data: buffer }, [buffer]);
    }

    public triggerEffect(effectId: number, entityId: number = -1, x: number = 0, y: number = 0, z: number = 0, duration: number = 1.0) {
        this.updateState(s => {
            const id = Math.max(0, ...Array.from(s.effects.keys())) + 1;
            s.effects.set(id, {
                effectId,
                entityId,
                x, y, z,
                duration,
                id,
                startTime: Date.now() / 1000
            });
        });
    }

    public useSkill(skillId: number) {
        const buffer = encodeUseSkill(skillId, Array.from(this.state.selectedTroopIds));
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_USE_SKILL, data: buffer }, [buffer]);
    }

    // met à jour l'état immutable et notifie les listeners
    public confirmGameLoaded() {
        if (!this.state.mapLoad.awaitingServerStart || this.gameLoadedAckSent) return;
        this.gameLoadedAckSent = true;
        this.worker.postMessage({ type: 'SEND', msgType: MessageType.C2S_GAME_LOADED, data: new ArrayBuffer(0) });
        this.updateState(s => {
            s.mapLoad = { ...s.mapLoad, localReadySent: true };
        });
    }

    public updateState(updater: (state: GameState) => void) {
        const newState: GameState = {
            ...this.state,
            multiplayer: {
                ...this.state.multiplayer,
                inactiveLobbies: new Set(this.state.multiplayer.inactiveLobbies)
            },
            map: { ...this.state.map },
            entities: new Map(this.state.entities),
            troops: new Map(this.state.troops),
            camps: new Map(this.state.camps),
            regions: new Map(this.state.regions),
            players: this.state.players ? new Map(this.state.players) : new Map(),
            vrPlayers: this.state.vrPlayers ? new Map(this.state.vrPlayers) : new Map(),
            effects: new Map(this.state.effects),
            selectedTroopIds: new Set(this.state.selectedTroopIds),
            troopGroups: { ...this.state.troopGroups },
            skillCooldowns: new Map(this.state.skillCooldowns)
        };
        updater(newState);
        if (this.areMapsShallowEqual(this.state.entities, newState.entities)) newState.entities = this.state.entities;
        if (this.areMapsShallowEqual(this.state.troops, newState.troops)) newState.troops = this.state.troops;
        if (this.areMapsShallowEqual(this.state.camps, newState.camps)) newState.camps = this.state.camps;
        if (this.areMapsShallowEqual(this.state.regions, newState.regions)) newState.regions = this.state.regions;
        if (this.areMapsShallowEqual(this.state.players, newState.players)) newState.players = this.state.players;
        if (this.areMapsShallowEqual(this.state.vrPlayers, newState.vrPlayers)) newState.vrPlayers = this.state.vrPlayers;
        if (this.areMapsShallowEqual(this.state.effects, newState.effects)) newState.effects = this.state.effects;
        if (this.areSetsShallowEqual(this.state.selectedTroopIds, newState.selectedTroopIds)) newState.selectedTroopIds = this.state.selectedTroopIds;
        if (this.areSetsShallowEqual(this.state.multiplayer.inactiveLobbies, newState.multiplayer.inactiveLobbies)) {
            newState.multiplayer.inactiveLobbies = this.state.multiplayer.inactiveLobbies;
        }
        this.state = newState;
        this.notifyListeners();
    }

    public subscribe(listener: (state: GameState) => void) {
        this.listeners.push(listener);
        listener(this.state);
        return () => { this.listeners = this.listeners.filter(l => l !== listener); };
    }

    public destroy() {
        if (this.maintenanceInterval !== null) {
            clearInterval(this.maintenanceInterval);
            this.maintenanceInterval = null;
        }
        if (this.joinTimeout) {
            clearTimeout(this.joinTimeout);
            this.joinTimeout = null;
        }
        if (this.tileFlushRaf !== null) {
            cancelAnimationFrame(this.tileFlushRaf);
            this.tileFlushRaf = null;
        }
        if (this.tileFlushTimer !== null) {
            clearTimeout(this.tileFlushTimer);
            this.tileFlushTimer = null;
        }
        this.worker.onmessage = null;
        this.worker.terminate();
        this.listeners = [];
    }

    private notifyListeners() {
        if (this.notificationsSuspended) return;
        this.listeners.forEach(l => l(this.state));
    }

    public suspendNotifications() { this.notificationsSuspended = true; }
    public resumeNotifications() { this.notificationsSuspended = false; this.notifyListeners(); }

    public resetState(keepLobby = false) {
        this.gameLoadedAckSent = false;
        if (keepLobby) {
            this.state = { ...this.state, entities: new Map(), troops: new Map(), regions: new Map(this.state.regions), pendingShipLaunch: null, map: { ...this.state.map } };
        } else {
            this.state = {
                ...initialGameState,
                multiplayer: { ...initialGameState.multiplayer },
                entities: new Map(),
                troops: new Map(),
                camps: new Map(),
                regions: new Map(),
                effects: new Map(),
                pendingShipLaunch: null,
                skillCooldowns: new Map()
            };
        }
        this.notifyListeners();
    }

    public returnToLobby() {
        this.pendingAIQuickStart = false;
        this.gameLoadedAckSent = false;
        this.resetCapturePacketProbe();
        // vider le buffer de spawn progressif
        this.pendingTiles = [];
        if (this.tileFlushRaf !== null) {
            cancelAnimationFrame(this.tileFlushRaf);
            this.tileFlushRaf = null;
        }
        if (this.tileFlushTimer !== null) {
            clearTimeout(this.tileFlushTimer);
            this.tileFlushTimer = null;
        }
        this.updateState(s => {
            s.status = AppStatus.CONNECTED;
            s.gameStarted = false;
            s.showStartMessage = false;
            s.captureStatusMessage = null;
            s.captureStatusProgress = 0;
            s.showWorldLoading = false;
            s.winnerId = null;
            s.gameEndReason = null;
            s.lobbyCountdown = null;
            s.entities.clear();
            s.troops.clear();
            s.camps.clear();
            s.regions.clear();
            s.pendingShipLaunch = null;
            s.pendingShipAttack = null;
            s.players.clear();
            if (s.vrPlayers) s.vrPlayers.clear();
            if (s.effects) s.effects.clear();
            if (s.skillCooldowns) s.skillCooldowns.clear();
            s.chat = [];
            s.multiplayer.lobbyId = null;
            s.multiplayer.selfPlayerId = null;
            s.multiplayer.isCustomLobby = false;
            s.multiplayer.lobbyCode = null;
            s.multiplayer.matchType = null;
            s.weather.current = 0;
            s.timeOfDay = 0.75;
            s.map = { ...initialGameState.map };
            s.mapLoad = { ...initialGameState.mapLoad };
        });
    }


    public addEntity(modelPath: string): number {
        const id = Math.max(0, ...Array.from(this.state.entities.keys())) + 1;
        this.updateState(s => {
            s.entities.set(id, {
                id, x: 0, y: 0, z: 0,
                rotX: 0, rotY: 0, rotZ: 0, scale: 1, animId: 0, modelPath,
                destX: 0, destY: 0, destZ: 0, velX: 0, velY: 0, velZ: 0, finalAnimId: -1,
                collision: false,
                bbHalfX: 0,
                bbHalfY: 0,
                bbHalfZ: 0
            });
            s.editor.selectedEntityId = id;
        });
        return id;
    }

    public updateEntity(id: number, changes: Partial<import('@/network/client/messageTypes').EntityState>) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, ...changes });
        });
    }

    public deleteEntity(id: number) {
        this.updateState(s => {
            s.entities.delete(id);
            if (s.editor.selectedEntityId === id) s.editor.selectedEntityId = null;
        });
    }

    public renameEntity(id: number, newName: string) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) {
                const finalName = newName.endsWith('.glb') ? newName : `${newName}.glb`;
                s.entities.set(id, { ...e, modelPath: finalName });
            }
        });
    }

    public duplicateEntity(id: number) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) {
                const newId = Math.max(0, ...Array.from(s.entities.keys())) + 1;
                s.entities.set(newId, {
                    ...e,
                    id: newId,
                    x: e.x + 2, // décalage pour visibilité
                    z: e.z + 2,
                    destX: e.x + 2,
                    destZ: e.z + 2
                });
                s.editor.selectedEntityId = newId;
            }
        });
    }

    public setWeather(weatherId: number) {
        this.updateState(s => {
            s.weather.current = weatherId;
        });
    }

    public toggleAr(force?: boolean) {
        this.updateState(s => {
            s.arMode = force !== undefined ? force : !s.arMode;
        });
    }

    public toggleDebugExpansion(force?: boolean) {
        this.updateState(s => {
            s.debugExpanded = force !== undefined ? force : !s.debugExpanded;
        });
    }

    public setOption<K extends keyof import('@/store/stateTypes').ClientOptions>(key: K, value: import('@/store/stateTypes').ClientOptions[K]) {
        this.updateState(s => {
            s.options[key] = value;
            PreferencesService.save(s.options);
        });
    }
}

export const game = new Game();

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        game.destroy();
    });
}
