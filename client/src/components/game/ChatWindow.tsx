import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { Input } from '@/components/ui/Input';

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
                className="absolute bottom-6 right-6 w-12 h-12 bg-[#252830] border border-[#353942] rounded-full flex items-center justify-center text-white shadow-lg z-[1000] pointer-events-auto cursor-pointer hover:bg-[#2d323b] transition-all hover:scale-110"
                onClick={toggleMinimize}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 bg-red-600 border border-[#1a1c21] text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="absolute bottom-6 right-6 w-80 h-64 bg-[#1a1c21] border border-[#353942] flex flex-col text-white shadow-lg z-[1000] pointer-events-auto rounded-lg overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
            {/* Header */}
            <div
                className="flex items-center justify-between px-3 py-2 bg-[#252830] border-b border-[#353942] cursor-pointer select-none hover:bg-[#2d323b] transition-colors"
                onClick={toggleMinimize}
            >
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Chat</div>
                <button
                    className="text-slate-400 hover:text-white transition-colors focus:outline-none px-2"
                >
                    −
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 chat-scrollbar">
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
                    autoFocus
                />
            </form>
        </div>
    );
};
