// vue principale du hub joueur avec système social réel
import { useState, useEffect, useCallback } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { FriendListItem } from '@/components/ui/FriendListItem';
import { GameModeCard } from '@/components/ui/GameModeCard';
import { FeaturedCard } from '@/components/ui/FeaturedCard';
import { authStore } from '@/store/authStore';
import {
    socialService,
    type FriendEntry,
    type FriendRequestsResult,
    type FriendMessage,
} from '@/services/socialService';
import type { SafeUser } from '@/services/authService';

export interface PlayerLobbyViewProps {
    user?: SafeUser | null;
    onEnterNormal?: () => void;
    onLogout?: () => void;
}

const MOCK_GOLD = 0;

// panneau de chat avec un ami
function ChatPanel({
    friend,
    onClose,
    accessToken,
}: {
    friend: FriendEntry;
    onClose: () => void;
    accessToken: string;
}) {
    const [messages, setMessages] = useState<FriendMessage[]>([]);
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);

    useEffect(() => {
        // chargement des messages
        socialService.listMessages(accessToken, friend.friend.id, 50).then(r => {
            setMessages([...r.messages].reverse());
        }).catch(() => { /* ignore */ });
    }, [accessToken, friend.friend.id]);

    const send = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!draft.trim() || sending) return;
        setSending(true);
        try {
            const res = await socialService.sendMessage(accessToken, friend.friend.id, draft.trim());
            setMessages(prev => [...prev, res.message]);
            setDraft('');
        } catch { /* ignore */ } finally {
            setSending(false);
        }
    };

    return (
        <div className="fixed bottom-4 right-4 w-80 bg-[#1a1814] border border-[#3a352a] rounded-sm shadow-2xl flex flex-col z-50" style={{ maxHeight: '400px' }}>
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#3a352a] bg-[#2a2620]/50">
                <span className="font-lato font-bold text-xs text-[#e0dcd0]">{friend.friend.pseudo}</span>
                <button onClick={onClose} className="text-[#8c8577] hover:text-[#e0dcd0] text-lg leading-none">×</button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ minHeight: '200px' }}>
                {messages.length === 0 && (
                    <p className="text-[#8c8577] text-xs text-center mt-4">No messages</p>
                )}
                {messages.map(m => (
                    <div key={m.id} className={`flex flex-col ${m.sender_id === friend.friend.id ? 'items-start' : 'items-end'}`}>
                        <span className="text-[10px] text-[#8c8577] mb-0.5">{m.sender_pseudo}</span>
                        <span className={`text-xs px-3 py-1.5 rounded-sm max-w-[85%] break-words ${
                            m.sender_id === friend.friend.id
                                ? 'bg-[#2a2620] text-[#e0dcd0]'
                                : 'bg-[#cba85d]/20 text-[#cba85d]'
                        }`}>{m.body}</span>
                    </div>
                ))}
            </div>
            <form onSubmit={send} className="flex border-t border-[#3a352a]">
                <input
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    placeholder="Message..."
                    disabled={sending}
                    maxLength={2000}
                    className="flex-1 bg-transparent text-xs text-[#e0dcd0] px-3 py-2 outline-none placeholder:text-[#5a5347]"
                />
                <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="px-3 py-2 text-[#cba85d] text-xs font-bold disabled:opacity-30 hover:text-white transition-colors"
                >
                    ↵
                </button>
            </form>
        </div>
    );
}

