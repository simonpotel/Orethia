import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { socialStore, type SocialFriend, type SocialState } from '@/store/socialStore';

interface LobbyInvitePanelProps {
    lobbyId: number;
    lobbyCode: string;
}

interface LobbyInviteFriendButtonProps {
    friend: SocialFriend;
    isSelected: boolean;
    onToggle: (friendId: number) => void;
}

function LobbyInviteFriendButton({ friend, isSelected, onToggle }: LobbyInviteFriendButtonProps) {
    const { t } = useTranslation();

    return (
        <button
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggle(friend.userId)}
            className={`flex min-h-[64px] w-full items-center gap-3 rounded-sm border px-3 py-2 text-left transition-colors ${
                isSelected
                    ? 'border-[#cba85d] bg-[#cba85d]/10'
                    : 'border-[#3a352a] bg-[#0a0908]/60 hover:border-[#cba85d]/50'
            }`}
        >
            <Avatar
                src={friend.avatar}
                status="online"
                borderVariant={isSelected ? 'gold' : 'none'}
                className="h-9 w-9 shrink-0"
            />
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-[#e0dcd0]">
                    {friend.pseudo}
                </span>
                <span className="block text-[9px] font-cinzel uppercase tracking-[0.16em] text-[#4ade80]">
                    {t('social.available')}
                </span>
            </span>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${
                isSelected
                    ? 'border-[#cba85d] bg-[#cba85d] text-black'
                    : 'border-[#3a352a] text-transparent'
            }`}>
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M4 10.5 8 14l8-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </span>
        </button>
    );
}

export function LobbyInvitePanel({ lobbyId, lobbyCode }: LobbyInvitePanelProps) {
    const { t } = useTranslation();
    const [socialState, setSocialState] = useState<SocialState>(() => socialStore.getState());
    const [selectedFriendIds, setSelectedFriendIds] = useState<Set<number>>(() => new Set());
    const [inviteMessage, setInviteMessage] = useState('');
    const [inviteStatus, setInviteStatus] = useState<string | null>(null);
    const [isSendingInvites, setIsSendingInvites] = useState(false);

    const onlineFriends = useMemo(
        () => socialState.friends.filter(friend =>
            friend.status === 'accepted' && socialState.onlineUserIds.includes(friend.userId)
        ),
        [socialState.friends, socialState.onlineUserIds]
    );
    const selectedCount = selectedFriendIds.size;

    useEffect(() => {
        socialStore.init();
        return socialStore.subscribe(setSocialState);
    }, []);

    useEffect(() => {
        setSelectedFriendIds(current => {
            const onlineIds = new Set(onlineFriends.map(friend => friend.userId));
            const next = new Set([...current].filter(friendId => onlineIds.has(friendId)));
            return next.size === current.size ? current : next;
        });
    }, [onlineFriends]);

    useEffect(() => {
        setSelectedFriendIds(new Set());
        setInviteMessage('');
        setInviteStatus(null);
    }, [lobbyId, lobbyCode]);

    const toggleFriend = (friendId: number) => {
        setSelectedFriendIds(current => {
            const next = new Set(current);
            if (next.has(friendId)) next.delete(friendId);
            else next.add(friendId);
            return next;
        });
        setInviteStatus(null);
    };

    const sendInvites = async () => {
        if (!lobbyCode || selectedFriendIds.size === 0) return;

        const targetIds = [...selectedFriendIds];
        setIsSendingInvites(true);
        setInviteStatus(null);

        let sentCount = 0;
        for (const friendId of targetIds) {
            const ok = await socialStore.inviteToLobby(
                friendId,
                lobbyId,
                lobbyCode,
                inviteMessage.trim() || t('custom_lobby.default_invite_message')
            );
            if (ok) sentCount += 1;
        }

        setIsSendingInvites(false);
        if (sentCount > 0) {
            setSelectedFriendIds(new Set());
            setInviteMessage('');
        }
        setInviteStatus(sentCount === targetIds.length
            ? t('custom_lobby.invites_sent', { count: sentCount })
            : t('custom_lobby.invites_partial', { sent: sentCount, total: targetIds.length })
        );
    };

    return (
        <div className="mt-4 sm:mt-5 lg:mt-6 bg-black/25 border border-[#3a352a]/70 p-4 sm:p-5 lg:p-6 rounded-sm text-left">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <h3 className="font-cinzel text-xs text-[#cba85d] tracking-[0.22em] uppercase">
                        {t('custom_lobby.invite_friends')}
                    </h3>
                    <p className="mt-1 text-[11px] text-[#8c8577] font-lato">
                        {t('custom_lobby.invite_friends_desc')}
                    </p>
                </div>
                <span className="shrink-0 text-[10px] font-cinzel tracking-[0.16em] text-[#8c8577] uppercase">
                    {t('custom_lobby.selected_friends', { count: selectedCount })}
                </span>
            </div>

            {onlineFriends.length === 0 ? (
                <div className="mt-4 border border-dashed border-[#3a352a] bg-[#0a0908]/50 px-4 py-5 text-center text-[11px] text-[#8c8577]">
                    {t('custom_lobby.no_online_friends_to_invite')}
                </div>
            ) : (
                <>
                    <div className="mt-4 grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3 chat-scrollbar">
                        {onlineFriends.map(friend => (
                            <LobbyInviteFriendButton
                                key={friend.userId}
                                friend={friend}
                                isSelected={selectedFriendIds.has(friend.userId)}
                                onToggle={toggleFriend}
                            />
                        ))}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
                        <Input
                            className="min-h-10 w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-xs font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors rounded-sm"
                            placeholder={t('custom_lobby.invite_message_placeholder')}
                            value={inviteMessage}
                            maxLength={140}
                            onChange={e => {
                                setInviteMessage(e.target.value);
                                setInviteStatus(null);
                            }}
                        />
                        <Button
                            onClick={sendInvites}
                            variant="gold"
                            className="min-h-10 w-full px-5 font-cinzel text-[10px] font-bold tracking-[0.16em] lg:w-auto"
                            disabled={!lobbyCode || selectedCount === 0 || isSendingInvites}
                        >
                            {isSendingInvites
                                ? t('custom_lobby.sending_invites')
                                : t('custom_lobby.send_invites', { count: selectedCount })}
                        </Button>
                    </div>

                    {inviteStatus && (
                        <p className="mt-3 text-center text-[11px] font-lato text-[#cba85d]">
                            {inviteStatus}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
