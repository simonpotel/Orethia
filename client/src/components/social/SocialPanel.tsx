import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { ui } from '@/components/ui/theme';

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

    const me = authStore.getState().user?.id ?? 0;
    const chatFriend = useMemo(
        () => (chatFriendId ? acceptedFriends.find((friend) => friend.userId === chatFriendId) ?? null : null),
        [chatFriendId, acceptedFriends]
    );

    const containerStyle = variant === 'sidebar'
        ? `${ui.panel} h-full p-4 flex flex-col overflow-hidden ${className}`
        : `fixed bottom-4 right-4 z-40 w-[360px] ${ui.panel} p-4 flex flex-col shadow-2xl backdrop-blur-md ${className}`;

    return (
        <>
            <aside className={containerStyle}>
                <div className="flex items-center justify-between mb-4 border-b-2 border-[#0d0d0f] pb-3">
                    <div className="flex items-center gap-2">
                        <h3 className={ui.label}>Social Network</h3>
                    </div>
                    <span className="text-[10px] font-black text-[#4ade80] tracking-wider">{onlineCount} ONLINE</span>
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
                            <p className="text-[11px] font-bold">No contacts found.</p>
                        </div>
                    ) : (
                        filteredFriends.map((friend) => {
                            const isOnline = state.onlineUserIds.includes(friend.userId);
                            const isActive = chatFriendId === friend.userId;
                            return (
                                <div
                                    key={friend.userId}
                                    className={`group border-2 rounded-sm p-2 transition-all ${isActive ? 'bg-[#e89a42]/10 border-[#e89a42]/40' : 'bg-[#050507] border-[#0d0d0f] hover:border-[#1e1e24]'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Button
                                            className="flex-1 flex items-center gap-3 text-left min-w-0 bg-transparent border-none shadow-none p-0 h-auto"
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
                                                <div className="text-[13px] font-black text-[#f4eef5] truncate group-hover:text-white">
                                                    {friend.pseudo}
                                                </div>
                                                <div className={`text-[9px] font-black uppercase tracking-widest ${isOnline ? 'text-[#4ade80]' : 'text-[#2a2a35]'}`}>
                                                    {isOnline ? 'Available' : 'Unavailable'}
                                                </div>
                                            </div>
                                        </Button>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                className="text-[#2a2a35] hover:text-[#e5c158] transition-colors p-1 text-lg font-bold bg-transparent border-none shadow-none min-w-0 h-auto"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                                }}
                                            >
                                                •••
                                            </Button>
                                        </div>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-2 pt-2 border-t border-[#0d0d0f]">
                                            <Button
                                                variant="danger"
                                                className="w-full py-1.5 text-[9px] uppercase tracking-widest h-auto min-h-0"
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

                <div className="mt-3 flex items-center justify-between text-[9px] font-black text-[#2a2a35] tracking-widest border-t border-[#0d0d0f] pt-2">
                    <span>WS: {state.connection.toUpperCase()}</span>
                    {state.lastError && <span className="text-[#d94848] animate-pulse">ERROR DETECTED</span>}
                </div>
            </aside>

            {chatFriend && (
                <div className={`fixed bottom-4 right-[400px] z-50 w-[380px] ${ui.panel} flex flex-col shadow-2xl animate-in fade-in slide-in-from-right-4 duration-300`}>
                    <div className="flex items-center justify-between px-4 py-3 bg-[#0d0d0f]/60 border-b-2 border-[#0d0d0f]">
                        <div className="flex items-center gap-2">
                            <h4 className={ui.title + " text-[11px]"}>{chatFriend.pseudo.toUpperCase()}</h4>
                        </div>
                        <Button
                            className="text-[#2a2a35] hover:text-[#e5c158] transition-colors font-bold text-xl bg-transparent border-none shadow-none min-w-0 h-auto"
                            onClick={() => {
                                setChatFriendId(null);
                                socialStore.setActiveFriend(null);
                            }}
                        >
                            ✕
                        </Button>
                    </div>

                    <div className="h-64 overflow-y-auto p-4 flex flex-col gap-4 chat-scrollbar bg-[#050507]/20">
                        {activeMessages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                                <p className="text-[10px] font-bold">Secure connection established.</p>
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
                                            <div className="h-[1px] flex-1 bg-[#0d0d0f]" />
                                            <span className="text-[9px] font-black text-[#2a2a35] tracking-widest uppercase">
                                                {group.label}
                                            </span>
                                            <div className="h-[1px] flex-1 bg-[#0d0d0f]" />
                                        </div>
                                        {group.messages.map((msg) => {
                                            const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                            const isMe = msg.fromUserId === me;
                                            return (
                                                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in duration-200`}>
                                                    <div className="flex items-center gap-2 mb-1 px-1">
                                                        <span className="text-[8px] text-[#2a2a35] font-black tabular-nums">{time}</span>
                                                        <span className={`text-[8px] font-black uppercase tracking-wider ${isMe ? 'text-[#e5c158]' : 'text-[#60a5fa]'}`}>
                                                            {isMe ? 'You' : chatFriend.pseudo}
                                                        </span>
                                                    </div>
                                                    <p className={`max-w-[85%] text-[11px] font-bold leading-relaxed break-words px-3 py-2 border-2 rounded-sm ${
                                                        isMe ? 'bg-[#e89a42]/5 border-[#e89a42]/20 text-[#f4eef5]' : 'bg-[#0a0a0c] border-[#0d0d0f] text-[#f4eef5]/80'
                                                    }`}>
                                                        {msg.body}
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
                        className="p-3 bg-[#0d0d0f]/40 border-t-2 border-[#0d0d0f] flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!chatFriendId || !messageInput.trim()) return;
                            socialStore.sendPrivateMessage(chatFriendId, messageInput.trim());
                            setMessageInput('');
                        }}
                    >
                        <div className="relative flex-1">
                            <Input
                                className="w-full px-3 h-9 text-[11px]"
                                placeholder="Transmit message..."
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                            />
                        </div>
                        <Button
                            variant="primary"
                            className="px-4 h-9 font-black text-[10px] tracking-widest shadow-none"
                            disabled={!messageInput.trim()}
                        >
                            SEND
                        </Button>
                    </form>
                </div>
            )}
        </>
    );
}