// panneau de gestion des demandes d'ami
function FriendRequestsPanel({
    requests,
    onAccept,
    onClose,
}: {
    requests: FriendRequestsResult;
    onAccept: (userId: number) => void;
    onClose: () => void;
}) {
    return (
        <div className="absolute top-full mt-2 left-0 right-0 bg-[#1a1814] border border-[#3a352a] rounded-sm shadow-xl z-50 p-3 space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#cba85d] uppercase tracking-wider">Friend requests</span>
                <button onClick={onClose} className="text-[#8c8577] hover:text-[#e0dcd0] text-base leading-none">×</button>
            </div>

            {requests.incoming.length === 0 && requests.outgoing.length === 0 && (
                <p className="text-[#8c8577] text-xs text-center">No pending requests</p>
            )}

            {requests.incoming.length > 0 && (
                <div>
                    <p className="text-[10px] text-[#8c8577] uppercase mb-1">Incoming</p>
                    {requests.incoming.map(r => (
                        <div key={r.friendship_id} className="flex items-center justify-between py-1">
                            <span className="text-xs text-[#e0dcd0]">{r.from.pseudo}</span>
                            <button
                                onClick={() => onAccept(r.from.id)}
                                className="text-[10px] text-[#cba85d] hover:text-white font-bold uppercase tracking-wider"
                            >
                                Accept
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {requests.outgoing.length > 0 && (
                <div>
                    <p className="text-[10px] text-[#8c8577] uppercase mb-1">Outgoing</p>
                    {requests.outgoing.map(r => (
                        <div key={r.friendship_id} className="py-1">
                            <span className="text-xs text-[#8c8577]">{r.to.pseudo} — pending</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export function PlayerLobbyView({ user, onEnterNormal, onLogout }: PlayerLobbyViewProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [friends, setFriends] = useState<FriendEntry[]>([]);
    const [requests, setRequests] = useState<FriendRequestsResult | null>(null);
    const [showRequests, setShowRequests] = useState(false);
    const [addFriendId, setAddFriendId] = useState('');
    const [addFriendError, setAddFriendError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [chatWith, setChatWith] = useState<FriendEntry | null>(null);
    const [accessToken, setAccessToken] = useState<string | null>(null);

    // récupérer un token valide au montage
    useEffect(() => {
        authStore.getValidAccessToken().then(setAccessToken);
    }, []);

    // charger les amis et les demandes quand le token est disponible
    const loadSocial = useCallback(async (token: string) => {
        try {
            const [friendList, friendRequests] = await Promise.all([
                socialService.listFriends(token),
                socialService.listFriendRequests(token),
            ]);
            setFriends(friendList);
            setRequests(friendRequests);
        } catch { /* ignore */ }
    }, []);

    useEffect(() => {
        if (accessToken) loadSocial(accessToken);
    }, [accessToken, loadSocial]);

    const handleAddFriend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!accessToken) return;
        const id = parseInt(addFriendId, 10);
        if (!Number.isFinite(id) || id < 1) {
            setAddFriendError('Invalid ID');
            return;
        }
        try {
            await socialService.sendFriendRequest(accessToken, id);
            setAddFriendId('');
            setAddFriendError('');
            await loadSocial(accessToken);
        } catch (err) {
            setAddFriendError((err as Error).message);
        }
    };

    const handleAcceptRequest = async (userId: number) => {
        if (!accessToken) return;
        try {
            await socialService.acceptFriendRequest(accessToken, userId);
            await loadSocial(accessToken);
            setShowRequests(false);
        } catch { /* ignore */ }
    };

    const handleRemoveFriend = async (userId: number) => {
        if (!accessToken) return;
        try {
            await socialService.removeFriend(accessToken, userId);
            setFriends(prev => prev.filter(f => f.friend.id !== userId));
            if (chatWith?.friend.id === userId) setChatWith(null);
        } catch { /* ignore */ }
    };

    const pendingCount = (requests?.incoming.length ?? 0) + (requests?.outgoing.length ?? 0);
    const filteredFriends = searchQuery
        ? friends.filter(f => f.friend.pseudo.toLowerCase().includes(searchQuery.toLowerCase()))
        : friends;

    return (
        <div className="min-h-screen bg-[#141311] text-[#e0dcd0] font-sans flex flex-col relative w-full h-screen overflow-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700;800&family=Lato:wght@300;400;700&display=swap');
                .font-cinzel { font-family: 'Cinzel', serif; }
                .font-lato { font-family: 'Lato', sans-serif; }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}} />

            <div className="absolute inset-0 pointer-events-none z-0">
                <img src="/Background.png" className="w-full h-full object-cover opacity-10 blur-[8px]" alt="" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#141311] via-[#141311]/80 to-[#141311]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-transparent via-[#141311]/80 to-[#141311]" />
            </div>

            <header className="h-20 lg:h-24 shrink-0 border-b border-[#3a352a]/40 bg-gradient-to-b from-[#141311] to-transparent flex items-center justify-between px-4 lg:px-10 relative z-20">
                <div className="flex items-center gap-4 lg:gap-10">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="h-8 lg:h-10 hover:brightness-110 transition-all cursor-pointer"
                        style={{ filter: 'drop-shadow(0 0 15px rgba(203,168,93,0.15))' }}
                    />

                    <nav className="hidden xl:flex gap-10 ml-8">
                        <button className="text-[#cba85d] font-cinzel text-lg font-bold tracking-[0.2em] border-b-2 border-[#cba85d] pb-2 text-shadow-sm">PLAY</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">STORE</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">LEADERBOARD</button>
                    </nav>
                </div>
                <div className="flex items-center gap-4 lg:gap-8">
                    <div className="hidden sm:flex items-center gap-2 lg:gap-3 bg-[#1a1814] px-3 lg:px-4 py-1 lg:py-2 border border-[#3a352a] rounded-sm group cursor-pointer hover:border-[#cba85d]/50 transition-colors">
                        <img src="/Gold.png" alt="Gold" className="w-5 h-5 lg:w-6 lg:h-6 rounded-full group-hover:scale-110 transition-transform" />
                        <span className="font-cinzel font-bold text-[#e0dcd0] text-sm lg:text-lg">{MOCK_GOLD.toLocaleString()}</span>
                        <div className="w-[1px] h-4 lg:h-6 bg-[#3a352a] mx-1 lg:mx-2" />
                        <span className="text-lg lg:text-xl text-[#cba85d] font-bold pb-1">+</span>
                    </div>
                    <div className="flex items-center gap-3 lg:gap-4">
                        {user && (
                            <span className="hidden sm:block font-lato text-sm text-[#8c8577]">{user.pseudo}</span>
                        )}
                        <Avatar
                            src="/photos/ARVR.png"
                            alt="Avatar"
                            shape="circle"
                            borderVariant="gold"
                            hoverScale
                            className="w-10 h-10 lg:w-14 lg:h-14"
                        />
                        {onLogout && (
                            <button
                                onClick={onLogout}
                                className="hidden sm:block text-[10px] font-bold text-[#8c8577] hover:text-red-400 uppercase tracking-widest transition-colors"
                            >
                                Logout
                            </button>
                        )}
                        <button className="xl:hidden text-[#cba85d]">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col lg:flex-row relative z-10 px-4 lg:px-10 pb-4 lg:pb-10 pt-4 lg:pt-6 gap-6 lg:gap-8 overflow-y-auto lg:overflow-hidden overflow-x-hidden">

                <div
                    className={`relative flex h-auto lg:h-full shrink-0 transition-[width,margin] duration-500 ease-in-out z-30
                    ${isSidebarOpen ? 'w-full lg:w-[340px]' : 'w-full lg:w-0'}`}
                >
                    <aside className={`w-full lg:w-[340px] flex flex-col gap-4 h-full transition-all duration-500 ease-in-out ${!isSidebarOpen && 'lg:opacity-0 lg:invisible'}`}>
                        {/* panneau réseau social */}
                        <div className="flex-1 min-h-[400px] lg:min-h-0 bg-[#1a1814]/70 border border-[#3a352a] rounded-sm backdrop-blur-md overflow-hidden flex flex-col shadow-2xl relative">
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#cba85d]/30 to-transparent" />

                            <div className="p-4 lg:p-5 border-b border-[#3a352a]/50 bg-gradient-to-b from-[#2a2620]/30 to-transparent">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-cinzel font-bold text-[#cba85d] text-xs lg:text-sm tracking-[0.2em]">SOCIAL NETWORK</h3>
                                    <div className="flex items-center gap-2">
                                        {/* bouton demandes d'ami */}
                                        <div className="relative">
                                            <button
                                                onClick={() => setShowRequests(s => !s)}
                                                className="text-[#8c8577] hover:text-[#cba85d] transition-colors relative"
                                                title="Friend requests"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                                </svg>
                                                {pendingCount > 0 && (
                                                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#cba85d] rounded-full text-[8px] text-[#111] font-bold flex items-center justify-center">
                                                        {pendingCount}
                                                    </span>
                                                )}
                                            </button>
                                            {showRequests && requests && (
                                                <FriendRequestsPanel
                                                    requests={requests}
                                                    onAccept={handleAcceptRequest}
                                                    onClose={() => setShowRequests(false)}
                                                />
                                            )}
                                        </div>
                                        <Badge variant="neutral">{friends.length} FRIEND{friends.length !== 1 ? 'S' : ''}</Badge>
                                    </div>
                                </div>

                                {/* recherche dans la liste */}
                                <div className="relative mb-2">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        placeholder="Search a friend..."
                                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-4 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors"
                                    />
                                </div>

                                {/* ajout d'un ami par ID */}
                                <form onSubmit={handleAddFriend} className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="number"
                                        value={addFriendId}
                                        onChange={e => { setAddFriendId(e.target.value); setAddFriendError(''); }}
                                        placeholder="Player ID"
                                        min={1}
                                        inputMode="numeric"
                                        className="flex-1 h-10 bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 focus:outline-none focus:border-[#cba85d]/50 transition-colors"
                                    />
                                    <button
                                        type="submit"
                                        aria-label="Add friend"
                                        className="h-10 px-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#cba85d]/10 border border-[#cba85d]/30 text-[#cba85d] text-xs font-bold uppercase tracking-wider hover:bg-[#cba85d]/20 hover:text-white transition-colors disabled:opacity-40"
                                        disabled={!addFriendId.trim() || !accessToken}
                                    >
                                        <span className="text-base leading-none">+</span>
                                        <span>Add</span>
                                    </button>
                                </form>
                                {addFriendError && (
                                    <p className="text-red-400 text-[10px] mt-1">{addFriendError}</p>
                                )}
                            </div>

                            {/* liste des amis */}
                            <div className="flex-1 overflow-y-auto scrollbar-hide space-y-1 p-2 lg:p-3">
                                {filteredFriends.length === 0 && (
                                    <p className="text-[#5a5347] text-xs text-center mt-6">
                                        {friends.length === 0 ? 'No friends yet' : 'No results'}
                                    </p>
                                )}
                                {filteredFriends.map(entry => (
                                    <div
                                        key={entry.friendship_id}
                                        className="group relative"
                                    >
                                        <div
                                            className="cursor-pointer"
                                            onClick={() => setChatWith(chatWith?.friend.id === entry.friend.id ? null : entry)}
                                        >
                                            <FriendListItem
                                                name={entry.friend.pseudo}
                                                status="online"
                                                statusText={`ID: ${entry.friend.id}`}
                                                avatarSrc="/photos/ARRender.png"
                                            />
                                        </div>
                                        {/* bouton supprimer au survol */}
                                        <button
                                            onClick={() => handleRemoveFriend(entry.friend.id)}
                                            className="absolute top-1/2 right-2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-[#8c8577] hover:text-red-400 transition-all text-xs"
                                            title="Remove"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </aside>

                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="hidden lg:flex absolute top-1/2 left-full w-6 h-16 bg-[#1a1814] border border-[#3a352a] rounded-r-sm border-l-0 items-center justify-center cursor-pointer hover:bg-[#cba85d]/20 hover:text-[#cba85d] transition-all z-40 transform -translate-y-1/2"
                    >
                        <svg className={`w-4 h-4 text-[#8c8577] transition-transform duration-500 ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>

                <section className="flex-1 flex flex-col gap-6 lg:gap-8 h-auto lg:h-full lg:min-w-0 relative z-20">

                    <FeaturedCard
                        title="OPENFRONT"
                        imageSrc="/Background.png"
                        label="FEATURED EVENT"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:flex-1 lg:min-h-0 min-h-[480px] md:min-h-0">

                        <GameModeCard
                            title="NORMAL"
                            imageSrc="/normal.png"
                            onClick={onEnterNormal}
                            colorScheme="gold"
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                            }
                        />

                        <GameModeCard
                            title="RANKED"
                            imageSrc="/ranked.png"
                            colorScheme="gold"
                            badge={<Badge variant="gold">SEASON 0</Badge>}
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            }
                        />

                        <GameModeCard
                            title="NAVAL BATTLE"
                            imageSrc="/warship.png"
                            colorScheme="blue"
                            imagePosition="object-cover object-[center_100%]"
                            badge={<Badge variant="blue" pulse>NEW EVENT</Badge>}
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                                </svg>
                            }
                        />

                    </div>

                </section>
            </main>

            {/* fenêtre de chat flottante */}
            {chatWith && accessToken && (
                <ChatPanel
                    friend={chatWith}
                    onClose={() => setChatWith(null)}
                    accessToken={accessToken}
                />
            )}
        </div>
    );
}
