import { useEffect, useMemo, useState } from 'react';
import { socialStore, type SocialState } from '@/store/socialStore';
import { authStore } from '@/store/authStore';
import { ui } from '@/components/ui/theme';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { useTranslation } from 'react-i18next';

export function SocialPage() {
    const { t } = useTranslation();
    const [state, setState] = useState<SocialState>(() => socialStore.getState());
    const [friendPseudoInput, setFriendPseudoInput] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [pendingMode, setPendingMode] = useState<'received' | 'sent'>('received');
    const [menuFriendId, setMenuFriendId] = useState<number | null>(null);

    const inactiveLobbies = useGameState(s => s.multiplayer.inactiveLobbies);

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
    }, [activeMessages, inactiveLobbies]);

    const formatDate = (isoDate: string): string => {
        const d = new Date(isoDate);
        if (Number.isNaN(d.getTime())) return '-';
        return d.toLocaleDateString();
    };

    return (
        <section className="w-full flex-1 grid grid-cols-1 2xl:grid-cols-[400px_1fr_380px] xl:grid-cols-[360px_1fr_340px] gap-6 h-full relative z-20">
            <div className="flex flex-col gap-6">
                <div className={`${ui.panel} p-5`}>
                    <div className="mb-4 pb-3 border-b border-[#314245]">
                        <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{t('social.add_friends', 'Add Friends')}</h3>
                    </div>
                    <div className="flex gap-2 mb-2 items-center">
                        <Input
                            className="flex-1 px-3"
                            placeholder={t('social.enter_pseudo', 'Enter pseudo...')}
                            value={friendPseudoInput}
                            onChange={(e) => setFriendPseudoInput(e.target.value)}
                        />
                        <Button
                            variant="gold"
                            size="sm"
                            onClick={() => {
                                socialStore.sendFriendRequest(friendPseudoInput);
                                setFriendPseudoInput('');
                            }}
                        >
                            {t('social.add', 'ADD')}
                        </Button>
                    </div>
                    {state.lastError && (
                        <div className="mb-2 px-3 py-2 border border-[#7f1d1d] bg-[#2a0d0d] text-[11px] font-bold text-[#fca5a5] rounded-sm">
                            {state.lastError}
                        </div>
                    )}
                    {friendPseudoInput.trim().length >= 2 && (
                        <div className="mt-3 border border-[#1a2325] bg-[#0d1417] max-h-48 overflow-auto chat-scrollbar rounded-sm">
                            {state.searchResults.length > 0 ? (
                                state.searchResults.map((candidate) => (
                                    <div
                                        key={candidate.userId}
                                        className="flex items-center justify-between px-3 py-2 border-b border-[#1a2325] last:border-b-0 hover:bg-[#263335] transition-colors"
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <Avatar src={candidate.avatar} className="w-7 h-7" />
                                            <span className="text-xs font-bold text-[#f4eef5] truncate">
                                                {candidate.pseudo}
                                            </span>
                                        </div>
                                        <Button
                                            variant="simple"
                                            className="text-[#F5D76E] hover:text-white transition-all font-bold text-[10px] tracking-widest bg-transparent border-none cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                socialStore.sendFriendRequest(candidate.pseudo);
                                                setFriendPseudoInput('');
                                            }}
                                        >
                                            {t('social.add', 'ADD')}
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="px-3 py-4 text-[11px] text-[#8b9ba0] italic font-bold text-center">
                                    {t('social.no_players_found', 'No players found')}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className={`${ui.panel} p-5 flex-1 flex flex-col overflow-hidden`}>
                    <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#314245]">
                        <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{t('social.friends_list', 'Friends List')}</h3>
                        <span className="text-[9px] font-bold text-[#8b9ba0] tracking-[0.25em]">{acceptedFriends.length}</span>
                    </div>
                    <div className="relative mb-4">
                        <Input
                            className="w-full px-3"
                            placeholder={t('social.search_friends', 'Search friends...')}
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
                                    className={`group border rounded-sm p-3 transition-all ${isActive ? 'bg-[#F5D76E]/10 border-[#F5D76E]' : 'bg-[#0d1417] border-[#1a2325] hover:border-[#314245]'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="simple"
                                            className="flex-1 flex items-center gap-3 text-left bg-transparent border-none cursor-pointer"
                                            onClick={() => socialStore.setActiveFriend(friend.userId)}
                                        >
                                            <Avatar
                                                src={friend.avatar}
                                                status={isOnline ? 'online' : 'offline'}
                                                className="w-10 h-10"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-[#f4eef5] truncate">{friend.pseudo}</div>
                                                <div className={`text-[10px] font-bold uppercase tracking-widest ${isOnline ? 'text-[#4ade80]' : 'text-[#5a6c70]'}`}>
                                                    {isOnline ? t('social.active_now', 'Active Now') : t('social.offline', 'Offline')}
                                                </div>
                                            </div>
                                        </Button>
                                        <Button
                                            variant="simple"
                                            className="text-[#8b9ba0] hover:text-[#F5D76E] transition-colors p-1 text-xl font-bold bg-transparent border-none cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMenuFriendId((current) => (current === friend.userId ? null : friend.userId));
                                            }}
                                        >
                                            •••
                                        </Button>
                                    </div>
                                    {menuFriendId === friend.userId && (
                                        <div className="mt-3 pt-3 border-t border-[#1a2325] animate-in slide-in-from-top-2 duration-200 flex justify-center">
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => {
                                                    if (window.confirm(t('social.remove_confirm', { pseudo: friend.pseudo, defaultValue: `Remove ${friend.pseudo}?` }))) {
                                                        socialStore.removeFriend(friend.userId);
                                                        setMenuFriendId(null);
                                                    }
                                                }}
                                            >
                                                {t('social.remove_friend', 'REMOVE FRIEND')}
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
                <div className="px-6 py-4 bg-[#1a2325]/60 border-b border-[#314245] flex items-center justify-between">
                    <h3 className="font-cinzel text-sm font-bold uppercase tracking-[0.25em] text-[#F5D76E] [text-shadow:0_0_14px_rgba(245,215,110,0.5)]">{t('social.private_communications', 'Private Communications')}</h3>
                    {state.activeFriendId && (
                        <Badge variant="blue" pulse>{t('social.encrypted', 'ENCRYPTED')}</Badge>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 chat-scrollbar bg-[#0d1417]/30">
                    {state.activeFriendId === null ? (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                            <div className="w-12 h-12 border-2 border-[#8b9ba0] rounded-sm mb-4" />
                            <p className="text-sm font-bold text-[#f4eef5]">{t('social.select_transmission', 'Select a transmission point')}</p>
                        </div>
                    ) : activeMessages.length === 0 ? (
                        <div className="text-center py-10">
                            <p className="text-xs font-bold text-[#8b9ba0]">{t('social.no_communications', 'No communications found.')}</p>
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
                                        <div className="h-[1px] flex-1 bg-[#1a2325]" />
                                        <span className="text-[10px] font-bold text-[#5a6c70] tracking-[0.3em] uppercase">
                                            {group.label}
                                        </span>
                                        <div className="h-[1px] flex-1 bg-[#1a2325]" />
                                    </div>
                                    {group.messages.map((msg) => {
                                        const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                        const isMe = msg.fromUserId === me;
                                        return (
                                            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in duration-300`}>
                                                <div className="flex items-center gap-2 mb-1.5 px-1">
                                                    {!isMe && <span className="text-[10px] font-bold text-[#60a5fa] uppercase tracking-wider">{chatFriend?.pseudo}</span>}
                                                    <span className="text-[9px] text-[#5a6c70] font-bold">{time}</span>
                                                    {isMe && <span className="text-[10px] font-bold text-[#F5D76E] uppercase tracking-wider">{t('social.you', 'You')}</span>}
                                                </div>
                                                <div className={`max-w-[85%] p-3 border rounded-sm text-[13px] font-medium leading-relaxed break-words shadow-sm ${
                                                    isMe
                                                        ? 'bg-[#F5D76E]/10 border-[#F5D76E]/30 text-[#f4eef5]'
                                                        : 'bg-[#263335] border-[#1a2325] text-[#f4eef5]/90'
                                                }`}>
                                                    {msg.body.startsWith('[LOBBY_INVITE]:') ? (
                                                        <div className="mt-1 p-3 bg-[#cba85d]/10 border border-[#cba85d]/30 rounded-sm min-w-[200px]">
                                                            <div className="font-cinzel text-[#cba85d] text-[10px] font-bold tracking-widest mb-1">{t('social.lobby_invitation', 'LOBBY INVITATION')}</div>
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
                                                                        className={`w-full py-1.5 text-[10px] ${isInactive ? 'grayscale opacity-50' : 'bg-[#cba85d]/20 hover:bg-[#cba85d]/30 border-[#cba85d]/50'}`}
                                                                        onClick={() => {
                                                                            if (lCode && lCode.trim()) {
                                                                                game.joinLobbyByCode(lCode.trim());
                                                                            } else if (!isNaN(lId)) {
                                                                                game.joinLobby(lId);
                                                                            }
                                                                        }}
                                                                    >
                                                                        {isInactive ? t('social.session_expired', 'SESSION EXPIRED') : t('social.join_lobby', 'JOIN LOBBY')}
                                                                    </Button>
                                                                    {!isInactive && lCode && (
                                                                        <Button
                                                                            variant="simple"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                const link = `${window.location.origin}/join/${lCode}`;
                                                                                navigator.clipboard.writeText(link);
                                                                                alert(t('social.link_copied', 'Joining link copied!'));
                                                                            }}
                                                                            className="mt-1.5 w-full text-center text-[9px] font-cinzel text-[#8c8577] hover:text-[#cba85d] transition-colors tracking-widest uppercase"
                                                                        >
                                                                            {t('social.copy_link', 'Copy Join Link')}
                                                                        </Button>
                                                                    )}
                                                                </>
                                                            );
                                                        })()}
                                                        </div>
                                                    ) : (
                                                        msg.body
                                                    )}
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
                    className="p-4 bg-[#1a2325]/40 border-t border-[#314245] flex gap-3 items-center"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!state.activeFriendId || !messageInput.trim()) return;
                        socialStore.sendPrivateMessage(state.activeFriendId, messageInput.trim());
                        setMessageInput('');
                    }}
                >
                    <Input
                        className="flex-1 px-3 h-11"
                        placeholder={state.activeFriendId ? t('social.enter_message', 'Enter message...') : t('social.transmission_offline', 'Transmission offline')}
                        value={messageInput}
                        disabled={!state.activeFriendId}
                        onChange={(e) => setMessageInput(e.target.value)}
                    />
                    <Button
                        variant="gold"
                        size="sm"
                        disabled={!state.activeFriendId || !messageInput.trim()}
                        type="submit"
                    >
                        {t('social.send', 'SEND')}
                    </Button>
                </form>
            </div>

            <div className="flex flex-col gap-6">
                <div className={`${ui.panel} p-5`}>
                    <div className="mb-4 pb-3 border-b border-[#314245]">
                        <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{t('social.overview', 'Overview')}</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                        <div className="bg-[#0d1417] border border-[#1a2325] p-3 rounded-sm">
                            <div className="text-[9px] font-bold text-[#8b9ba0] uppercase tracking-wider mb-1">{t('social.total', 'Total')}</div>
                            <div className="text-xl font-black text-[#f4eef5]">{acceptedFriends.length}</div>
                        </div>
                        <div className="bg-[#0d1417] border border-[#1a2325] p-3 rounded-sm">
                            <div className="text-[9px] font-bold text-[#8b9ba0] uppercase tracking-wider mb-1">{t('social.online', 'Online')}</div>
                            <div className="text-xl font-black text-[#4ade80]">{onlineCount}</div>
                        </div>
                    </div>
                </div>

                <div className={`${ui.panel} p-5 flex-1 flex flex-col overflow-hidden`}>
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#314245]">
                        <h3 className="font-cinzel text-[11px] font-bold uppercase tracking-[0.3em] text-[#F5D76E] [text-shadow:0_0_12px_rgba(245,215,110,0.5)]">{t('social.requests', 'Requests')}</h3>
                        <Badge variant={pendingIncoming.length > 0 ? 'gold' : 'neutral'}>
                            {pendingIncoming.length + pendingOutgoing.length}
                        </Badge>
                    </div>

                    <div className="flex gap-1 mb-4 bg-[#0d1417] p-1 rounded-sm border border-[#1a2325]">
                        <Button
                            variant="simple"
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-all rounded-sm border-none cursor-pointer ${pendingMode === 'received' ? 'bg-[#314245] text-[#F5D76E]' : 'bg-transparent text-[#8b9ba0] hover:text-[#f4eef5]'}`}
                            onClick={() => setPendingMode('received')}
                        >
                            {t('social.received', 'RECEIVED')} {pendingIncoming.length > 0 && `(${pendingIncoming.length})`}
                        </Button>
                        <Button
                            variant="simple"
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-all rounded-sm border-none cursor-pointer ${pendingMode === 'sent' ? 'bg-[#314245] text-[#F5D76E]' : 'bg-transparent text-[#8b9ba0] hover:text-[#f4eef5]'}`}
                            onClick={() => setPendingMode('sent')}
                        >
                            {t('social.sent', 'SENT')}
                        </Button>
                    </div>

                    <div className="flex-1 overflow-auto chat-scrollbar space-y-3">
                        {displayedPending.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-10">
                                <p className="text-[11px] font-bold text-[#8b9ba0]">{t('social.no_pending', 'No pending data.')}</p>
                            </div>
                        ) : (
                            displayedPending.map((friend) => (
                                <div key={friend.userId} className="border border-[#1a2325] bg-[#0d1417] p-3 rounded-sm animate-in slide-in-from-right-2">
                                    <div className="flex items-center gap-3 mb-3">
                                        <Avatar
                                            src={friend.avatar}
                                            className="w-8 h-8"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-[#f4eef5] truncate">{friend.pseudo}</div>
                                            <div className="text-[9px] text-[#5a6c70] font-bold">{formatDate(friend.lastEventAt)}</div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 justify-center flex-wrap">
                                        {pendingMode === 'received' ? (
                                            <>
                                                <Button variant="gold" size="sm" onClick={() => socialStore.acceptFriendRequest(friend.userId)}>
                                                    {t('social.accept', 'ACCEPT')}
                                                </Button>
                                                <Button variant="danger" size="sm" onClick={() => socialStore.rejectFriendRequest(friend.userId)}>
                                                    {t('social.decline', 'DECLINE')}
                                                </Button>
                                            </>
                                        ) : (
                                            <Button variant="simple" size="sm" onClick={() => socialStore.cancelFriendRequest(friend.userId)}>
                                                {t('social.cancel_request', 'CANCEL REQUEST')}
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
