import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';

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
    const [friendPseudoInput, setFriendPseudoInput] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [messageInput, setMessageInput] = useState('');

    useEffect(() => {
        socialStore.init();
        return socialStore.subscribe(setState);
    }, []);

    useEffect(() => {
        const query = friendPseudoInput.trim();
        const timer = window.setTimeout(() => {
            socialStore.searchUsers(query);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [friendPseudoInput]);

    const activeMessages = useMemo(() => {
        if (!state.activeFriendId) return [];
        return state.chats[state.activeFriendId] ?? [];
    }, [state.activeFriendId, state.chats]);

    const filteredFriends = useMemo(() => {
        const q = searchInput.trim().toLowerCase();
        if (!q) return state.friends;
        return state.friends.filter((friend) => {
            const pseudo = friend.pseudo.toLowerCase();
            return pseudo.includes(q);
        });
    }, [searchInput, state.friends]);

    const onlineCount = useMemo(
        () => state.friends.filter((friend) => presenceFromStatus(friend.status) === 'online').length,
        [state.friends]
    );

    const me = authStore.getState().user?.id ?? 0;
    const panelClassName =
        variant === 'sidebar'
            ? `w-full h-full rounded-sm border border-[#3a352a] bg-[#1a1814]/80 p-4 backdrop-blur-md overflow-hidden ${className}`
            : `fixed bottom-4 right-4 z-40 w-[360px] rounded-lg border border-slate-700 bg-slate-900/95 p-3 shadow-xl backdrop-blur ${className}`;
    const inputClass =
        'w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors';

    return (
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
                <div className="flex gap-2">
                    <input
                        className={inputClass}
                        placeholder="Add by pseudo"
                        value={friendPseudoInput}
                        onChange={(e) => setFriendPseudoInput(e.target.value)}
                    />
                    <button
                        className="px-3 border border-[#cba85d]/40 text-[#cba85d] font-cinzel font-bold tracking-[0.12em] text-[10px] hover:bg-[#cba85d]/10 transition-colors"
                        onClick={() => {
                            socialStore.sendFriendRequest(friendPseudoInput);
                            setFriendPseudoInput('');
                        }}
                    >
                        ADD
                    </button>
                </div>
                {state.searchResults.length > 0 && (
                    <div className="mt-2 border border-[#3a352a] bg-[#0f0e0c] max-h-28 overflow-auto">
                        {state.searchResults.map((candidate) => (
                            <button
                                key={candidate.userId}
                                className="w-full text-left px-3 py-2 text-xs font-lato text-[#e0dcd0] border-b border-[#3a352a] last:border-b-0 hover:bg-[#2a2620]/70"
                                onClick={() => {
                                    setFriendPseudoInput(candidate.pseudo);
                                    socialStore.sendFriendRequest(candidate.pseudo);
                                    setFriendPseudoInput('');
                                }}
                            >
                                {candidate.pseudo}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex-1 min-h-0 mb-3 overflow-y-auto scrollbar-hide space-y-1 pr-1">
                {filteredFriends.length === 0 ? (
                    <div className="p-2 text-xs text-[#8c8577] font-lato">No matching friends</div>
                ) : (
                    filteredFriends.map((friend) => {
                        const presence = state.onlineUserIds.includes(friend.userId)
                            ? 'online'
                            : presenceFromStatus(friend.status);
                        const isActive = state.activeFriendId === friend.userId;
                        return (
                            <button
                                key={friend.userId}
                                className={`w-full flex items-center gap-3 p-2 text-left border rounded-sm transition-all group ${isActive
                                        ? 'bg-[#2a2620]/90 border-[#cba85d]/40'
                                        : 'border-transparent hover:bg-[#2a2620]/80 hover:border-[#3a352a]'
                                    }`}
                                onClick={() => socialStore.setActiveFriend(friend.userId)}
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
                                {friend.status === 'pending_in' && (
                                    <button
                                        className="px-2 py-1 border border-[#cba85d]/50 text-[#cba85d] font-cinzel text-[9px] tracking-wider hover:bg-[#cba85d]/10 transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            socialStore.acceptFriendRequest(friend.userId);
                                        }}
                                    >
                                        ACCEPT
                                    </button>
                                )}
                            </button>
                        );
                    })
                )}
            </div>

            <div className="mb-2 h-40 overflow-auto border border-[#3a352a] bg-[#0a0908] p-2 text-xs">
                {state.activeFriendId === null ? (
                    <div className="text-[#8c8577] font-lato">Select a friend to chat</div>
                ) : activeMessages.length === 0 ? (
                    <div className="text-[#8c8577] font-lato">No messages yet</div>
                ) : (
                    activeMessages.map((msg) => (
                        <div key={msg.id} className="mb-1 text-[#e0dcd0] font-lato">
                            <span className="text-[#cba85d]">{msg.fromUserId === me ? 'You' : `User #${msg.fromUserId}`}: </span>
                            {msg.body}
                        </div>
                    ))
                )}
            </div>

            <div className="flex gap-2">
                <input
                    className={inputClass}
                    placeholder={state.activeFriendId ? 'Message...' : 'Select a friend first'}
                    value={messageInput}
                    disabled={!state.activeFriendId}
                    onChange={(e) => setMessageInput(e.target.value)}
                />
                <button
                    className="px-3 border border-[#cba85d]/40 text-[#cba85d] font-cinzel font-bold tracking-[0.12em] text-[10px] hover:bg-[#cba85d]/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    disabled={!state.activeFriendId}
                    onClick={() => {
                        if (!state.activeFriendId) return;
                        socialStore.sendPrivateMessage(state.activeFriendId, messageInput);
                        setMessageInput('');
                    }}
                >
                    SEND
                </button>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-lato">
                <span className="text-[#8c8577]">WS: {state.connection}</span>
                {state.lastError && <span className="text-rose-400">{state.lastError}</span>}
            </div>
        </aside>
    );
}
