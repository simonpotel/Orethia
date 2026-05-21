import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { authStore } from '@/store/authStore';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { CUSTOM_ISLAND_COUNT_DISABLED } from '@/network/client/messageTypes';

export type QueueStatus = {
    queueSize: number;
    forceStartInMs: number | null;
};

export type MatchmakingPhase =
    | 'connecting'
    | 'queued'
    | 'matched'
    | 'creating_lobby'
    | 'joining_lobby'
    | 'waiting_players'
    | 'in_lobby'
    | 'failed';

export type MatchmakingError = {
    reason: string;
    requeued: boolean;
};

export type MatchmakingState = {
    status: string;
    elapsedSeconds: number;
    queueStatus: QueueStatus | null;
    matchFound: boolean;
    phase: MatchmakingPhase;
    lastError: MatchmakingError | null;
};

// Texte présenté à l'utilisateur pour chaque raison renvoyée par le serveur.
// Reste explicite : on veut que l'user comprenne ce qui s'est passé.
const REASON_LABELS: Record<string, string> = {
    timeout: 'Le match a expiré (un joueur n\'a pas répondu)',
    join_failed: 'Impossible de rejoindre le lobby',
    host_did_not_create: 'L\'hôte n\'a pas créé le lobby',
    guest_did_not_join: 'L\'adversaire n\'a pas rejoint',
    'Opponent disconnected': 'Adversaire déconnecté',
};
function describeReason(reason: string): string {
    return REASON_LABELS[reason] ?? `Erreur: ${reason}`;
}

