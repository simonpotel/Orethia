import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { Input } from '@/components/ui/Input';

export const ChatWindow = () => {
    const [chat, setChat] = useState(game.state.chat);
    const [selfId, setSelfId] = useState(game.state.multiplayer.selfPlayerId);
    const [message, setMessage] = useState('');
    const [isConnected, setIsConnected] = useState(game.state.status === AppStatus.IN_LOBBY || game.state.status === AppStatus.CONNECTED);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return game.subscribe((state) => {
            setChat(state.chat);
            setSelfId(state.multiplayer.selfPlayerId);
            setIsConnected(state.status === AppStatus.IN_LOBBY || state.status === AppStatus.CONNECTED);
        });
    }, []);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chat]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim()) {
            game.sendChat(message.trim());
            setMessage('');
        }
    };

    if (!isConnected) return null;

    return (
        <div className="absolute bottom-6 right-6 w-80 h-64 bg-[#1a1c21] border border-[#353942] flex flex-col text-white shadow-lg z-[1000] pointer-events-auto">


            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                {chat.map((msg, i) => {
                    const isSelf = msg.sender === `Player ${selfId}`;
                    return (
                        <div key={i} className="text-sm">
                            <span className={`font-bold mr-2 uppercase text-xs ${isSelf ? 'text-[#e11d48]' : 'text-[#4a5d75]'}`}>
                                {msg.sender}:
                            </span>
                            <span className="text-slate-300 break-words">{msg.message}</span>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-2 bg-[#252830] border-t border-[#353942]">
                <Input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="TYPE TO CHAT..."
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-full"
                />
            </form>
        </div>
    );
};
