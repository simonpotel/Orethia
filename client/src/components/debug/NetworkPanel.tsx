import { useState, useMemo, useRef, useCallback } from 'react';
import { game } from '@/store/gameStore';
import { DebugWindow } from '@/components/ui/DebugWindow';
import { parseMessageData } from '@/network/client/messageParser';
import { MessageTypeNames } from '@/network/client/messageTypes';
import { useNetworkMessages } from '@/hooks/useNetworkDebug';

interface NetworkPanelProps {
    onClose: () => void;
}

// panneau principal du debugger réseau
export function NetworkPanel({ onClose }: NetworkPanelProps) {
    // messages depuis le store global
    const messages = useNetworkMessages();

    // message actuellement sélectionné pour inspection
    const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
    // filtre de recherche
    const [filterText, setFilterText] = useState("");
    // vitesse de replay en ms
    const [replaySpeed, setReplaySpeed] = useState(100);
    // état du replay
    const [isReplaying, setIsReplaying] = useState(false);
    // timer pour le replay
    const replayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // récupère le message sélectionné
    const selectedMessage = useMemo(() =>
        messages.find(m => m.id === selectedMessageId),
        [selectedMessageId, messages]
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

        replayTimerRef.current = setInterval(() => {
            if (currentIndex >= messages.length) {
                if (replayTimerRef.current) clearInterval(replayTimerRef.current);
                setIsReplaying(false);
                return;
            }
            const log = messages[currentIndex];
            game.client.dispatcher.dispatch(log.message.type, log.message.data);
            currentIndex++;
        }, replaySpeed);
    }, [isReplaying, replaySpeed, messages]);

    // filtre et limite les messages affichés
    const filteredMessages = useMemo(() => {
        let result = [...messages];

        if (filterText) {
            const lowerFilter = filterText.toLowerCase();
            result = messages.filter(msg => {
                const typeHex = `0x${msg.message.type.toString(16)}`;
                const typeName = MessageTypeNames[msg.message.type] || '';
                const payload = JSON.stringify(parseMessageData(msg.message.type, msg.message.data));
                return typeHex.includes(lowerFilter) ||
                    typeName.toLowerCase().includes(lowerFilter) ||
                    (payload && payload.toLowerCase().includes(lowerFilter));
            });
        }

        return result.slice(-100).reverse();
    }, [messages, filterText]);

    return (
        <>
            <DebugWindow
                title="Network Messages"
                onClose={onClose}
                width="w-96"
                height="h-[500px]"
            >
                <div className="space-y-3">
                    {/* contrôles replay */}
                    <div className="flex items-center gap-2 p-2 bg-zinc-800 rounded">
                        <input
                            type="number"
                            value={replaySpeed}
                            onChange={(e) => setReplaySpeed(Number(e.target.value))}
                            className="w-16 bg-zinc-900 border border-zinc-600 text-white px-2 py-1 text-[10px] rounded"
                            placeholder="ms"
                        />
                        <button
                            onClick={startReplay}
                            className={`flex-1 py-1.5 text-[10px] font-bold tracking-wider rounded transition-colors ${isReplaying
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                        >
                            {isReplaying ? 'STOP REPLAY' : 'START REPLAY'}
                        </button>
                    </div>

                    {/* filtre */}
                    <input
                        type="text"
                        placeholder="Filter messages..."
                        value={filterText}
                        onChange={(e) => setFilterText(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-600 text-white text-[10px] px-2 py-1.5 rounded placeholder-zinc-500"
                    />

                    {/* compteur */}
                    <div className="text-[9px] text-zinc-500">
                        {messages.length} messages captured
                    </div>

                    {/* liste des messages */}
                    <div className="space-y-0.5 max-h-[300px] overflow-y-auto">
                        {filteredMessages.length === 0 && (
                            <div className="text-center italic text-zinc-500 py-4">No messages</div>
                        )}
                        {filteredMessages.map(msg => {
                            const typeHex = `0x${msg.message.type.toString(16).toUpperCase()}`;
                            const typeName = MessageTypeNames[msg.message.type] || 'UNK';
                            const isSelected = selectedMessageId === msg.id;
                            return (
                                <div
                                    key={msg.id}
                                    onClick={() => setSelectedMessageId(isSelected ? null : msg.id)}
                                    className={`px-2 py-1.5 flex justify-between items-center text-[10px] cursor-pointer rounded transition-colors ${isSelected
                                            ? 'bg-emerald-600/30 text-white border border-emerald-500'
                                            : 'text-zinc-400 hover:bg-zinc-800 border border-transparent'
                                        }`}
                                >
                                    <div className="flex gap-2 items-center">
                                        <span className="text-zinc-600">#{msg.id}</span>
                                        <span className="text-zinc-300">{typeHex}</span>
                                        <span className="text-zinc-500">{typeName}</span>
                                    </div>
                                    <span className="text-zinc-600 text-[9px]">
                                        {new Date(msg.timestamp).toLocaleTimeString()}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </DebugWindow>

            {/* détails du message sélectionné */}
            {selectedMessage && (
                <DebugWindow
                    title={`Message #${selectedMessage.id}`}
                    onClose={() => setSelectedMessageId(null)}
                    initialPosition={{ top: 50, left: 420 }}
                    width="w-80"
                >
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-[10px] bg-zinc-800 p-2 rounded">
                            <div>
                                <div className="text-zinc-500 uppercase text-[9px]">Type</div>
                                <div className="font-bold text-emerald-400">
                                    0x{selectedMessage.message.type.toString(16).toUpperCase()}
                                </div>
                                <div className="text-zinc-400">
                                    {MessageTypeNames[selectedMessage.message.type]}
                                </div>
                            </div>
                            <div>
                                <div className="text-zinc-500 uppercase text-[9px]">Size</div>
                                <div className="text-zinc-300">{selectedMessage.message.size} bytes</div>
                            </div>
                        </div>

                        <div>
                            <div className="text-zinc-500 uppercase text-[9px] mb-1">Payload</div>
                            <div className="bg-zinc-800 p-2 font-mono text-[10px] text-white break-all whitespace-pre-wrap rounded max-h-[200px] overflow-y-auto">
                                {JSON.stringify(parseMessageData(selectedMessage.message.type, selectedMessage.message.data), (_key, value) => {
                                    if (typeof value === 'number' && !Number.isInteger(value)) {
                                        return Number(value.toFixed(3));
                                    }
                                    return value;
                                }, 2)}
                            </div>
                        </div>
                    </div>
                </DebugWindow>
            )}
        </>
    );
}
