import { useState, useMemo, useRef, useCallback } from 'react';
import { game } from '@/store/gameStore';
import { DebugWindow } from '@/components/ui/DebugWindow';
import {
    DebugInput,
    DebugButton,
    DebugList,
    DebugListItem,
    DebugSection,
    DebugInfoBox
} from '@/components/ui/DebugComponents';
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
        // on reset tout l'état pour un replay propre
        game.resetState(true);

        let currentIndex = 0;

        replayTimerRef.current = setInterval(() => {
            if (currentIndex >= messages.length) {
                if (replayTimerRef.current) clearInterval(replayTimerRef.current);
                setIsReplaying(false);
                return;
            }
            const log = messages[currentIndex];

            // on ne rejoue que les messages entrants (server -> client)
            if (!log.isSent) {
                game.handleWorkerBatch([{ type: log.message.type, payload: log.message.data }]);
            }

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
                        <DebugInput
                            type="number"
                            value={replaySpeed}
                            onChange={(e) => setReplaySpeed(Number(e.target.value))}
                            className="w-16"
                            placeholder="ms"
                        />
                        <DebugButton
                            onClick={startReplay}
                            variant={isReplaying ? 'danger' : 'primary'}
                            className="flex-1"
                        >
                            {isReplaying ? 'STOP REPLAY' : 'START REPLAY'}
                        </DebugButton>
                    </div>

                    {/* filtre */}
                    <DebugInput
                        type="text"
                        placeholder="Filter messages..."
                        value={filterText}
                        onChange={(e) => setFilterText(e.target.value)}
                        className="w-full"
                    />

                    {/* compteur */}
                    <div className="text-[9px] text-zinc-500">
                        {messages.length} messages captured
                    </div>

                    {/* liste des messages */}
                    <DebugList
                        isEmpty={filteredMessages.length === 0}
                        emptyMessage="No messages"
                        maxHeight="max-h-[300px]"
                    >
                        {filteredMessages.map(msg => {
                            const typeHex = `0x${msg.message.type.toString(16).toUpperCase()}`;
                            const typeName = MessageTypeNames[msg.message.type] || 'UNK';
                            const isSelected = selectedMessageId === msg.id;
                            return (
                                <DebugListItem
                                    key={msg.id}
                                    onClick={() => setSelectedMessageId(isSelected ? null : msg.id)}
                                    isSelected={isSelected}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="flex gap-2 items-center">
                                            <span className="text-zinc-600">#{msg.id}</span>
                                            <span className="text-zinc-300">{typeHex}</span>
                                            <span className="text-zinc-500">{typeName}</span>
                                        </div>
                                        <span className="text-zinc-600 text-[9px]">
                                            {new Date(msg.timestamp).toLocaleTimeString()}
                                        </span>
                                    </div>
                                </DebugListItem>
                            );
                        })}
                    </DebugList>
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
                        <DebugInfoBox className="grid grid-cols-2 gap-2 text-[10px]">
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
                        </DebugInfoBox>

                        <DebugSection title="Payload">
                            <div className="bg-zinc-800 p-2 font-mono text-[10px] text-white break-all whitespace-pre-wrap rounded max-h-[200px] overflow-y-auto">
                                {JSON.stringify(parseMessageData(selectedMessage.message.type, selectedMessage.message.data), (_key, value) => {
                                    if (typeof value === 'number' && !Number.isInteger(value)) {
                                        return Number(value.toFixed(3));
                                    }
                                    return value;
                                }, 2)}
                            </div>
                        </DebugSection>
                    </div>
                </DebugWindow>
            )}
        </>
    );
}
