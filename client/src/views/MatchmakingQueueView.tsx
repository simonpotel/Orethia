import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { authStore } from '@/store/authStore';
import { game } from '@/store/gameStore';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { AppStatus } from '@/store/stateTypes';

interface MatchmakingQueueViewProps {
    mode: 'ranked' | 'unranked';
    onCancel: () => void;
}

export function MatchmakingQueueView({ mode, onCancel }: MatchmakingQueueViewProps) {
    const [queueTime, setQueueTime] = useState(0);
    const [status, setStatus] = useState<string>('Connecting to matchmaking...');
    const [socket, setSocket] = useState<Socket | null>(null);
    const [matchFound, setMatchFound] = useState(false);
    const matchIdRef = useRef<string | null>(null);

    const startRequestedRef = useRef(false);

    // Keep track of gameStore state to intercept lobbyCode if we are host
    useEffect(() => {
        const unsubscribe = game.subscribe((state) => {
            if (matchFound && matchIdRef.current && socket && socket.connected) {
                if (state.multiplayer.lobbyCode && state.multiplayer.isCustomLobby) {
                    console.log("[Ranked] Intercepted lobby code:", state.multiplayer.lobbyCode);
                    socket.emit('match_lobby_created', {
                        matchId: matchIdRef.current,
                        code: state.multiplayer.lobbyCode
                    });
                }
            }

            // Auto-start the game when the guest joins!
            if (state.status === AppStatus.IN_LOBBY && state.multiplayer.isCustomLobby) {
                // If we are the host (first player in the lobby) and the lobby is full (2 players)
                if (state.multiplayer.players.length === 2 && state.multiplayer.selfPlayerId === state.multiplayer.players[0].id) {
                    if (!startRequestedRef.current) {
                        startRequestedRef.current = true;
                        console.log("[Ranked] Guest joined. Waiting 2s before auto-start...");
                        setTimeout(() => {
                            console.log("[Ranked] Auto-starting game now!");
                            game.startLobby();
                        }, 2000);
                    }
                } else if (state.multiplayer.players.length > 0) {
                    console.log(`[Ranked] Waiting... Players: ${state.multiplayer.players.length}/2. Self: ${state.multiplayer.selfPlayerId}, Host: ${state.multiplayer.players[0].id}`);
                }
            }
        });
        return unsubscribe;
    }, [matchFound, socket]);

    useEffect(() => {
        let wsRef: Socket | null = null;
        const connect = async () => {
            const token = await authStore.getValidAccessToken();
            if (!token) {
                setStatus('Failed to connect: Auth required');
                return;
            }

            const host = import.meta.env.VITE_AUTH_SERVER_HOST || 'http://localhost:3000';
            const ws = io(`${host}/matchmaking`, {
                transports: ['websocket'],
                auth: { token }
            });

            ws.on('connect', () => {
                setStatus('Authenticating...');
            });

            ws.on('queue_ready', () => {
                setStatus(`In Queue: ${mode.toUpperCase()}`);
                ws.emit('join_queue', { type: mode });
            });

            ws.on('match_found_host', (payload: { matchId: string, type: string }) => {
                setMatchFound(true);
                matchIdRef.current = payload.matchId;
                setStatus('Match Found! Preparing game...');
                
                // Host creates a lobby with default server settings (Radius 100, Water 2%)
                game.createLobby(Date.now() % 10000, 100, 2, 2, true);
            });

            ws.on('match_found_guest', (payload: { matchId: string, type: string }) => {
                setMatchFound(true);
                matchIdRef.current = payload.matchId;
                setStatus('Match Found! Joining game...');
            });

            ws.on('match_ready', (payload: { code: string, type: string }) => {
                // Guest receives code to join
                game.joinLobbyByCode(payload.code);
            });

            ws.on('match_error', (payload: { reason: string }) => {
                setStatus(`Match failed: ${payload.reason}`);
                setMatchFound(false);
                matchIdRef.current = null;
                // re-join queue
                setTimeout(() => { if (ws.connected) ws.emit('join_queue', { type: mode }) }, 2000);
            });

            setSocket(ws);
            wsRef = ws;
        };

        connect();

        const timer = setInterval(() => {
            setQueueTime(t => t + 1);
        }, 1000);

        return () => {
            clearInterval(timer);
            if (wsRef) {
                wsRef.emit('leave_queue');
                wsRef.disconnect();
            }
        };
    }, [mode]);

    const handleCancel = () => {
        if (socket) {
            socket.emit('leave_queue');
            socket.disconnect();
        }
        onCancel();
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="min-h-screen w-full relative flex items-center justify-center overflow-hidden">
            {/* Background image matching the game aesthetics */}
            <div 
                className="absolute inset-0 bg-cover bg-center opacity-40 z-0"
                style={{ backgroundImage: 'url(/photos/Naval.webp)', filter: 'blur(4px)' }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#080c0e]/80 to-[#080c0e]/95 z-0" />
            
            <div className="relative z-10 flex flex-col items-center gap-8 backdrop-blur-md bg-[#080c0e]/60 border border-[#314245] p-10 rounded-sm shadow-2xl min-w-[400px]">
                <h1 className="text-3xl font-bold text-[#F5D76E] tracking-[0.25em] font-cinzel">
                    {status}
                </h1>
                
                <div className="text-6xl font-bold text-[#f4eef5] tracking-widest font-lato" style={{ textShadow: '0 0 20px rgba(96, 165, 250, 0.4)' }}>
                    {formatTime(queueTime)}
                </div>

                {!matchFound && (
                    <ParticlesWrapper theme="white" density={20}>
                        <Button variant="danger" onClick={handleCancel} className="mt-8 px-10 py-3 text-lg">
                            Cancel Queue
                        </Button>
                    </ParticlesWrapper>
                )}
            </div>
        </div>
    );
}
