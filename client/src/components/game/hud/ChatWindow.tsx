import React, { useState, useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { ui } from '@/components/ui/theme';
import { Button } from '@/components/ui/Button';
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
        if (isMinimized) {
            setUnreadCount(0);
        }
    };

    if (!isConnected) return null;

    if (isMinimized) {
        return (
            <div
                className="absolute bottom-6 right-6 w-14 h-14 bg-[#0a0a0c] border-[4px] border-[#0d0d0f] rounded-full flex flex-col items-center justify-center text-[#e5c158] shadow-[inset_0_0_0_2px_#1e1e24,0_8px_16px_rgba(0,0,0,0.6)] z-[1000] pointer-events-auto cursor-pointer group"
                onClick={toggleMinimize}
            >
                <div className="w-6 h-5 border-2 border-current rounded-sm relative mb-0.5">
                    <div className="absolute -bottom-[5px] left-1 w-1.5 h-1.5 bg-[#0a0a0c] border-r-2 border-b-2 border-current rotate-45" />
                </div>
                {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 bg-[#d94848] border-2 border-[#0d0d0f] text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full shadow-lg">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className={`absolute bottom-6 right-6 w-[22rem] h-[24rem] ${ui.panel} flex flex-col z-[1000] pointer-events-auto overflow-hidden`}>
            <div className="flex items-center justify-between px-4 py-3 bg-[#0d0d0f]/60 border-b-2 border-[#0d0d0f]">
                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#f4eef5]">Channel: Global</span>
                </div>
                <Button
                    onClick={toggleMinimize}
                    className="text-[#2a2a35] hover:text-[#e5c158] focus:outline-none p-1 font-black bg-transparent border-none shadow-none min-w-0 h-auto"
                >
                    _
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 chat-scrollbar bg-[#050507]/30">
                {chat.map((msg, i) => {
                    const isSelf = msg.sender === `Player ${selfId}`;
                    return (
                        <div key={i} className="group">
                            <div className="flex items-baseline gap-2">
                                <span className={`text-[10px] font-black uppercase tracking-wider ${isSelf ? 'text-[#e5c158]' : 'text-[#60a5fa]'} [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]`}>
                                    {msg.sender}
                                </span>
                                <span className="text-[10px] text-[#2a2a35] font-bold">12:34</span>
                            </div>
                            <p className="text-[12px] font-bold text-[#f4eef5]/90 leading-relaxed break-words pl-0.5 border-l border-[#1e1e24] ml-0.5 mt-0.5">
                                {msg.message}
                            </p>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 bg-[#0d0d0f]/40 border-t-2 border-[#0d0d0f] flex gap-2">
                <div className="relative flex-1 flex gap-2">
                    <Input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type to transmit..."
                        onKeyDown={(e) => e.stopPropagation()}
                        className="flex-1 px-3 h-10"
                        autoFocus
                    />
                    <Button
                        type="submit"
                        className="bg-[#e89a42]/10 border-2 border-[#e89a42]/40 text-[#e5c158] px-3 h-10 text-[10px] font-black uppercase tracking-widest rounded-sm hover:bg-[#e89a42]/20 disabled:opacity-30 shadow-none"
                        disabled={!message.trim()}
                    >
                        SEND
                    </Button>
                </div>
            </form>
        </div>
    );
};





