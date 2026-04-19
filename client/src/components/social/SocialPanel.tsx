import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';

export interface SocialPanelProps {
    variant?: 'floating' | 'sidebar';
    className?: string;
}

function statusLabel(status: SocialState['friends'][number]['status']): string {
    switch (status) {
        case 'pending_in':
            return 'Incoming request';
        case 'pending_out':
            return 'Request sent';
        case 'blocked':
            return 'Blocked';
        default:
            return 'Friend';
    }
}

function presenceFromStatus(status: SocialState['friends'][number]['status']): 'online' | 'away' | 'offline' {
    if (status === 'pending_in' || status === 'pending_out') return 'away';
    return 'offline';
}

function presenceBadgeClass(presence: 'online' | 'away' | 'offline'): string {
    if (presence === 'online') return 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]';
    if (presence === 'away') return 'bg-yellow-500';
    return 'bg-gray-600';
}

function presenceLabel(presence: 'online' | 'away' | 'offline'): string {
    if (presence === 'online') return 'ONLINE';
    if (presence === 'away') return 'PENDING';
    return 'OFFLINE';
}

function initialsFromPseudo(pseudo: string): string {
    const clean = pseudo.trim();
    if (!clean) return '?';
    return clean.slice(0, 2).toUpperCase();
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
        return acceptedFriends.filter((friend) => {
            const pseudo = friend.pseudo.toLowerCase();
            return pseudo.includes(q);
        });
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
    const panelClassName =
        variant === 'sidebar'
            ? `w-full h-full rounded-sm border border-[#3a352a] bg-[#1a1814]/80 p-4 backdrop-blur-md overflow-hidden ${className}`
            : `fixed bottom-4 right-4 z-40 w-[360px] rounded-lg border border-slate-700 bg-slate-900/95 p-3 shadow-xl backdrop-blur ${className}`;
    const inputClass =
        'w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors';

    return (
        <>
        <aside className={`${panelClassName} flex flex-col`}>
            <div className="mb-4 border-b border-[#3a352a]/50 pb-4">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-cinzel font-bold text-[#cba85d] text-xs tracking-[0.2em]">SOCIAL NETWORK</h3>
                    <span className="text-[#8c8577] text-[10px] font-lato">{onlineCount} ONLINE</span>
                </div>
                <div className="mb-2">
                    <input
                        className={inputClass}
                        placeholder="Search friend..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex-1 min-h-0 mb-3 overflow-y-auto chat-scrollbar space-y-1 pr-1">
                {filteredFriends.length === 0 ? (
                    <div className="p-2 text-xs text-[#8c8577] font-lato">No matching friends</div>
                ) : (
                    filteredFriends.map((friend) => {
                        const presence = state.onlineUserIds.includes(friend.userId)
                            ? 'online'
                            : presenceFromStatus(friend.status);
                        const isActive = chatFriendId === friend.userId;
                        return (
                            <div
                                key={friend.userId}
                                className={`w-full p-2 text-left border rounded-sm transition-all group ${isActive
                                        ? 'bg-[#2a2620]/90 border-[#cba85d]/40'
                                        : 'border-transparent hover:bg-[#2a2620]/80 hover:border-[#3a352a]'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                <button
                                    className="flex items-center gap-3 min-w-0 flex-1"
                                    onClick={() => {
                                        setChatFriendId(friend.userId);
                                        socialStore.setActiveFriend(friend.userId);
                                    }}
                                >
                                <div className="relative shrink-0">
                                    <div className="w-10 h-10 rounded-sm bg-[#2a2620] border border-[#3a352a] flex items-center justify-center text-[#d9c488] font-cinzel text-xs">
                                        {initialsFromPseudo(friend.pseudo)}
                                    </div>
                                    <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#1a1814] ${presenceBadgeClass(presence)}`} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="font-lato font-bold text-xs text-[#e0dcd0] truncate group-hover:text-white">
                                        {friend.pseudo}
                                    </div>
                                    <div className="font-cinzel text-[9px] text-[#8c8577] tracking-wider truncate">
                                        {presenceLabel(presence)} - {statusLabel(friend.status).toUpperCase()}
                                    </div>
                                </div>
                                </button>
                                <Button
                                    variant="secondary"
                                    className="relative px-2 py-1 text-[10px] leading-none border-[#cba85d]/40 text-[#cba85d] hover:bg-[#cba85d]/10"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setChatFriendId(friend.userId);
                                        socialStore.setActiveFriend(friend.userId);
                                    }}
                                    aria-label={`Open chat with ${friend.pseudo}`}
                                >
                                    <svg
                                        className="w-3.5 h-3.5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M4 7.5L11.2929 12.3603C11.7337 12.6542 12.2663 12.6542 12.7071 12.3603L20 7.5"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                        <rect
                                            x="3.25"
                                            y="5.25"
                                            width="17.5"
                                            height="13.5"
                                            rx="2.2"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                        />
                                    </svg>
                                    {(state.unreadCounts[friend.userId] ?? 0) > 0 && (
                                        <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[9px] leading-4 text-center font-bold">
                                            {state.unreadCounts[friend.userId] > 99 ? '99+' : state.unreadCounts[friend.userId]}
                                        </span>
                                    )}
                                </Button>
                                <Button
                                    variant="secondary"
                                    className="px-2 py-1 text-[10px] leading-none border-[#3a352a] text-[#cba85d] hover:bg-[#2a2620]"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                    }}
                                    aria-label={`Actions for ${friend.pseudo}`}
                                >
                                    •••
                                </Button>
                                </div>
                                {menuFriendId === friend.userId && friend.status === 'accepted' && (
                                    <div className="mt-2 border border-[#3a352a] bg-[#0f0e0c]">
                                        <button
                                            className="w-full text-left px-3 py-2 text-[11px] font-lato text-rose-300 hover:bg-rose-600/10 transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const ok = window.confirm(`Remove ${friend.pseudo} from your friends?`);
                                                setMenuFriendId(null);
                                                if (!ok) return;
                                                socialStore.removeFriend(friend.userId);
                                            }}
                                        >
                                            Remove this friend
                                        </button>
                                    </div>
                                )}
                                {friend.status !== 'accepted' && menuFriendId === friend.userId && (
                                    <div className="mt-2 border border-[#3a352a] bg-[#0f0e0c] px-3 py-2 text-[11px] text-[#8c8577] font-lato">
                                        No actions available
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-lato">
                <span className="text-[#8c8577]">WS: {state.connection}</span>
                {state.lastError && <span className="text-rose-400">{state.lastError}</span>}
            </div>
        </aside>
        {chatFriend && (
            <div className="fixed bottom-4 right-4 z-50 w-[380px] border border-[#3a352a] bg-[#1a1814]/95 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between px-3 py-2 border-b border-[#3a352a]/60 bg-gradient-to-b from-[#2a2620]/40 to-transparent">
                    <h4 className="font-cinzel text-[#cba85d] text-xs tracking-[0.16em]">CHAT - {chatFriend.pseudo.toUpperCase()}</h4>
                    <button
                        className="text-[#8c8577] hover:text-[#cba85d] transition-colors"
                        onClick={() => {
                            setChatFriendId(null);
                            socialStore.setActiveFriend(null);
                        }}
                        aria-label="Close chat window"
                    >
                        ✕
                    </button>
                </div>
                <div className="h-52 overflow-auto chat-scrollbar border-y border-[#3a352a] bg-[#0a0908] p-3 text-xs flex flex-col gap-2">
                    {activeMessages.length === 0 ? (
                        <div className="text-[#8c8577] font-lato">No messages yet</div>
                    ) : (
                        (() => {
                            const groups: { label: string; messages: typeof activeMessages }[] = [];
                            activeMessages.forEach((msg) => {
                                const d = new Date(msg.createdAt);
                                const label = d.toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                });
                                let group = groups.find((g) => g.label === label);
                                if (!group) {
                                    group = { label, messages: [] };
                                    groups.push(group);
                                }
                                group.messages.push(msg);
                            });

                            return groups.map((group) => (
                                <div key={group.label} className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2 my-2">
                                        <div className="h-[1px] flex-1 bg-[#3a352a]/50" />
                                        <span className="text-[9px] font-cinzel text-[#8c8577] tracking-widest uppercase">
                                            {group.label}
                                        </span>
                                        <div className="h-[1px] flex-1 bg-[#3a352a]/50" />
                                    </div>
                                    {group.messages.map((msg) => {
                                        const time = new Date(msg.createdAt).toLocaleTimeString('en-US', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            hour12: false,
                                        });
                                        return (
                                            <div key={msg.id} className="text-[#e0dcd0] font-lato flex flex-col">
                                                <div className="flex justify-between items-baseline gap-2">
                                                    <span className="text-[#cba85d] font-bold text-[10px]">
                                                        {msg.fromUserId === me ? 'YOU' : chatFriend.pseudo.toUpperCase()}
                                                    </span>
                                                    <span className="text-[9px] text-[#8c8577]/70 tabular-nums">
                                                        {time}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 leading-relaxed break-words">
                                                    {msg.body}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ));
                        })()
                    )}
                </div>
                <div className="p-3 flex gap-2">
                    <input
                        className={inputClass}
                        placeholder="Message..."
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                    />
                    <button
                        className="px-3 border border-[#cba85d]/40 text-[#cba85d] font-cinzel font-bold tracking-[0.12em] text-[10px] hover:bg-[#cba85d]/10 transition-colors"
                        onClick={() => {
                            if (!chatFriendId) return;
                            socialStore.sendPrivateMessage(chatFriendId, messageInput);
                            setMessageInput('');
                        }}
                    >
                        SEND
                    </button>
                </div>
            </div>
        )}
        </>
    );
}
