import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { ui } from '@/components/ui/theme';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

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
        return d.toLocaleDateString();
    };

    return (
        <section className="w-full flex-1 grid grid-cols-1 2xl:grid-cols-[400px_1fr_380px] xl:grid-cols-[360px_1fr_340px] gap-6 h-full relative z-20">
            <div className="flex flex-col gap-6">
                <div className={`${ui.panel} p-5`}>
                    <div className="flex items-center gap-2 mb-4">
                        <h3 className={ui.label}>Add Friends</h3>
                    </div>
                    <div className="flex gap-2 mb-2">
                        <Input
                            className="flex-1 px-3"
                            placeholder="Enter pseudo..."
                            value={friendPseudoInput}
                            onChange={(e) => setFriendPseudoInput(e.target.value)}
                        />
                        <Button
                            variant="primary"
                            className="px-4 py-2 text-[11px]"
                            onClick={() => {
                                socialStore.sendFriendRequest(friendPseudoInput);
                                setFriendPseudoInput('');
                            }}
                        >
                            ADD
                        </Button>
                    </div>
                    {friendPseudoInput.trim().length >= 2 && (
                        <div className="mt-3 border-2 border-[#0d0d0f] bg-[#050507] max-h-48 overflow-auto chat-scrollbar rounded-sm">
                            {state.searchResults.length > 0 ? (
                                state.searchResults.map((candidate) => (
                                    <div
                                        key={candidate.userId}
                                        className="flex items-center justify-between px-3 py-2 border-b border-[#0d0d0f] last:border-b-0 hover:bg-[#1e1e24] transition-colors"
                                    >
                                        <span className="text-xs font-bold text-[#f4eef5]">
                                            {candidate.pseudo}
                                        </span>
                                        <Button
                                            className="text-[#e5c158] hover:text-white transition-all font-black text-[10px] tracking-widest bg-transparent border-none shadow-none min-w-0 h-auto"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                socialStore.sendFriendRequest(candidate.pseudo);
                                                setFriendPseudoInput('');
                                            }}
                                        >
                                            REQUEST
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="px-3 py-4 text-[11px] text-[#2a2a35] italic font-bold text-center">
                                    No players found
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className={`${ui.panel} p-5 flex-1 flex flex-col overflow-hidden`}>
                    <div className="flex items-center gap-2 mb-4">
                        <h3 className={ui.label}>Friends List</h3>
                    </div>
                    <div className="relative mb-4">
                        <Input
                            className="w-full px-3"
                            placeholder="Search friends..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                    </div>
                    <div className="flex-1 overflow-auto chat-scrollbar space-y-2 pr-1">
                        {filteredFriends.map((friend) => {
                            const isActive = state.activeFriendId === friend.userId;
                            const isOnline = state.onlineUserIds.includes(friend.userId);
                            return (
                                <div
                                    key={friend.userId}
                                    className={`group border-2 rounded-sm p-3 transition-all ${isActive ? 'bg-[#e89a42]/10 border-[#e89a42]' : 'bg-[#050507] border-[#0d0d0f] hover:border-[#1e1e24]'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Button
                                            className="flex-1 flex items-center gap-3 text-left bg-transparent border-none shadow-none p-0 h-auto"
                                            onClick={() => socialStore.setActiveFriend(friend.userId)}
                                        >
                                            <Avatar
                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.pseudo}`}
                                                status={isOnline ? 'online' : 'offline'}
                                                className="w-10 h-10"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-sm font-black text-[#f4eef5] truncate">{friend.pseudo}</div>
                                                <div className={`text-[10px] font-black uppercase tracking-widest ${isOnline ? 'text-[#4ade80]' : 'text-[#2a2a35]'}`}>
                                                    {isOnline ? 'Active Now' : 'Offline'}
                                                </div>
                                            </div>
                                        </Button>
                                        <Button
                                            className="text-[#2a2a35] hover:text-[#e5c158] transition-colors p-1 text-xl font-bold bg-transparent border-none shadow-none min-w-0 h-auto"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                            }}
                                        >
                                            •••
                                        </Button>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-3 pt-3 border-t border-[#0d0d0f] animate-in slide-in-from-top-2 duration-200">
                                            <Button
                                                variant="danger"
                                                className="w-full py-2 text-[10px]"
                                                onClick={() => {
                                                    if (window.confirm(`Remove ${friend.pseudo}?`)) {
                                                        socialStore.removeFriend(friend.userId);
                                                        setMenuFriendId(null);
                                                    }
                                                }}
                                            >
                                                REMOVE FRIEND
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className={`${ui.panel} flex flex-col overflow-hidden`}>
                <div className="px-6 py-4 bg-[#0d0d0f]/60 border-b-2 border-[#0d0d0f] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h3 className={ui.title + " text-sm"}>Private Communications</h3>
                    </div>
                    {state.activeFriendId && (
                        <Badge variant="blue" pulse>ENCRYPTED</Badge>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 chat-scrollbar bg-[#050507]/20">
                    {state.activeFriendId === null ? (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                            <div className="w-12 h-12 border-4 border-[#2a2a35] rounded-sm mb-4" />
                            <p className="text-sm font-bold text-[#f4eef5]">Select a transmission point</p>
                        </div>
                    ) : activeMessages.length === 0 ? (
                        <div className="text-center py-10">
                            <p className="text-xs font-bold text-[#2a2a35]">No communications found.</p>
                        </div>
                    ) : (
                        (() => {
                            const chatFriend = acceptedFriends.find(f => f.userId === state.activeFriendId);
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
                                    <div className="flex items-center gap-4">
                                        <div className="h-[1px] flex-1 bg-[#0d0d0f]" />
                                        <span className="text-[10px] font-black text-[#2a2a35] tracking-[0.3em] uppercase">
                                            {group.label}
                                        </span>
                                        <div className="h-[1px] flex-1 bg-[#0d0d0f]" />
                                    </div>
                                    {group.messages.map((msg) => {
                                        const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                        const isMe = msg.fromUserId === me;
                                        return (
                                            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in duration-300`}>
                                                <div className="flex items-center gap-2 mb-1.5 px-1">
                                                    {!isMe && <span className="text-[10px] font-black text-[#60a5fa] uppercase tracking-wider">{chatFriend?.pseudo}</span>}
                                                    <span className="text-[9px] text-[#2a2a35] font-bold">{time}</span>
                                                    {isMe && <span className="text-[10px] font-black text-[#e5c158] uppercase tracking-wider">You</span>}
                                                </div>
                                                <div className={`max-w-[85%] p-3 border-2 rounded-sm text-[13px] font-bold leading-relaxed break-words shadow-sm ${
                                                    isMe 
                                                        ? 'bg-[#e89a42]/10 border-[#e89a42]/30 text-[#f4eef5]' 
                                                        : 'bg-[#0a0a0c] border-[#0d0d0f] text-[#f4eef5]/90'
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

                <form 
                    className="p-4 bg-[#0d0d0f]/40 border-t-2 border-[#0d0d0f] flex gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!state.activeFriendId || !messageInput.trim()) return;
                        socialStore.sendPrivateMessage(state.activeFriendId, messageInput.trim());
                        setMessageInput('');
                    }}
                >
                    <div className="relative flex-1">
                        <Input
                            className="w-full px-3 h-11"
                            placeholder={state.activeFriendId ? 'Enter message...' : 'Transmission offline'}
                            value={messageInput}
                            disabled={!state.activeFriendId}
                            onChange={(e) => setMessageInput(e.target.value)}
                        />
                    </div>
                    <Button
                        variant="primary"
                        className="px-6 h-11 font-black text-[11px] tracking-widest shadow-none"
                        disabled={!state.activeFriendId || !messageInput.trim()}
                        type="submit"
                    >
                        SEND
                    </Button>
                </form>
            </div>

            <div className="flex flex-col gap-6">
                <div className={`${ui.panel} p-5`}>
                    <div className="flex items-center gap-2 mb-4">
                        <h3 className={ui.label}>Overview</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="text-[9px] font-black text-[#2a2a35] uppercase tracking-wider mb-1">Total</div>
                            <div className="text-xl font-black text-[#f4eef5]">{acceptedFriends.length}</div>
                        </div>
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="text-[9px] font-black text-[#2a2a35] uppercase tracking-wider mb-1">Online</div>
                            <div className="text-xl font-black text-[#4ade80]">{onlineCount}</div>
                        </div>
                    </div>
                </div>

                <div className={`${ui.panel} p-5 flex-1 flex flex-col overflow-hidden`}>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <h3 className={ui.label}>Requests</h3>
                        </div>
                        <Badge variant={pendingIncoming.length > 0 ? 'gold' : 'neutral'}>
                            {pendingIncoming.length + pendingOutgoing.length}
                        </Badge>
                    </div>
                    
                    <div className="flex gap-2 mb-4 bg-[#0d0d0f] p-1 rounded-sm">
                        <Button
                            className={`flex-1 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${pendingMode === 'received' ? 'bg-[#1e1e24] text-[#e5c158]' : 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]'}`}
                            onClick={() => setPendingMode('received')}
                        >
                            RECEIVED {pendingIncoming.length > 0 && `(${pendingIncoming.length})`}
                        </Button>
                        <Button
                            className={`flex-1 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-sm border-none shadow-none min-h-0 h-auto ${pendingMode === 'sent' ? 'bg-[#1e1e24] text-[#e5c158]' : 'bg-transparent text-[#2a2a35] hover:text-[#f4eef5]'}`}
                            onClick={() => setPendingMode('sent')}
                        >
                            SENT
                        </Button>
                    </div>

                    <div className="flex-1 overflow-auto chat-scrollbar space-y-3">
                        {displayedPending.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-10">
                                <p className="text-[11px] font-bold">No pending data.</p>
                            </div>
                        ) : (
                            displayedPending.map((friend) => (
                                <div key={friend.userId} className="border-2 border-[#0d0d0f] bg-[#050507] p-3 rounded-sm animate-in slide-in-from-right-2">
                                    <div className="flex items-center gap-3 mb-3">
                                        <Avatar 
                                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.pseudo}`}
                                            className="w-8 h-8"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-xs font-black text-[#f4eef5] truncate">{friend.pseudo}</div>
                                            <div className="text-[9px] text-[#2a2a35] font-bold">{formatDate(friend.lastEventAt)}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {pendingMode === 'received' ? (
                                            <>
                                                <Button
                                                    variant="success"
                                                    className="py-1 text-[9px] uppercase tracking-widest h-8"
                                                    onClick={() => socialStore.acceptFriendRequest(friend.userId)}
                                                >
                                                    ACCEPT
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    className="py-1 text-[9px] uppercase tracking-widest h-8"
                                                    onClick={() => socialStore.rejectFriendRequest(friend.userId)}
                                                >
                                                    DECLINE
                                                </Button>
                                            </>
                                        ) : (
                                            <Button
                                                variant="secondary"
                                                className="col-span-2 py-1 text-[9px] uppercase tracking-widest h-8"
                                                onClick={() => socialStore.cancelFriendRequest(friend.userId)}
                                            >
                                                CANCEL REQUEST
                                            </Button>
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