export function useMatchmaking(mode: 'ranked' | 'unranked' | null): MatchmakingState {
    const [status, setStatus] = useState('Connecting...');
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
    const [matchFound, setMatchFound] = useState(false);
    const [phase, setPhase] = useState<MatchmakingPhase>('connecting');
    const [lastError, setLastError] = useState<MatchmakingError | null>(null);
    const matchIdRef = useRef<string | null>(null);
    const isHostRef = useRef(false);
    const socketRef = useRef<Socket | null>(null);
    const startRequestedRef = useRef(false);
    const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const joinWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const matchPlayerCountRef = useRef<number>(2);
    const lobbyCreatedRef = useRef(false);
    const matchJoinedReportedRef = useRef(false);

    useEffect(() => {
        if (!mode) return;

        setStatus('Connecting...');
        setElapsedSeconds(0);
        setQueueStatus(null);
        setMatchFound(false);
        setPhase('connecting');
        setLastError(null);
        matchIdRef.current = null;
        isHostRef.current = false;
        startRequestedRef.current = false;
        matchPlayerCountRef.current = 2;
        lobbyCreatedRef.current = false;
        matchJoinedReportedRef.current = false;

        let cancelled = false;
        let ws: Socket | null = null;
        const init = async () => {
            const token = await authStore.getValidAccessToken();
            if (cancelled) return;
            if (!token) {
                setStatus('Auth required');
                setPhase('failed');
                return;
            }
            const host = import.meta.env.VITE_AUTH_SERVER_HOST || 'http://localhost:3043';
            ws = io(`${host}/matchmaking`, {
                transports: ['websocket'],
                auth: { token },
                reconnection: false,
            });
            if (cancelled) { ws.disconnect(); ws = null; return; }
            socketRef.current = ws;

            ws.on('connect', () => setStatus('Authenticating...'));
            ws.on('connect_error', (err) => { setStatus(`Error: ${err.message}`); setPhase('failed'); });
            ws.on('disconnect', (reason) => { if (!matchIdRef.current) setStatus(`Disconnected: ${reason}`); });

            ws.on('queue_ready', () => {
                if (matchIdRef.current) return;
                setStatus(`In queue: ${mode.toUpperCase()}`);
                setPhase('queued');
                ws!.emit('join_queue', { type: mode });
            });

            ws.on('queue_status', (payload: QueueStatus) => setQueueStatus(payload));

            ws.on('match_found_host', (payload: { matchId: string; type: string; playerCount: number }) => {
                matchIdRef.current = payload.matchId;
                isHostRef.current = true;
                matchPlayerCountRef.current = payload.playerCount;
                setMatchFound(true);
                setPhase('creating_lobby');
                setStatus('Match found! Creating lobby...');
                game.createLobby(Date.now() % 10000, 100, CUSTOM_ISLAND_COUNT_DISABLED, payload.playerCount, true);
            });

            ws.on('match_found_guest', (payload: { matchId: string; type: string; playerCount: number }) => {
                matchIdRef.current = payload.matchId;
                isHostRef.current = false;
                matchPlayerCountRef.current = payload.playerCount;
                setMatchFound(true);
                setPhase('matched');
                setStatus('Match found! Waiting for host...');
            });

            ws.on('match_ready', (payload: { code: string }) => {
                setPhase('joining_lobby');
                setStatus('Joining lobby...');
                game.joinLobbyByCode(payload.code);
                // Watchdog : si on n'arrive pas IN_LOBBY dans 5s, signaler l'échec
                if (joinWatchdogRef.current) clearTimeout(joinWatchdogRef.current);
                joinWatchdogRef.current = setTimeout(() => {
                    if (matchIdRef.current && socketRef.current?.connected) {
                        socketRef.current.emit('match_join_failed', {
                            matchId: matchIdRef.current,
                            reason: 'join_failed',
                        });
                    }
                }, 5000);
            });

            // Erreur d'appairage côté serveur (pas encore en match)
            ws.on('match_error', (payload: { reason: string }) => {
                if (matchIdRef.current) return;
                setStatus(`Match failed: ${describeReason(payload.reason)}`);
                setMatchFound(false);
                setPhase('queued');
                setLastError({ reason: payload.reason, requeued: false });
                if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = setTimeout(() => {
                    retryTimeoutRef.current = null;
                    if (ws?.connected) ws.emit('join_queue', { type: mode });
                }, 2000);
            });

            // Échec d'un match en cours d'établissement : le serveur nous re-queue automatiquement
            ws.on('match_failed', (payload: { reason: string; requeued: boolean }) => {
                setLastError({ reason: payload.reason, requeued: !!payload.requeued });
                setStatus(payload.requeued
                    ? `${describeReason(payload.reason)} — recherche d'une nouvelle partie...`
                    : `${describeReason(payload.reason)}`);
                setMatchFound(false);
                matchIdRef.current = null;
                isHostRef.current = false;
                lobbyCreatedRef.current = false;
                startRequestedRef.current = false;
                matchJoinedReportedRef.current = false;
                if (joinWatchdogRef.current) { clearTimeout(joinWatchdogRef.current); joinWatchdogRef.current = null; }
                setPhase(payload.requeued ? 'queued' : 'failed');
            });
        };
        init();

        const timer = setInterval(() => setElapsedSeconds((t) => t + 1), 1000);

        return () => {
            cancelled = true;
            clearInterval(timer);
            if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = null;
            }
            if (joinWatchdogRef.current) {
                clearTimeout(joinWatchdogRef.current);
                joinWatchdogRef.current = null;
            }
            if (ws) {
                ws.emit('leave_queue');
                ws.disconnect();
            }
            socketRef.current = null;
        };
    }, [mode]);

    useEffect(() => {
        if (!mode) return;

        const unsubscribe = game.subscribe((state) => {
            const ws = socketRef.current;

            // Host : émettre match_lobby_created dès que le lobby a un code, mais NE PAS
            // déconnecter le socket matchmaking tant que tous les joueurs n'ont pas rejoint.
            if (matchFound && matchIdRef.current && ws?.connected && isHostRef.current && !lobbyCreatedRef.current) {
                if (state.multiplayer.lobbyCode && state.multiplayer.isCustomLobby) {
                    lobbyCreatedRef.current = true;
                    ws.emit('match_lobby_created', {
                        matchId: matchIdRef.current,
                        code: state.multiplayer.lobbyCode,
                    });
                    setPhase('waiting_players');
                    setStatus('Waiting for other players...');
                }
            }

            // Tout joueur (host + guest) qui atteint IN_LOBBY confirme via match_joined
            if (state.status === AppStatus.IN_LOBBY && state.multiplayer.isCustomLobby) {
                if (joinWatchdogRef.current) {
                    clearTimeout(joinWatchdogRef.current);
                    joinWatchdogRef.current = null;
                }
                if (matchIdRef.current && ws?.connected && !matchJoinedReportedRef.current) {
                    matchJoinedReportedRef.current = true;
                    ws.emit('match_joined', { matchId: matchIdRef.current });
                }
                setPhase('in_lobby');
                if (state.multiplayer.players.length === matchPlayerCountRef.current
                    && state.multiplayer.selfPlayerId === state.multiplayer.players[0].id) {
                    if (!startRequestedRef.current) {
                        startRequestedRef.current = true;
                        setTimeout(() => game.startLobby(), 500);
                    }
                }
            }
        });
        return unsubscribe;
    }, [mode, matchFound]);

    return { status, elapsedSeconds, queueStatus, matchFound, phase, lastError };
}
