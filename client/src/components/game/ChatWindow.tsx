import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

export const ChatWindow = () => {
    const [chat, setChat] = useState(game.state.chat);
    const [selfId, setSelfId] = useState(game.state.multiplayer.selfPlayerId);
    const [message, setMessage] = useState('');
    const [isConnected, setIsConnected] = useState(game.state.status === AppStatus.IN_LOBBY || game.state.status === AppStatus.CONNECTED);
    const [isMinimized, setIsMinimized] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const endRef = useRef<HTMLDivElement>(null);
    const prevChatRef = useRef(chat);

    useEffect(() => {
        return game.subscribe((state) => {
            setChat(state.chat);
            setSelfId(state.multiplayer.selfPlayerId);
            setIsConnected(state.status === AppStatus.IN_LOBBY || state.status === AppStatus.CONNECTED);
        });
    }, []);

    useEffect(() => {
        const prevChat = prevChatRef.current;
        const hasNewMessage = chat.length > prevChat.length ||
            (chat.length > 0 && prevChat.length > 0 && chat[chat.length - 1] !== prevChat[prevChat.length - 1]);

        if (hasNewMessage && isMinimized) {
            setUnreadCount(prev => prev + 1);
        }

        prevChatRef.current = chat;

        if (!isMinimized) {
            endRef.current?.scrollIntoView({ behavior: 'smooth' });
            setUnreadCount(0);
        }
    }, [chat, isMinimized]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim()) {
            game.sendChat(message.trim());
            setMessage('');
        }
    };

    const toggleMinimize = () => {
        setIsMinimized(!isMinimized);
        if (isMinimized) { // Opening
            setUnreadCount(0);
        }
    };

    if (!isConnected) return null;

    if (isMinimized) {
        return (
            <div
                className="absolute bottom-6 right-6 w-12 h-12 bg-[#dfbe73]/10 border border-[#b38e40]/30 rounded-full flex items-center justify-center text-[#8b4513] shadow-lg z-[1000] pointer-events-auto cursor-pointer hover:bg-[#dfbe73]/20 transition-all hover:scale-110 backdrop-blur-md"
                onClick={toggleMinimize}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 bg-red-700 border border-[#b38e40]/30 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="absolute bottom-6 right-6 w-80 h-72 medieval-scroll flex flex-col text-[#4a3a2a] shadow-2xl z-[1000] pointer-events-auto rounded-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
            {/* Header */}
            <div
                className="flex items-center justify-between px-4 py-3 border-b border-[#b38e40]/20 cursor-pointer select-none hover:bg-black/5 transition-colors"
                onClick={toggleMinimize}
            >
                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8b4513] font-cinzel">Parchemins</div>
                <button
                    className="text-[#8b4513]/40 hover:text-[#8b4513] transition-colors focus:outline-none px-2"
                >
                    −
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 custom-scrollbar">
                {chat.map((msg, i) => {
                    const isSelf = msg.sender === `Player ${selfId}`;
                    return (
                        <div key={i} className="text-[11px] leading-relaxed">
                            <span className={`font-black mr-2 uppercase text-[9px] font-cinzel ${isSelf ? 'text-red-800' : 'text-[#8b4513]/70'}`}>
                                {msg.sender}:
                            </span>
                            <span className="text-[#4a3a2a] break-words">{msg.message}</span>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-3 bg-black/5 border-t border-[#b38e40]/20">
                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="SCRIBEZ ICI..."
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-full bg-transparent border-none outline-none text-[#4a3a2a] placeholder-[#4a3a2a]/30 text-[10px] font-bold uppercase tracking-widest font-cinzel"
                    autoFocus
                />
            </form>
        </div>
    );
};
