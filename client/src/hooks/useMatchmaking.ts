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

export type MatchmakingState = {
    status: string;
    elapsedSeconds: number;
    queueStatus: QueueStatus | null;
    matchFound: boolean;
};

export function useMatchmaking(mode: 'ranked' | 'unranked' | null): MatchmakingState {
    const [status, setStatus] = useState('Connecting...');
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
    const [matchFound, setMatchFound] = useState(false);
    const matchIdRef = useRef<string | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const startRequestedRef = useRef(false);
    const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const matchPlayerCountRef = useRef<number>(2);
    const lobbyCreatedRef = useRef(false);

    useEffect(() => {
        if (!mode) return;

        setStatus('Connecting...');
        setElapsedSeconds(0);
        setQueueStatus(null);
        setMatchFound(false);
        matchIdRef.current = null;
        startRequestedRef.current = false;
        matchPlayerCountRef.current = 2;
        lobbyCreatedRef.current = false;

        let cancelled = false;
        let ws: Socket | null = null;
        const init = async () => {
            const token = await authStore.getValidAccessToken();
            if (cancelled) return;
            if (!token) {
                setStatus('Auth required');
                return;
            }
            const host = import.meta.env.VITE_AUTH_SERVER_HOST || 'http://localhost:3043';
            ws = io(`${host}/matchmaking`, {
                transports: ['websocket'],
                auth: { token },
                reconnection: false, // on gère la reconnexion manuellement
            });
            if (cancelled) { ws.disconnect(); ws = null; return; }
            socketRef.current = ws;

            ws.on('connect', () => setStatus('Authenticating...'));
            ws.on('connect_error', (err) => setStatus(`Error: ${err.message}`));
            ws.on('disconnect', (reason) => { if (!matchIdRef.current) setStatus(`Disconnected: ${reason}`); });

            ws.on('queue_ready', () => {
                // Ne pas rejoindre la file si un match est déjà en cours
                if (matchIdRef.current) return;
                setStatus(`In queue: ${mode.toUpperCase()}`);
                ws!.emit('join_queue', { type: mode });
            });

            ws.on('queue_status', (payload: QueueStatus) => setQueueStatus(payload));

            ws.on('match_found_host', (payload: { matchId: string; type: string; playerCount: number }) => {
                matchIdRef.current = payload.matchId;
                matchPlayerCountRef.current = payload.playerCount;
                setMatchFound(true);
                setStatus('Match found! Preparing...');
                game.createLobby(Date.now() % 10000, 100, CUSTOM_ISLAND_COUNT_DISABLED, payload.playerCount, true);
            });

            ws.on('match_found_guest', (payload: { matchId: string; type: string; playerCount: number }) => {
                matchIdRef.current = payload.matchId;
                matchPlayerCountRef.current = payload.playerCount;
                setMatchFound(true);
                setStatus('Match found! Joining...');
            });

            ws.on('match_ready', (payload: { code: string }) => {
                game.joinLobbyByCode(payload.code);
                // Guest n'a plus besoin du socket matchmaking
                ws!.disconnect();
                socketRef.current = null;
            });

            ws.on('match_error', (payload: { reason: string }) => {
                // Si on est déjà dans un match (matchId set), ignorer l'erreur
                if (matchIdRef.current) return;
                setStatus(`Match failed: ${payload.reason}`);
                setMatchFound(false);
                if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = setTimeout(() => {
                    retryTimeoutRef.current = null;
                    if (ws?.connected) ws.emit('join_queue', { type: mode });
                }, 2000);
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
            if (ws) {
                ws.emit('leave_queue');
                ws.disconnect();
            }
            socketRef.current = null;
        };
    }, [mode]);

    useEffect(() => {
        if (!mode) return;

        // game.subscribe() appelle le listener immédiatement avec l'état courant,
        // puis à chaque mise à jour — cela couvre la race condition sans getState().
        const unsubscribe = game.subscribe((state) => {
            const ws = socketRef.current;
            if (matchFound && matchIdRef.current && ws?.connected && !lobbyCreatedRef.current) {
                if (state.multiplayer.lobbyCode && state.multiplayer.isCustomLobby) {
                    lobbyCreatedRef.current = true;
                    ws.emit('match_lobby_created', {
                        matchId: matchIdRef.current,
                        code: state.multiplayer.lobbyCode,
                    });
                    // Host n'a plus besoin du socket matchmaking après avoir transmis le code
                    ws.disconnect();
                    socketRef.current = null;
                }
            }

            if (state.status === AppStatus.IN_LOBBY && state.multiplayer.isCustomLobby) {
                if (state.multiplayer.players.length === matchPlayerCountRef.current && state.multiplayer.selfPlayerId === state.multiplayer.players[0].id) {
                    if (!startRequestedRef.current) {
                        startRequestedRef.current = true;
                        setTimeout(() => game.startLobby(), 500);
                    }
                }
            }
        });
        return unsubscribe;
    }, [mode, matchFound]);

    return { status, elapsedSeconds, queueStatus, matchFound };
}
