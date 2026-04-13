import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';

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

function initialsFromPseudo(pseudo: string): string {
    const clean = pseudo.trim();
    if (!clean) return '?';
    return clean.slice(0, 2).toUpperCase();
}

export function SocialPage() {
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

    const me = authStore.getState().user?.id ?? 0;
    const filteredFriends = useMemo(() => {
        const q = searchInput.trim().toLowerCase();
        if (!q) return state.friends;
        return state.friends.filter((f) => f.pseudo.toLowerCase().includes(q));
    }, [searchInput, state.friends]);

    const activeMessages = useMemo(() => {
        if (!state.activeFriendId) return [];
        return state.chats[state.activeFriendId] ?? [];
    }, [state.activeFriendId, state.chats]);

    const pendingIncoming = state.friends.filter((f) => f.status === 'pending_in');
    const onlineCount = state.friends.filter((f) => state.onlineUserIds.includes(f.userId)).length;

    return (
        <section className="w-full max-w-7xl flex-1 grid grid-cols-1 xl:grid-cols-[320px_1fr_320px] gap-6 lg:gap-8 h-auto lg:h-full relative z-20">
            <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col min-h-[500px]">
                <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">FRIENDS</h3>
                <input
                    className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 mb-2 focus:outline-none focus:border-[#cba85d]/50"
                    placeholder="Search by pseudo..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                />
                <div className="flex gap-2 mb-4">
                    <input
                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50"
                        placeholder="Add by pseudo"
                        value={friendPseudoInput}
                        onChange={(e) => setFriendPseudoInput(e.target.value)}
                    />
                    <button
                        className="px-3 border border-[#cba85d]/40 text-[#cba85d] font-cinzel text-[11px] tracking-wider hover:bg-[#cba85d]/10 transition-colors"
                        onClick={() => {
                            socialStore.sendFriendRequest(friendPseudoInput);
                            setFriendPseudoInput('');
                        }}
                    >
                        ADD
                    </button>
                </div>
                {state.searchResults.length > 0 && (
                    <div className="mb-4 border border-[#3a352a] bg-[#0f0e0c] max-h-36 overflow-auto">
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
                <div className="flex-1 overflow-auto space-y-2 pr-1">
                    {filteredFriends.map((friend) => {
                        const isActive = state.activeFriendId === friend.userId;
                        const isOnline = state.onlineUserIds.includes(friend.userId);
                        return (
                            <button
                                key={friend.userId}
                                className={`w-full text-left border rounded-sm p-2 flex items-center gap-3 ${isActive ? 'border-[#cba85d]/50 bg-[#2a2620]/90' : 'border-[#3a352a] hover:bg-[#2a2620]/60'}`}
                                onClick={() => socialStore.setActiveFriend(friend.userId)}
                            >
                                <div className="relative">
                                    <div className="w-10 h-10 rounded-sm bg-[#2a2620] border border-[#3a352a] flex items-center justify-center text-[#d9c488] font-cinzel text-xs">
                                        {initialsFromPseudo(friend.pseudo)}
                                    </div>
                                    <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#1a1814] ${isOnline ? 'bg-green-500' : 'bg-gray-600'}`} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-lato text-[#e0dcd0] truncate">{friend.pseudo}</div>
                                    <div className="text-[10px] font-cinzel text-[#8c8577] tracking-wider truncate">{statusLabel(friend.status).toUpperCase()}</div>
                                </div>
                                {friend.status === 'pending_in' && (
                                    <span className="text-[10px] text-[#cba85d] font-cinzel tracking-wider">NEW</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col min-h-[500px]">
                <div className="flex items-center justify-between border-b border-[#3a352a]/60 pb-3 mb-3">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em]">PRIVATE CHAT</h3>
                    <span className="text-[10px] text-[#8c8577] font-lato">WS: {state.connection}</span>
                </div>
                <div className="flex-1 overflow-auto border border-[#3a352a] bg-[#0a0908] p-3 mb-3 text-sm">
                    {state.activeFriendId === null ? (
                        <div className="text-[#8c8577] font-lato">Select a friend to start chatting.</div>
                    ) : activeMessages.length === 0 ? (
                        <div className="text-[#8c8577] font-lato">No messages yet.</div>
                    ) : (
                        activeMessages.map((msg) => (
                            <div key={msg.id} className="mb-2 text-[#e0dcd0] font-lato">
                                <span className="text-[#cba85d]">{msg.fromUserId === me ? 'You' : `User #${msg.fromUserId}`}: </span>
                                {msg.body}
                            </div>
                        ))
                    )}
                </div>
                <div className="flex gap-2">
                    <input
                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50"
                        placeholder={state.activeFriendId ? 'Write a message...' : 'Select a friend first'}
                        value={messageInput}
                        disabled={!state.activeFriendId}
                        onChange={(e) => setMessageInput(e.target.value)}
                    />
                    <button
                        className="px-4 border border-[#cba85d]/40 text-[#cba85d] font-cinzel text-[11px] tracking-wider hover:bg-[#cba85d]/10 transition-colors disabled:opacity-40"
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
            </div>

            <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col min-h-[500px]">
                <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">SOCIAL OVERVIEW</h3>
                <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                        <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">ONLINE</div>
                        <div className="text-lg text-[#e0dcd0] font-cinzel">{onlineCount}</div>
                    </div>
                    <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                        <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">FRIENDS</div>
                        <div className="text-lg text-[#e0dcd0] font-cinzel">{state.friends.length}</div>
                    </div>
                </div>
                <h4 className="font-cinzel text-[#cba85d] text-xs tracking-[0.16em] mb-2">PENDING REQUESTS</h4>
                <div className="flex-1 overflow-auto space-y-2">
                    {pendingIncoming.length === 0 ? (
                        <div className="text-[#8c8577] text-sm font-lato">No pending requests.</div>
                    ) : (
                        pendingIncoming.map((friend) => (
                            <div key={friend.userId} className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                                <div className="text-xs text-[#e0dcd0] font-lato mb-2">{friend.pseudo}</div>
                                <button
                                    className="w-full border border-[#cba85d]/50 text-[#cba85d] font-cinzel text-[10px] tracking-wider py-1 hover:bg-[#cba85d]/10 transition-colors"
                                    onClick={() => socialStore.acceptFriendRequest(friend.userId)}
                                >
                                    ACCEPT
                                </button>
                            </div>
                        ))
                    )}
                </div>
                {state.lastError && <p className="mt-3 text-xs text-rose-400">{state.lastError}</p>}
            </div>
        </section>
    );
}
