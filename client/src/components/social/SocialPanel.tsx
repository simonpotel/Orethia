import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { ui } from '@/components/ui/theme';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

export interface SocialPanelProps {
    variant?: 'floating' | 'sidebar';
    className?: string;
}

export function SocialPanel({ variant = 'floating', className = '' }: SocialPanelProps) {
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
    const [inviteMessage, setInviteMessage] = useState('');
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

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
        ? `relative h-full p-4 flex flex-col overflow-hidden bg-[#263335]/70 backdrop-blur-md border border-[#1a2325] rounded-sm shadow-[0_8px_24px_rgba(0,0,0,0.6)] ${className}`
        : `fixed bottom-4 right-4 z-40 w-[360px] relative p-4 flex flex-col bg-[#263335]/70 backdrop-blur-md border border-[#1a2325] rounded-sm shadow-2xl ${className}`;

    return (
        <>
            <aside className={containerStyle}>
                <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-[#F5D76E]/50" />
                    <div className="absolute top-0 left-0 w-[1px] h-full bg-[#F5D76E]/50" />
                </div>
                <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none">
                    <div className="absolute top-0 right-0 w-full h-[1px] bg-[#F5D76E]/50" />
                    <div className="absolute top-0 right-0 w-[1px] h-full bg-[#F5D76E]/50" />
                </div>

                <div className="flex items-center justify-between mb-4 border-b border-[#314245] pb-3">
                    <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">Social Network</h3>
                    <span className="text-[9px] font-bold text-[#4ade80] tracking-[0.25em] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
                        {onlineCount} ONLINE
                    </span>
                </div>

                <div className="relative mb-4">
                    <Input
                        className="w-full px-3"
                        placeholder="Search friend..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto chat-scrollbar space-y-2 pr-1">
                    {filteredFriends.length === 0 ? (
                        <div className="py-8 text-center opacity-30">
                            <p className="text-[11px] font-bold text-[#8b9ba0]">No contacts found.</p>
                        </div>
                    ) : (
                        filteredFriends.map((friend) => {
                            const isOnline = state.onlineUserIds.includes(friend.userId);
                            const isActive = chatFriendId === friend.userId;
                            return (
                                <div
                                    key={friend.userId}
                                    className={`group border rounded-sm p-2 transition-all ${isActive ? 'bg-[#F5D76E]/10 border-[#F5D76E]/40' : 'bg-[#0d1417] border-[#1a2325] hover:border-[#314245]'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <button
                                            className="flex-1 flex items-center gap-3 text-left min-w-0 bg-transparent border-none cursor-pointer"
                                            onClick={() => {
                                                setChatFriendId(friend.userId);
                                                socialStore.setActiveFriend(friend.userId);
                                            }}
                                        >
                                            <Avatar
                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.pseudo}`}
                                                status={isOnline ? 'online' : 'offline'}
                                                className="w-10 h-10"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-[13px] font-bold text-[#f4eef5] truncate">
                                                    {friend.pseudo}
                                                </div>
                                                <div className={`text-[9px] font-bold uppercase tracking-widest ${isOnline ? 'text-[#4ade80]' : 'text-[#5a6c70]'}`}>
                                                    {isOnline ? 'Available' : 'Unavailable'}
                                                </div>
                                            </div>
                                        </button>
                                        <button
                                            className="text-[#8b9ba0] hover:text-[#F5D76E] transition-colors p-1 text-lg font-bold bg-transparent border-none cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                            }}
                                        >
                                            •••
                                        </button>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-2 pt-2 border-t border-[#1a2325] flex justify-center">
                                            {isInLobby && (
                                                <Button
                                                    variant="gold"
                                                    size="sm"
                                                    className="mr-2"
                                                    onClick={() => {
                                                        socialStore.inviteToLobby(friend.userId, lobbyId!, lobbyCode || '', "Join my game!");
                                                        setMenuFriendId(null);
                                                    }}
                                                >
                                                    INVITE
                                                </Button>
                                            )}
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => {
                                                    if (window.confirm(`Remove ${friend.pseudo}?`)) {
                                                        socialStore.removeFriend(friend.userId);
                                                        setMenuFriendId(null);
                                                    }
                                                }}
                                            >
                                                REMOVE
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="mt-3 flex items-center justify-between text-[9px] font-bold text-[#5a6c70] tracking-widest border-t border-[#1a2325] pt-2">
                    <span>WS: {state.connection.toUpperCase()}</span>
                    {state.lastError && <span className="text-[#d94848] animate-pulse">ERROR DETECTED</span>}
                </div>
            </aside>

            {chatFriend && (
                <div className={`fixed bottom-4 right-[400px] z-50 w-[380px] ${ui.panel} flex flex-col shadow-2xl animate-in fade-in slide-in-from-right-4 duration-300`}>
                    <div className="flex items-center justify-between px-4 py-3 bg-[#1a2325]/60 border-b border-[#314245]">
                        <h4 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{chatFriend.pseudo.toUpperCase()}</h4>
                        <button
                            className="text-[#8b9ba0] hover:text-[#F5D76E] transition-colors font-bold text-xl bg-transparent border-none cursor-pointer"
                            onClick={() => {
                                setChatFriendId(null);
                                socialStore.setActiveFriend(null);
                            }}
                        >
                            ✕
                        </button>
                    </div>

                    <div className="h-64 overflow-y-auto p-4 flex flex-col gap-4 chat-scrollbar bg-[#0d1417]/30">
                        {activeMessages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                                <p className="text-[10px] font-bold text-[#8b9ba0]">Secure connection established.</p>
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
                                                            {isMe ? 'You' : chatFriend.pseudo}
                                                        </span>
                                                    </div>
                                                    <p className={`max-w-[85%] text-[11px] font-medium leading-relaxed break-words px-3 py-2 border rounded-sm ${
                                                        isMe ? 'bg-[#F5D76E]/5 border-[#F5D76E]/20 text-[#f4eef5]' : 'bg-[#263335] border-[#1a2325] text-[#f4eef5]/80'
                                                    }`}>
                                                        {msg.body.startsWith('[LOBBY_INVITE]:') ? (
                                                            <div className="mt-2 p-3 bg-[#F5D76E]/10 border border-[#F5D76E]/30 rounded-sm">
                                                                <div className="font-cinzel text-[#F5D76E] text-[10px] font-bold tracking-widest mb-1">LOBBY INVITATION</div>
                                                                {msg.body.split(':')[3] && (
                                                                    <div className="text-[#8c8577] text-[10px] italic mb-2">"{msg.body.split(':')[3]}"</div>
                                                                )}
                                                                {(() => {
                                                                    const parts = msg.body.split(':');
                                                                    const lId = parseInt(parts[1]);
                                                                    const lCode = parts[2];
                                                                    const isInactive = inactiveLobbies.has(lId);

                                                                    return (
                                                                        <>
                                                                        <Button 
                                                                            variant="gold" 
                                                                            disabled={isInactive}
                                                                            className={`w-full py-1.5 text-[10px] ${isInactive ? 'grayscale opacity-50' : 'bg-[#F5D76E]/20 hover:bg-[#F5D76E]/30 border-[#F5D76E]/50'}`}
                                                                            onClick={() => {
                                                                                if (lCode && lCode.trim()) {
                                                                                    game.joinLobbyByCode(lCode.trim());
                                                                                } else if (!isNaN(lId)) {
                                                                                    game.joinLobby(lId);
                                                                                }
                                                                            }}
                                                                        >
                                                                            {isInactive ? 'SESSION EXPIRED' : 'JOIN LOBBY'}
                                                                        </Button>
                                                                        {!isInactive && lCode && (
                                                                            <button 
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    const link = `${window.location.origin}/join/${lCode}`;
                                                                                    navigator.clipboard.writeText(link);
                                                                                    alert('Joining link copied!');
                                                                                }}
                                                                                className="mt-1.5 w-full text-center text-[9px] font-cinzel text-[#8c8577] hover:text-[#cba85d] transition-colors tracking-widest uppercase"
                                                                            >
                                                                                Copy Join Link
                                                                            </button>
                                                                        )}
                                                                    </>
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
                        className="p-3 bg-[#1a2325]/40 border-t border-[#314245] flex gap-2 items-center"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!chatFriendId || !messageInput.trim()) return;
                            socialStore.sendPrivateMessage(chatFriendId, messageInput.trim());
                            setMessageInput('');
                        }}
                    >
                        <Input
                            className="flex-1 px-3 h-9 text-[11px]"
                            placeholder="Transmit message..."
                            value={messageInput}
                            onChange={(e) => setMessageInput(e.target.value)}
                        />
                        <Button variant="gold" size="sm" type="submit" disabled={!messageInput.trim()}>
                            SEND
                        </Button>
                    </form>
                </div>
            )}
        </>
    );
}
