import { useState, useMemo, useRef, useCallback } from 'react';
import { game } from '@/store/gameStore';
import { Panel } from '@/components/ui/Panel';
import { ui } from '@/components/ui/theme';
import { MessageTypeNames } from '@/network/client/messageTypes';
import { useNetworkMessages } from '@/hooks/useNetworkDebug';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface NetworkPanelProps {
    onClose: () => void;
}

export function NetworkPanel({ onClose }: NetworkPanelProps) {
    const messages = useNetworkMessages();
    const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
    const [filterText, setFilterText] = useState("");
    const [replaySpeed, setReplaySpeed] = useState(100);
    const [isReplaying, setIsReplaying] = useState(false);
    const replayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const selectedMessage = useMemo(() =>
        messages.find(m => m.id === selectedMessageId),
        [selectedMessageId, messages]
    );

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

            if (!log.isSent) {
                game.handleWorkerBatch([{ type: log.message.type, payload: log.message.data }]);
            }

            currentIndex++;
        }, replaySpeed);
    }, [isReplaying, replaySpeed, messages]);

    const filteredMessages = useMemo(() => {
        let result = [...messages];

        if (filterText) {
            const lowerFilter = filterText.toLowerCase();
            result = messages.filter(msg => {
                const typeHex = `0x${msg.message.type.toString(16)}`;
                const typeName = MessageTypeNames[msg.message.type] || '';
                const payload = JSON.stringify(msg.message.data);
                return typeHex.includes(lowerFilter) ||
                    typeName.toLowerCase().includes(lowerFilter) ||
                    (payload && payload.toLowerCase().includes(lowerFilter));
            });
        }

        return result.slice(-100).reverse();
    }, [messages, filterText]);

    return (
        <>
            <Panel
                title="Network Analyzer"
                onClose={onClose}
                width="w-[420px]"
            >
                <div className="flex flex-col gap-4">
                    <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <span className={ui.label}>Transport Control</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative w-24">
                                <Input
                                    type="number"
                                    value={replaySpeed}
                                    onChange={(e) => setReplaySpeed(Number(e.target.value))}
                                    className="w-full px-3 h-9 text-[11px]"
                                    placeholder="MS"
                                />
                            </div>
                            <Button
                                onClick={startReplay}
                                className={`flex-1 h-9 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest border-2 transition-all rounded-sm shadow-none ${
                                    isReplaying 
                                        ? 'bg-[#d94848]/10 border-[#d94848]/40 text-[#fca5a5] hover:bg-[#d94848]/20' 
                                        : 'bg-[#e89a42]/10 border-[#e89a42]/40 text-[#e5c158] hover:bg-[#e89a42]/20'
                                }`}
                            >
                                {isReplaying ? 'ABORT SEQUENCE' : 'EXECUTE REPLAY'}
                            </Button>
                        </div>
                    </div>

                    <div className="relative">
                        <Input
                            type="text"
                            placeholder="SEARCH BY TYPE, ID OR PAYLOAD..."
                            value={filterText}
                            onChange={(e) => setFilterText(e.target.value)}
                            className="w-full px-3 h-9 text-[10px]"
                        />
                    </div>

                    <div className="flex items-center justify-between text-[9px] font-black text-[#2a2a35] tracking-widest uppercase px-1">
                        <div>{messages.length} PACKETS CAPTURED</div>
                        <div>LATEST 100 SHOWN</div>
                    </div>

                    <div className="h-80 overflow-y-auto chat-scrollbar bg-[#050507] border-2 border-[#0d0d0f] rounded-sm p-1">
                        {filteredMessages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center opacity-20">
                                <span className="text-[10px] font-black uppercase tracking-widest">No matching packets</span>
                            </div>
                        ) : (
                            filteredMessages.map(msg => {
                                const typeHex = `0x${msg.message.type.toString(16).toUpperCase()}`;
                                const typeName = MessageTypeNames[msg.message.type] || 'UNK';
                                const isSelected = selectedMessageId === msg.id;
                                return (
                                    <Button
                                        key={msg.id}
                                        variant="simple"
                                        size="sm"
                                        onClick={() => setSelectedMessageId(isSelected ? null : msg.id)}
                                        className={`w-full !justify-between rounded-none border-x-0 border-t-0 border-b border-[#0d0d0f] last:border-b-0 ${
                                            isSelected ? 'bg-[#e89a42]/10 border-[#e89a42]/40 text-[#e5c158]' : 'hover:bg-[#1e1e24]/30'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-mono text-[#2a2a35]">#{msg.id.toString().padStart(4, '0')}</span>
                                            <div className="flex flex-col text-left">
                                                <span className={`text-[11px] font-black tracking-tight ${isSelected ? 'text-[#e5c158]' : 'text-[#f4eef5]'}`}>{typeName}</span>
                                                <span className="text-[9px] font-mono opacity-30">{typeHex}</span>
                                            </div>
                                        </div>
                                        <span className="text-[9px] font-black text-[#2a2a35] tabular-nums group-hover:text-[#4ade80] transition-colors">
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </span>
                                    </Button>
                                );
                            })
                        )}
                    </div>
                </div>
            </Panel>

            {selectedMessage && (
                <Panel
                    title={`Packet Details #${selectedMessage.id}`}
                    onClose={() => setSelectedMessageId(null)}
                    initialPosition={{ top: 50, left: 450 }}
                    width="w-[450px]"
                >
                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm">
                                <div className="flex items-center gap-2 mb-2 opacity-30">
                                    <span className="text-[9px] font-black uppercase tracking-wider">Protocol ID</span>
                                </div>
                                <div className="text-xl font-black text-[#e5c158] tabular-nums">
                                    0x{selectedMessage.message.type.toString(16).toUpperCase()}
                                </div>
                            </div>
                            <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm">
                                <div className="flex items-center gap-2 mb-2 opacity-30">
                                    <span className="text-[9px] font-black uppercase tracking-wider">Payload Size</span>
                                </div>
                                <div className="text-xl font-black text-[#60a5fa] tabular-nums">
                                    {selectedMessage.message.size}<span className="text-[10px] ml-1 opacity-50 font-normal">BYTES</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className={ui.label}>JSON Telemetry</span>
                                </div>
                                <div className="text-[9px] font-black text-[#2a2a35] tracking-widest uppercase">READ_ONLY</div>
                            </div>
                            <pre className="bg-[#0a0a0c] border border-[#1e1e24] p-4 font-mono text-[11px] text-[#4ade80]/90 break-all whitespace-pre-wrap max-h-96 overflow-y-auto chat-scrollbar rounded-sm leading-relaxed">
                                {JSON.stringify(selectedMessage.message.data, (_key, value) => {
                                    if (typeof value === 'number' && !Number.isInteger(value)) {
                                        return Number(value.toFixed(5));
                                    }
                                    return value;
                                }, 2)}
                            </pre>
                        </div>
                    </div>
                </Panel>
            )}
        </>
    );
}


