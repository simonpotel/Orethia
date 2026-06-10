import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { ui } from '@/components/ui/theme';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function canShowChat(status: AppStatus) {
    return status === AppStatus.IN_LOBBY || status === AppStatus.CONNECTED || status === AppStatus.PLAYING;
}

function ControlsHint() {
    const { t } = useTranslation();
    return (
        <div className="max-w-[min(32rem,calc(100vw_-_1.5rem))] text-left text-[9px] font-black uppercase tracking-[0.12em] text-[#8b9ba0]/70">
            {t('hud.basic_controls_hint')}
        </div>
    );
}

export const ChatWindow = () => {
    const { t } = useTranslation();
    const [chat, setChat] = useState(game.state.chat);
    const [selfId, setSelfId] = useState(game.state.multiplayer.selfPlayerId);
    const [message, setMessage] = useState('');
    const [isConnected, setIsConnected] = useState(canShowChat(game.state.status));
    const [isMinimized, setIsMinimized] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const endRef = useRef<HTMLDivElement>(null);
    const prevChatRef = useRef(chat);

    useEffect(() => {
        return game.subscribe((state) => {
            setChat(state.chat);
            setSelfId(state.multiplayer.selfPlayerId);
            setIsConnected(canShowChat(state.status));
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
        if (isMinimized) setUnreadCount(0);
    };

    if (!isConnected) return null;

    if (isMinimized) {
        return (
            <>
                <div className="fixed bottom-[3.5rem] left-3 z-30 hidden pointer-events-none sm:block sm:left-4">
                    <ControlsHint />
                </div>
                <div className="fixed bottom-3 left-3 z-[1000] pointer-events-auto sm:bottom-4 sm:left-4">
                    <Button variant="simple" size="sm" onClick={toggleMinimize} className="relative">
                    {t('hud.chat', 'CHAT')}
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-[#d94848] text-white text-[9px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <div
                className="fixed left-3 z-30 hidden pointer-events-none sm:block sm:left-4"
                style={{ bottom: 'calc(min(24rem, calc(100vh - 1.5rem)) + 1rem)' }}
            >
                <ControlsHint />
            </div>
            <div
                className={`fixed bottom-3 left-3 z-[1000] sm:bottom-4 sm:left-4 ${ui.panel} flex flex-col pointer-events-auto overflow-hidden`}
                style={{
                    width: 'min(22rem, calc(100vw - 1.5rem))',
                    height: 'min(24rem, calc(100vh - 1.5rem))',
                }}
            >
                <div className={`flex items-center justify-between px-3 py-2 ${ui.panelHeader}`}>
                    <span className={`${ui.label} truncate`}>{t('hud.channel_global', 'Channel: Global')}</span>
                    <Button variant="simple" size="sm" onClick={toggleMinimize} className="px-2 min-h-0 h-6">
                        _
                    </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 chat-scrollbar bg-[#0d1417]/40 min-h-0">
                    {chat.map((msg, i) => {
                        const isSelf = msg.sender === `Player ${selfId}`;
                        return (
                            <div key={i}>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelf ? 'text-[#F5D76E]' : 'text-[#60a5fa]'}`}>
                                        {msg.sender}
                                    </span>
                                </div>
                                <p className="text-xs text-[#f4eef5]/90 leading-relaxed break-words mt-0.5">
                                    {msg.message}
                                </p>
                            </div>
                        );
                    })}
                    <div ref={endRef} />
                </div>

                <form onSubmit={handleSend} className="p-2 bg-[#1a2325]/40 border-t border-[#1a2325] flex gap-2">
                    <Input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={t('hud.type_message', 'Type a message...')}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="flex-1 min-w-0"
                        autoFocus
                    />
                    <Button type="submit" variant="simple" size="sm" disabled={!message.trim()}>
                        {t('hud.send', 'SEND')}
                    </Button>
                </form>
            </div>
        </>
    );
};
