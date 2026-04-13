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
    const [pendingMode, setPendingMode] = useState<'received' | 'sent'>('received');
    const [menuFriendId, setMenuFriendId] = useState<number | null>(null);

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

    const acceptedFriends = useMemo(
        () => state.friends.filter((f) => f.status === 'accepted'),
        [state.friends]
    );

    const filteredFriends = useMemo(() => {
        const q = searchInput.trim().toLowerCase();
        if (!q) return acceptedFriends;
        return acceptedFriends.filter((f) => f.pseudo.toLowerCase().includes(q));
    }, [searchInput, acceptedFriends]);

    const activeMessages = useMemo(() => {
        if (!state.activeFriendId) return [];
        return state.chats[state.activeFriendId] ?? [];
    }, [state.activeFriendId, state.chats]);

    const pendingIncoming = state.friends.filter((f) => f.status === 'pending_in');
    const pendingOutgoing = state.friends.filter((f) => f.status === 'pending_out');
    const displayedPending = pendingMode === 'received' ? pendingIncoming : pendingOutgoing;
    const onlineCount = acceptedFriends.filter((f) => state.onlineUserIds.includes(f.userId)).length;

    const formatDate = (isoDate: string): string => {
        const d = new Date(isoDate);
        if (Number.isNaN(d.getTime())) return '-';
        return d.toLocaleString('en-US', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <section className="w-full flex-1 grid grid-cols-1 2xl:grid-cols-[380px_minmax(620px,1fr)_360px] xl:grid-cols-[340px_minmax(520px,1fr)_320px] gap-4 lg:gap-6 h-auto lg:h-full relative z-20">
            <div className="flex flex-col gap-4 min-h-[500px]">
                <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">ADD FRIENDS</h3>
                    <div className="flex gap-2 mb-2">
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
                    {friendPseudoInput.trim().length >= 2 && (
                        <div className="mt-2 border border-[#3a352a] bg-[#0f0e0c] max-h-48 overflow-auto chat-scrollbar">
                            {state.searchResults.length > 0 ? (
                                state.searchResults.map((candidate) => (
                                    <div
                                        key={candidate.userId}
                                        className="flex items-center justify-between px-3 py-2 border-b border-[#3a352a] last:border-b-0 hover:bg-[#2a2620]/50 transition-colors group"
                                    >
                                        <span className="text-xs font-lato text-[#e0dcd0] truncate mr-2">
                                            {candidate.pseudo}
                                        </span>
                                        <button
                                            className="p-1.5 border border-[#cba85d]/30 text-[#cba85d] hover:bg-[#cba85d]/10 hover:border-[#cba85d]/60 transition-all rounded-sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                socialStore.sendFriendRequest(candidate.pseudo);
                                                setFriendPseudoInput('');
                                            }}
                                            title={`Send friend request to ${candidate.pseudo}`}
                                        >
                                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                                <circle cx="8.5" cy="7" r="4"></circle>
                                                <line x1="20" y1="8" x2="20" y2="14"></line>
                                                <line x1="17" y1="11" x2="23" y2="11"></line>
                                            </svg>
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="px-3 py-3 text-[11px] text-[#8c8577] font-lato italic">
                                    No players found matching "{friendPseudoInput}"
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col min-h-[300px]">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">FRIENDS LIST</h3>
                    <input
                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 mb-3 focus:outline-none focus:border-[#cba85d]/50"
                        placeholder="Search for a friend..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <div className="flex-1 overflow-auto chat-scrollbar space-y-2 pr-1">
                        {filteredFriends.map((friend) => {
                            const isActive = state.activeFriendId === friend.userId;
                            const isOnline = state.onlineUserIds.includes(friend.userId);
                            return (
                                <div
                                    key={friend.userId}
                                    className={`w-full border rounded-sm p-2 ${isActive ? 'border-[#cba85d]/50 bg-[#2a2620]/90' : 'border-[#3a352a] hover:bg-[#2a2620]/60'}`}
                                >
                                    <div className="flex items-start gap-2">
                                        <button
                                            className="w-full text-left flex items-center gap-3 min-w-0"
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
                                        </button>
                                        <button
                                            className="relative shrink-0 w-7 h-7 border border-[#3a352a] text-[#cba85d] hover:bg-[#2a2620] transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                            }}
                                            aria-label={`Actions for ${friend.pseudo}`}
                                        >
                                            •••
                                        </button>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-2 border border-[#3a352a] bg-[#0f0e0c]">
                                            {friend.status === 'accepted' && (
                                                <button
                                                    className="w-full text-left px-3 py-2 text-[11px] font-lato text-rose-300 hover:bg-rose-600/10 transition-colors"
                                                    onClick={() => {
                                                        const ok = window.confirm(`Remove ${friend.pseudo} from your friends?`);
                                                        setMenuFriendId(null);
                                                        if (!ok) return;
                                                        socialStore.removeFriend(friend.userId);
                                                    }}
                                                >
                                                    Remove this friend
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col min-h-[500px]">
                <div className="flex items-center justify-between border-b border-[#3a352a]/60 pb-3 mb-3">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em]">PRIVATE CHAT</h3>
                    <span className="text-[10px] text-[#8c8577] font-lato">WS: {state.connection}</span>
                </div>
                <div className="flex-1 overflow-auto chat-scrollbar border border-[#3a352a] bg-[#0a0908] p-3 mb-3 text-sm flex flex-col gap-2">
                    {state.activeFriendId === null ? (
                        <div className="text-[#8c8577] font-lato">Select a friend to start chatting.</div>
                    ) : activeMessages.length === 0 ? (
                        <div className="text-[#8c8577] font-lato">No messages yet.</div>
                    ) : (
                        (() => {
                            const chatFriend = acceptedFriends.find(f => f.userId === state.activeFriendId);
                            const groups: { label: string; messages: typeof activeMessages }[] = [];
                            activeMessages.forEach((msg) => {
                                const d = new Date(msg.createdAt);
                                const label = d.toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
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
                                    <div className="flex items-center gap-4 my-4">
                                        <div className="h-[1px] flex-1 bg-[#3a352a]/50" />
                                        <span className="text-[10px] font-cinzel text-[#8c8577] tracking-[0.2em] uppercase">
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
                                        const isMe = msg.fromUserId === me;
                                        return (
                                            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} mb-1`}>
                                                <div className="flex items-baseline gap-2 mb-1">
                                                    {!isMe && (
                                                        <span className="text-[#cba85d] font-bold text-[11px] font-cinzel tracking-wider">
                                                            {chatFriend?.pseudo.toUpperCase() ?? 'FRIEND'}
                                                        </span>
                                                    )}
                                                    <span className="text-[9px] text-[#8c8577] tabular-nums">
                                                        {time}
                                                    </span>
                                                    {isMe && (
                                                        <span className="text-[#cba85d] font-bold text-[11px] font-cinzel tracking-wider">
                                                            YOU
                                                        </span>
                                                    )}
                                                </div>
                                                <div className={`max-w-[80%] p-2 rounded-sm font-lato text-xs leading-relaxed break-words ${
                                                    isMe 
                                                        ? 'bg-[#2a2620]/60 border border-[#cba85d]/20 text-[#e0dcd0]' 
                                                        : 'bg-[#0f0e0c] border border-[#3a352a] text-[#cac6bc]'
                                                }`}>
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

            <div className="flex flex-col gap-4 min-h-[500px]">
                <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex flex-col">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">SOCIAL OVERVIEW</h3>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                            <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">FRIENDS</div>
                            <div className="text-lg text-[#e0dcd0] font-cinzel">{acceptedFriends.length}</div>
                        </div>
                        <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                            <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">ONLINE</div>
                            <div className="text-lg text-[#e0dcd0] font-cinzel">{onlineCount}</div>
                        </div>
                    </div>
                </div>

                <div className="border border-[#3a352a] bg-[#1a1814]/75 backdrop-blur-md p-4 flex-1 flex flex-col min-h-[360px]">
                    <h3 className="font-cinzel text-[#cba85d] text-sm tracking-[0.2em] mb-3">FRIEND REQUESTS</h3>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                            <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">RECEIVED</div>
                            <div className="text-base text-[#e0dcd0] font-cinzel">{pendingIncoming.length}</div>
                        </div>
                        <div className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                            <div className="text-[10px] text-[#8c8577] font-cinzel tracking-wider">SENT</div>
                            <div className="text-base text-[#e0dcd0] font-cinzel">{pendingOutgoing.length}</div>
                        </div>
                    </div>
                    <div className="flex gap-2 mb-3">
                        <button
                            className={`flex-1 border px-2 py-1 text-[10px] font-cinzel tracking-wider transition-colors ${pendingMode === 'received'
                                    ? 'border-[#cba85d]/60 text-[#cba85d] bg-[#2a2620]/70'
                                    : 'border-[#3a352a] text-[#8c8577] hover:text-[#e0dcd0] hover:bg-[#2a2620]/40'
                                }`}
                            onClick={() => setPendingMode('received')}
                        >
                            RECEIVED
                            {pendingIncoming.length > 0 && (
                                <span className="ml-2 inline-flex min-w-[16px] h-4 px-1 items-center justify-center rounded-full bg-red-600 text-white text-[9px] leading-none font-bold align-middle">
                                    {pendingIncoming.length > 99 ? '99+' : pendingIncoming.length}
                                </span>
                            )}
                        </button>
                        <button
                            className={`flex-1 border px-2 py-1 text-[10px] font-cinzel tracking-wider transition-colors ${pendingMode === 'sent'
                                    ? 'border-[#cba85d]/60 text-[#cba85d] bg-[#2a2620]/70'
                                    : 'border-[#3a352a] text-[#8c8577] hover:text-[#e0dcd0] hover:bg-[#2a2620]/40'
                                }`}
                            onClick={() => setPendingMode('sent')}
                        >
                            SENT
                        </button>
                    </div>
                    <div className="flex-1 overflow-auto chat-scrollbar space-y-2">
                        {displayedPending.length === 0 ? (
                            <div className="text-[#8c8577] text-sm font-lato">No requests.</div>
                        ) : (
                            displayedPending.map((friend) => (
                                <div key={friend.userId} className="border border-[#3a352a] bg-[#0f0e0c] p-2">
                                    <div className="text-xs text-[#e0dcd0] font-lato">{friend.pseudo}</div>
                                    <div className="text-[10px] text-[#8c8577] font-lato mt-1 text-right">
                                        {pendingMode === 'received' ? 'Received on' : 'Sent on'} {formatDate(friend.lastEventAt)}
                                    </div>
                                    <div className="mt-2 grid grid-cols-2 gap-2">
                                        {pendingMode === 'received' ? (
                                            <>
                                                <button
                                                    className="w-full border border-[#cba85d]/50 text-[#cba85d] font-cinzel text-[10px] tracking-wider py-1 hover:bg-[#cba85d]/10 transition-colors"
                                                    onClick={() => socialStore.acceptFriendRequest(friend.userId)}
                                                >
                                                    ACCEPT
                                                </button>
                                                <button
                                                    className="w-full border border-rose-500/40 text-rose-300 font-cinzel text-[10px] tracking-wider py-1 hover:bg-rose-600/10 transition-colors"
                                                    onClick={() => socialStore.rejectFriendRequest(friend.userId)}
                                                >
                                                    DECLINE
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                className="col-span-2 w-full border border-gray-500/40 text-gray-400 font-cinzel text-[10px] tracking-wider py-1 hover:bg-gray-500/10 transition-colors"
                                                onClick={() => socialStore.cancelFriendRequest(friend.userId)}
                                            >
                                                CANCEL
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
