import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { game } from '../../game/game';
import { Window } from './Window';
import { decodeMessage, parseMessageData } from '../../network/client/parser';
import { MessageTypeNames } from '../../network/client/message.types';
import type { Message } from '../../network/client/message.types';

// message loggé avec métadonnées
interface LoggedMessage {
    id: number;
    timestamp: number;
    message: Message;
}

interface NetworkDebugProps {
    onClose?: () => void;
}

export function Panel_Network({ onClose }: NetworkDebugProps = {}) {
    // stockage des messages interceptés
    const messagesRef = useRef<LoggedMessage[]>([]);
    // trigger pour forcer le re-render quand nouveaux messages
    const [updateTrigger, setUpdateTrigger] = useState(0);
    // message actuellement sélectionné pour inspection
    const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);

    // états des fenêtres
    const [showMessages, setShowMessages] = useState(false);
    const [showReplay, setShowReplay] = useState(false);
    // filtre de recherche
    const [filterText, setFilterText] = useState("");
    // vitesse de replay en ms
    const [replaySpeed, setReplaySpeed] = useState(100);
    // état du replay
    const [isReplaying, setIsReplaying] = useState(false);
    // timer pour le replay
    const replayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // intercepte tous les messages réseau pour logging
    useEffect(() => {
        let msgIdCounter = 0;

        const handleMessage = (buffer: ArrayBuffer) => {
            try {
                const message = decodeMessage(buffer);
                const msg: LoggedMessage = {
                    id: msgIdCounter++,
                    timestamp: Date.now(),
                    message
                };

                messagesRef.current.push(msg);
                setUpdateTrigger(prev => prev + 1);
            } catch (error) {
                console.error("Debug decode error", error);
            }
        };

        game.client.onMessageDebug = handleMessage;

        return () => {
            game.client.onMessageDebug = undefined;
            if (replayTimerRef.current) clearInterval(replayTimerRef.current);
        };
    }, []);

    // récupère le message sélectionné
    const selectedMessage = useMemo(() =>
        messagesRef.current.find(m => m.id === selectedMessageId),
        [selectedMessageId, updateTrigger]
    );

    // démarre ou arrête le replay de tous les messages
    const startReplay = useCallback(() => {
        if (isReplaying) {
            if (replayTimerRef.current) clearInterval(replayTimerRef.current);
            setIsReplaying(false);
            return;
        }

        setIsReplaying(true);
        game.resetState(true);
        let currentIndex = 0;
        const logs = messagesRef.current;

        replayTimerRef.current = setInterval(() => {
            if (currentIndex >= logs.length) {
                if (replayTimerRef.current) clearInterval(replayTimerRef.current);
                setIsReplaying(false);
                return;
            }
            const log = logs[currentIndex];
            game.client.dispatcher.dispatch(log.message.type, log.message.data);
            currentIndex++;
        }, replaySpeed);
    }, [isReplaying, replaySpeed]);

    // filtre et limite les messages affichés
    const filteredMessages = useMemo(() => {
        const logs = messagesRef.current;
        let result = logs;

        if (filterText) {
            const lowerFilter = filterText.toLowerCase();
            result = logs.filter(msg => {
                const typeHex = `0x${msg.message.type.toString(16)}`;
                const typeName = MessageTypeNames[msg.message.type] || '';
                const payload = JSON.stringify(parseMessageData(msg.message.type, msg.message.data));
                return typeHex.includes(lowerFilter) ||
                    typeName.toLowerCase().includes(lowerFilter) ||
                    (payload && payload.toLowerCase().includes(lowerFilter));
            });
        }

        return result.slice(-100).reverse();
    }, [updateTrigger, filterText]);

    return (
        <>
            <Window
                title="Network Controls"
                onClose={onClose}
                initialPosition={{ top: 50, left: 20 }}
                width="w-64"
            >
                <div className="space-y-2">
                    <button
                        onClick={() => setShowMessages(!showMessages)}
                        className={`w-full py-1.5 text-[10px] font-bold tracking-wider transition-colors border ${showMessages ? 'bg-[#c74174]/20 border-[#c74174] text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'}`}
                    >
                        {showMessages ? 'HIDE' : 'SHOW'} Messages Content
                    </button>
                    <button
                        onClick={() => setShowReplay(!showReplay)}
                        className={`w-full py-1.5 text-[10px] font-bold tracking-wider transition-colors border ${showReplay ? 'bg-[#70c283]/20 border-[#70c283] text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'}`}
                    >
                        {showReplay ? 'HIDE' : 'SHOW'} Message Replay
                    </button>
                </div>
            </Window>

            {showReplay && (
                <Window
                    title="Replay Control"
                    onClose={() => setShowReplay(false)}
                    initialPosition={{ top: 50, left: 20 }}
                    width="w-64"
                >
                    <div className="space-y-3 p-1">
                        <div className="text-[10px] text-zinc-500 italic leading-tight">
                            Replays the entire game state sequence from the beginning.
                        </div>
                        <div className="flex items-center gap-2 text-[10px]">
                            <span className="text-zinc-400">Interval (ms):</span>
                            <input
                                type="number"
                                value={replaySpeed}
                                onChange={(e) => setReplaySpeed(Number(e.target.value))}
                                className="w-16 bg-black border border-[#c74174]/40 text-white px-1 py-0.5 focus:border-[#c74174] focus:outline-none"
                            />
                        </div>
                        <button
                            onClick={startReplay}
                            className={`
                                w-full py-1.5 text-[10px] font-bold tracking-wider transition-colors border
                                ${isReplaying
                                    ? 'bg-[#c74174]/20 border-[#c74174] text-white hover:bg-[#c74174]/40'
                                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500'}`}
                        >
                            {isReplaying ? 'STOP SIMULATION' : 'START REPLAY'}
                        </button>
                    </div>
                </Window>
            )}

            {showMessages && (
                <Window
                    title="Network Messages"
                    onClose={() => setShowMessages(false)}
                    height="h-96"
                    width="w-96"
                    initialPosition={{ top: 50, left: 20 }}
                >
                    <div className="mb-2 px-1">
                        <input
                            type="text"
                            placeholder="Filter messages..."
                            value={filterText}
                            onChange={(e) => setFilterText(e.target.value)}
                            className="w-full bg-black/30 border border-[#c74174]/40 text-white text-[10px] px-2 py-1 focus:border-[#c74174] focus:outline-none placeholder-zinc-700/50 rounded-sm font-mono transition-colors"
                        />
                    </div>
                    <div className="space-y-0.5">
                        {filteredMessages.length === 0 && <div className="text-center italic opacity-30 py-4 text-white">No messages found</div>}
                        {filteredMessages.map(msg => {
                            const typeHex = `0x${msg.message.type.toString(16).toUpperCase()}`;
                            const typeName = MessageTypeNames[msg.message.type] || 'UNK';
                            return (
                                <div
                                    key={msg.id}
                                    className={`
                                        pl-2 pr-1 py-1 flex justify-between items-center text-[10px] font-mono group
                                        border border-transparent
                                        ${selectedMessageId === msg.id
                                            ? 'bg-[#c74174]/40 text-white border-[#c74174]'
                                            : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'}`}
                                >
                                    <div
                                        className="flex gap-2 items-center flex-1 cursor-pointer"
                                        onClick={() => setSelectedMessageId(msg.id)}
                                    >
                                        <span className="opacity-30 w-6">#{msg.id}</span>
                                        <span className={selectedMessageId === msg.id ? 'text-white' : 'text-zinc-300 group-hover:text-white'}>
                                            <span className="opacity-70">{typeHex}</span> <span className="opacity-40">/</span> {typeName}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="opacity-30 text-[9px] w-12 text-right">
                                            {new Date(msg.timestamp).toLocaleTimeString().split(' ')[0]}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Window>
            )}

            {selectedMessage && showMessages && (
                <Window
                    title={`Message #${selectedMessage.id}`}
                    onClose={() => setSelectedMessageId(null)}
                    initialPosition={{ top: 50, left: 420 }}
                    width="w-80"
                    variant="green"
                >
                    <div className="space-y-3 p-1">
                        <div className="grid grid-cols-2 gap-2 text-[10px] border border-[#70c283]/50 bg-black/20 p-2">
                            <div>
                                <div className="uppercase opacity-40 text-[9px]">Type</div>
                                <div className="font-bold text-[#70c283]">
                                    0x{selectedMessage.message.type.toString(16).toUpperCase()}
                                </div>
                                <div className="text-zinc-400">
                                    {MessageTypeNames[selectedMessage.message.type]}
                                </div>
                            </div>
                            <div>
                                <div className="uppercase opacity-40 text-[9px]">Size</div>
                                <div className="text-zinc-300">{selectedMessage.message.size} B</div>
                            </div>
                        </div>

                        <div>
                            <div className="uppercase opacity-40 text-[9px] mb-1 pl-1">Payload</div>
                            <div className="border border-[#70c283]/30 bg-black/40 p-2 font-mono text-[10px] text-white break-all whitespace-pre-wrap select-text">
                                {JSON.stringify(parseMessageData(selectedMessage.message.type, selectedMessage.message.data), (_key, value) => {
                                    if (typeof value === 'number' && !Number.isInteger(value)) {
                                        return Number(value.toFixed(3));
                                    }
                                    return value;
                                }, 2)}
                            </div>
                        </div>
                    </div>
                </Window>
            )}
        </>
    );
}
