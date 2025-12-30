import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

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
        <div className="absolute bottom-6 right-6 w-80 h-64 bg-black/60 rounded-lg border border-white/20 flex flex-col text-white shadow-lg z-[1000] pointer-events-auto overflow-hidden">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 custom-scrollbar">
                {chat.map((msg, i) => {
                    const isSelf = msg.sender === `Player ${selfId}`;
                    return (
                        <div key={i} className="text-[13px]">
                            <span className={`font-bold mr-1 ${isSelf ? 'text-red-500' : 'text-white'}`}>
                                {msg.sender}:
                            </span>
                            <span className="text-white break-words">{msg.message}</span>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-2 border-t border-white/10">
                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type to chat..."
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-full bg-transparent border-none px-2 py-1 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
            </form>
        </div>
    );
};
