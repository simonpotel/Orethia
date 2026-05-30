import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

export interface SocialPanelProps {
    variant?: 'floating' | 'sidebar';
    className?: string;
    isMobileCollapsed?: boolean;
    onMobileToggle?: () => void;
}

export function SocialPanel({ variant = 'floating', className = '', isMobileCollapsed = false, onMobileToggle }: SocialPanelProps) {
    const { t } = useTranslation();
    const [state, setState] = useState<SocialState>(() => socialStore.getState());
    const [searchInput, setSearchInput] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [chatFriendId, setChatFriendId] = useState<number | null>(null);
    const [menuFriendId, setMenuFriendId] = useState<number | null>(null);

    const appStatus = useGameState(s => s.status);
    const lobbyId = useGameState(s => s.multiplayer.lobbyId);
    const lobbyCode = useGameState(s => s.multiplayer.lobbyCode);
    const inactiveLobbies = useGameState(s => s.multiplayer.inactiveLobbies);
    const isInLobby = appStatus === AppStatus.IN_LOBBY && lobbyId !== null;

    const me = authStore.getState().user?.id;

    useEffect(() => {
        socialStore.init();
        return socialStore.subscribe(setState);
    }, []);

    const activeMessages = useMemo(() => {
        if (!chatFriendId) return [];
        return state.chats[chatFriendId] ?? [];
    }, [chatFriendId, state.chats]);

    const acceptedFriends = useMemo(
        () => state.friends.filter((friend) => friend.status === 'accepted'),
        [state.friends]
    );

    const filteredFriends = useMemo(() => {
        const q = searchInput.trim().toLowerCase();
        if (!q) return acceptedFriends;
        return acceptedFriends.filter((friend) => friend.pseudo.toLowerCase().includes(q));
    }, [searchInput, acceptedFriends]);

    const onlineCount = useMemo(
        () => acceptedFriends.filter((friend) => state.onlineUserIds.includes(friend.userId)).length,
        [acceptedFriends, state.onlineUserIds]
    );

    const chatFriend = useMemo(
        () => (chatFriendId ? acceptedFriends.find((friend) => friend.userId === chatFriendId) ?? null : null),
        [chatFriendId, acceptedFriends]
    );

    // Auto-check lobby status for invitations in current chat
    useEffect(() => {
        if (!activeMessages.length) return;
        activeMessages.forEach(msg => {
            if (msg.body.startsWith('[LOBBY_INVITE]:')) {
                const parts = msg.body.split(':');
                const lId = parseInt(parts[1]);
                if (!isNaN(lId) && !inactiveLobbies.has(lId)) {
                    game.checkLobby(lId);
                }
            }
        });
    }, [activeMessages.length, inactiveLobbies.size]);

    const containerStyle = variant === 'sidebar'
        ? `relative h-auto lg:h-full p-4 flex flex-col overflow-hidden bg-[#0d1214]/92 backdrop-blur-xl border border-[#314245] rounded-sm shadow-[0_8px_32px_rgba(0,0,0,0.8)] ${className}`
        : `fixed bottom-4 right-4 z-40 w-[360px] relative p-4 flex flex-col bg-[#0d1214]/92 backdrop-blur-xl border border-[#314245] rounded-sm shadow-2xl ${className}`;

    return (
        <>
            <aside className={containerStyle}>
                <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none">
                    <div className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute top-0 left-0 w-[1.5px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                </div>
                <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none">
                    <div className="absolute top-0 right-0 w-full h-[1.5px] bg-gradient-to-l from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute top-0 right-0 w-[1.5px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                </div>

                <div className="flex items-center justify-between border-b border-[#314245] pb-3">
                    <div className="flex items-center gap-2">
                        <img src="/ui/Beer.webp" alt="" className="w-5 h-5 object-contain" />
                        <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{t('social.network_title')}</h3>
                    </div>
                    <span className="text-[9px] font-bold text-[#4ade80] tracking-[0.25em] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
                        {onlineCount} {t('social.online').toUpperCase()}
                    </span>
                </div>

                {onMobileToggle && (
                    <Button
                        variant="simple"
                        onClick={onMobileToggle}
                        className="mt-3 flex h-8 w-full items-center justify-center border-[#314245] bg-[#11191c]/90 p-0 text-[#8b9ba0] hover:text-[#F5D76E] lg:hidden"
                        aria-label={isMobileCollapsed ? 'Open social panel' : 'Close social panel'}
                    >
                        <svg
                            className={`h-5 w-5 transition-transform duration-300 ${isMobileCollapsed ? '' : 'rotate-180'}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
                        </svg>
                    </Button>
                )}

                <div className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out lg:mt-4 lg:flex lg:flex-1 lg:min-h-0 lg:flex-col lg:opacity-100 ${isMobileCollapsed ? 'mt-0 grid-rows-[0fr] opacity-0' : 'mt-4 grid-rows-[1fr] opacity-100'}`}>
                    <div className="min-h-0 overflow-hidden flex flex-col">

                <div className="relative mb-4">
                    <Input
                        className="w-full pl-9 pr-3 bg-[#0a0f11] border border-[#233033] focus:border-[#F5D76E]/50 rounded-sm text-xs h-9 transition-colors text-[#f4eef5] placeholder-[#5a6c70]"
                        placeholder={t('social.search_friends')}
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <svg className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#5a6c70]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.602 10.602z" />
                    </svg>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto chat-scrollbar space-y-2 pr-1">
                    {filteredFriends.length === 0 ? (
                        <div className="py-8 text-center opacity-30">
                            <p className="text-[11px] font-bold text-[#8b9ba0]">{t('social.no_contacts_found')}</p>
                        </div>
                    ) : (
                        filteredFriends.map((friend) => {
                            const isOnline = state.onlineUserIds.includes(friend.userId);
                            const isActive = chatFriendId === friend.userId;
                            return (
                                <div
                                    key={friend.userId}
                                    className={`group border rounded-sm p-2 transition-all ${isActive ? 'bg-[#F5D76E]/5 border-[#F5D76E]/40 shadow-[0_0_12px_rgba(245,215,110,0.06)]' : 'bg-[#0b0e10] border-[#1f2a2d] hover:border-[#314245] hover:bg-[#101518]'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 flex items-center gap-3 text-left min-w-0">
                                            <Avatar
                                                src={friend.avatar}
                                                status={isOnline ? 'online' : 'offline'}
                                                borderVariant={isOnline ? 'gold' : 'none'}
                                                className="w-10 h-10"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-[13px] font-black text-[#f4eef5] truncate">
                                                    {friend.pseudo}
                                                </div>
                                                <div className={`text-[9px] font-bold uppercase tracking-widest ${isOnline ? 'text-[#4ade80]' : 'text-[#5a6c70]'}`}>
                                                    {isOnline ? t('social.available') : t('social.offline')}
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            variant="simple"
                                            className={`transition-colors p-1.5 bg-transparent border-none cursor-pointer flex items-center justify-center relative rounded-sm ${isActive ? 'text-[#F5D76E] bg-[#F5D76E]/10' : 'text-[#8b9ba0] hover:text-[#F5D76E] hover:bg-[#1f2a2d]'}`}
                                            onClick={() => {
                                                setChatFriendId(friend.userId);
                                                socialStore.setActiveFriend(friend.userId);
                                            }}
                                            aria-label="Send message"
                                        >
                                            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                                            </svg>
                                            {state.unreadCounts[friend.userId] > 0 && (
                                                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#f59e0b] shadow-[0_0_6px_#f59e0b] animate-pulse border border-[#0d1214]" />
                                            )}
                                        </Button>
                                        <Button
                                            variant="simple"
                                            className="text-[#8b9ba0] hover:text-[#F5D76E] transition-colors p-1 bg-transparent border-none cursor-pointer flex items-center justify-center rounded-sm hover:bg-[#1f2a2d]"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                            }}
                                            aria-label="Options"
                                        >
                                            <svg className="w-4 h-4 text-[#8b9ba0]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z" />
                                            </svg>
                                        </Button>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-2 pt-2 border-t border-[#1f2a2d] flex justify-center">
                                            {isInLobby && isOnline && (
                                                <Button
                                                    variant="gold"
                                                    size="sm"
                                                    className="mr-2 font-cinzel text-[10px] tracking-[0.15em] font-bold"
                                                    onClick={() => {
                                                        socialStore.inviteToLobby(friend.userId, lobbyId!, lobbyCode || '', "Join my game!");
                                                        setMenuFriendId(null);
                                                    }}
                                                >
                                                    {t('social.invite')}
                                                </Button>
                                            )}
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                className="font-cinzel text-[10px] tracking-[0.15em] font-bold"
                                                onClick={() => {
                                                    if (window.confirm(t('social.remove_confirm', { pseudo: friend.pseudo }))) {
                                                        socialStore.removeFriend(friend.userId);
                                                        setMenuFriendId(null);
                                                    }
                                                }}
                                            >
                                                {t('social.remove')}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {(import.meta.env.DEV || state.lastError) && (
                    <div className="mt-3 flex items-center justify-between text-[9px] font-bold text-[#5a6c70] tracking-widest border-t border-[#1a2325] pt-2">
                        <span>{import.meta.env.DEV ? `WS: ${state.connection.toUpperCase()}` : ''}</span>
                        {state.lastError && <span className="text-[#d94848] animate-pulse">{t('social.error_detected')}</span>}
                    </div>
                )}
                    </div>
                </div>
            </aside>

            {chatFriend && (
                <div className="fixed bottom-4 right-4 md:right-6 z-50 w-[360px] md:w-[380px] flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.85)] rounded-sm border border-[#314245] bg-[#0d1214]/95 backdrop-blur-xl animate-in fade-in slide-in-from-right-4 duration-300">
                    {/* Corner Highlighters */}
                    <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none">
                        <div className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-[#F5D76E]/60 to-transparent" />
                        <div className="absolute top-0 left-0 w-[1.5px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                    </div>
                    <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none">
                        <div className="absolute top-0 right-0 w-full h-[1.5px] bg-gradient-to-l from-[#F5D76E]/60 to-transparent" />
                        <div className="absolute top-0 right-0 w-[1.5px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 bg-[#0e1619]/90 border-b border-[#314245]">
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${state.onlineUserIds.includes(chatFriend.userId) ? 'bg-[#4ade80] shadow-[0_0_8px_#4ade80]' : 'bg-[#5a6c70]'}`} />
                            <h4 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{chatFriend.pseudo.toUpperCase()}</h4>
                        </div>
                        <Button
                            variant="simple"
                            className="text-[#8b9ba0] hover:text-[#d94848] transition-colors font-bold text-lg bg-transparent border-none cursor-pointer"
                            onClick={() => {
                                setChatFriendId(null);
                                socialStore.setActiveFriend(null);
                            }}
                        >
                            ✕
                        </Button>
                    </div>

                    <div className="h-64 overflow-y-auto p-4 flex flex-col gap-4 chat-scrollbar bg-[#0d1417]/30">
                        {activeMessages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                                <p className="text-[10px] font-bold text-[#8b9ba0]">{t('social.secure_connection')}</p>
                            </div>
                        ) : (
                            (() => {
                                const groups: { label: string; messages: typeof activeMessages }[] = [];
                                activeMessages.forEach((msg) => {
                                    const d = new Date(msg.createdAt);
                                    const label = d.toLocaleDateString();
                                    let group = groups.find((g) => g.label === label);
                                    if (!group) {
                                        group = { label, messages: [] };
                                        groups.push(group);
                                    }
                                    group.messages.push(msg);
                                });

                                return groups.map((group) => (
                                    <div key={group.label} className="flex flex-col gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="h-[1px] flex-1 bg-[#1a2325]" />
                                            <span className="text-[9px] font-bold text-[#5a6c70] tracking-widest uppercase">
                                                {group.label}
                                            </span>
                                            <div className="h-[1px] flex-1 bg-[#1a2325]" />
                                        </div>
                                        {group.messages.map((msg) => {
                                            const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                            const isMe = msg.fromUserId === me;
                                            return (
                                                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in duration-200`}>
                                                    <div className="flex items-center gap-2 mb-1 px-1">
                                                        <span className="text-[8px] text-[#5a6c70] font-bold tabular-nums">{time}</span>
                                                        <span className={`text-[8px] font-bold uppercase tracking-wider ${isMe ? 'text-[#F5D76E]' : 'text-[#60a5fa]'}`}>
                                                            {isMe ? t('social.you') : chatFriend.pseudo}
                                                        </span>
                                                    </div>
                                                    <p className={`max-w-[85%] text-[11px] font-medium leading-relaxed break-words px-3 py-2 border rounded-sm shadow-[0_2px_8px_rgba(0,0,0,0.15)] ${
                                                        isMe ? 'bg-[#F5D76E]/5 border-[#F5D76E]/20 text-[#f4eef5]' : 'bg-[#131b1e]/90 border-[#314245] text-[#f4eef5]/90'
                                                    }`}>
                                                        {msg.body.startsWith('[LOBBY_INVITE]:') ? (
                                                            <div className="mt-1.5 p-3 bg-[#1a1500] border border-[#AA7C11] rounded-sm shadow-[0_0_10px_rgba(245,215,110,0.1)]">
                                                                <div className="font-cinzel text-[#F5D76E] text-[10px] font-bold tracking-[0.18em] mb-1 text-center [text-shadow:0_0_8px_rgba(245,215,110,0.4)]">{t('social.lobby_invitation')}</div>
                                                                {msg.body.split(':')[3] && (
                                                                    <div className="text-[#8b9ba0] text-[10px] text-center italic mb-2.5">"{msg.body.split(':')[3]}"</div>
                                                                )}
                                                                {(() => {
                                                                    const parts = msg.body.split(':');
                                                                    const lId = parseInt(parts[1]);
                                                                    const lCode = parts[2];
                                                                    const isInactive = inactiveLobbies.has(lId);

                                                                    return (
                                                                        <div className="flex flex-col gap-1.5">
                                                                            <Button 
                                                                                variant="gold" 
                                                                                disabled={isInactive}
                                                                                className={`w-full py-1.5 text-[10px] font-bold tracking-[0.15em] font-cinzel ${isInactive ? 'grayscale opacity-30 border-none' : 'bg-[#1a1500] hover:bg-[#2b2300] border-[#AA7C11]'}`}
                                                                                onClick={() => {
                                                                                    if (lCode && lCode.trim()) {
                                                                                        game.joinLobbyByCode(lCode.trim());
                                                                                    } else if (!isNaN(lId)) {
                                                                                        game.joinLobby(lId);
                                                                                    }
                                                                                }}
                                                                            >
                                                                                {isInactive ? t('social.session_expired') : t('social.join_lobby')}
                                                                            </Button>
                                                                            {!isInactive && lCode && (
                                                                                <Button
                                                                                    variant="simple"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        const link = `${window.location.origin}/join/${lCode}`;
                                                                                        navigator.clipboard.writeText(link);
                                                                                        alert(t('social.link_copied'));
                                                                                    }}
                                                                                    className="w-full text-center text-[9px] font-cinzel text-[#8b9ba0] hover:text-[#F5D76E] transition-colors tracking-widest uppercase mt-0.5"
                                                                                >
                                                                                    {t('social.copy_link')}
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </div>
                                                        ) : (
                                                            msg.body
                                                        )}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ));
                            })()
                        )}
                    </div>

                    <form
                        className="p-3 bg-[#0e1619] border-t border-[#314245] flex gap-2 items-center"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!chatFriendId || !messageInput.trim()) return;
                            socialStore.sendPrivateMessage(chatFriendId, messageInput.trim());
                            setMessageInput('');
                        }}
                    >
                        <Input
                            className="flex-1 px-3 h-9 text-[11px] bg-[#0b0e10] border border-[#1f2a2d] focus:border-[#F5D76E]/50 rounded-sm text-[#f4eef5] placeholder-[#5a6c70]"
                            placeholder={t('social.enter_message')}
                            value={messageInput}
                            onChange={(e) => setMessageInput(e.target.value)}
                        />
                        <Button variant="gold" size="sm" type="submit" disabled={!messageInput.trim()} className="font-cinzel text-[10px] font-bold tracking-[0.18em]">
                            {t('social.send')}
                        </Button>
                    </form>
                </div>
            )}
        </>
    );
}
