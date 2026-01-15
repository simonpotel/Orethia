import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

export const ChatWindow = () => {
    const [chat, setChat] = useState(game.state.chat);
    const [selfId, setSelfId] = useState(game.state.multiplayer.selfPlayerId);
    const [message, setMessage] = useState('');
    const [isConnected, setIsConnected] = useState(game.state.status === AppStatus.IN_LOBBY || game.state.status === AppStatus.CONNECTED);
    const [isOpen, setIsOpen] = useState(false);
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

        if (hasNewMessage && !isOpen) {
            setUnreadCount(prev => prev + 1);
        }

        prevChatRef.current = chat;

        if (isOpen) {
            endRef.current?.scrollIntoView({ behavior: 'smooth' });
            setUnreadCount(0);
        }
    }, [chat, isOpen]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim()) {
            game.sendChat(message.trim());
            setMessage('');
        }
    };

    if (!isConnected) return null;

    // Collapsed State (Bubble)
    if (!isOpen) {
        return (
            <div className="absolute bottom-40 left-4 z-[1000] pointer-events-auto group">
                <button
                    onClick={() => setIsOpen(true)}
                    className="relative w-12 h-12 bg-[#0f1610]/90 border border-[#3a3a2e] rounded-full flex items-center justify-center text-amber-500 hover:bg-[#1a251a] hover:border-amber-500 hover:scale-110 transition-all shadow-lg"
                >
                    <MessageIcon className="w-6 h-6" />
                    {unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 bg-red-600 border border-[#1a1c21] text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </div>
                    )}
                </button>
                {/* Tooltip */}
                <div className="absolute left-14 top-1/2 -translate-y-1/2 bg-black/80 px-2 py-1 rounded text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Ouvrir le chat
                </div>
            </div>
        );
    }

    // Expanded State
    return (
        <div className="absolute bottom-40 left-4 w-80 h-64 bg-[#0f1610]/95 backdrop-blur-md rounded-lg border border-[#3a3a2e] flex flex-col text-gray-300 shadow-2xl z-[1000] pointer-events-auto overflow-hidden animate-in fade-in slide-in-from-left-5 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-2 bg-[#1a251a] border-b border-[#3a3a2e]">
                <div className="text-xs font-serif text-amber-500 flex items-center gap-2">
                    <MessageIcon className="w-3 h-3" />
                    Discussion
                </div>
                <button
                    onClick={() => setIsOpen(false)}
                    className="text-gray-500 hover:text-white transition-colors"
                >
                    <XIcon className="w-4 h-4" />
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 custom-scrollbar bg-black/20">
                {chat.length === 0 && (
                    <div className="text-center text-gray-600 text-xs mt-4 italic">
                        Le chat est vide...
                    </div>
                )}
                {chat.map((msg, i) => {
                    const isSelf = msg.sender === `Player ${selfId}`;
                    return (
                        <div key={i} className="text-sm">
                            <span className={`font-bold mr-1 ${isSelf ? 'text-amber-500' : 'text-blue-400'}`}>
                                {isSelf ? 'Moi' : msg.sender}:
                            </span>
                            <span className="text-gray-300 break-words">{msg.message}</span>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-2 border-t border-[#3a3a2e] bg-[#1a251a]">
                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Écrivez un message..."
                    onKeyDown={(e) => e.stopPropagation()} // Prevent triggering game controls
                    className="w-full bg-[#0a100a] border border-[#3a3a2e] rounded px-3 py-1.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-amber-500/50 transition-colors"
                    autoFocus
                />
            </form>
        </div>
    );
};

const MessageIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
);

const XIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);
