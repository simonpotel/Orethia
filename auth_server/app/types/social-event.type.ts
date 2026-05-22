export type SocialUserSummary = {
    user_id: number;
    pseudo: string;
    avatar: string;
};

export type FriendRequestEvent = {
    friendship_id: number;
    from_user_id: number;
    from_user_pseudo: string;
    to_user_id: number;
    to_user_pseudo: string;
    from_user: SocialUserSummary;
    to_user: SocialUserSummary;
    requested_by: number;
    status: 'pending' | 'accepted' | 'blocked';
    created_at: Date;
};

export type PrivateMessageEvent = {
    friendship_id: number;
    message_id: number;
    from_user_id: number;
    to_user_id: number;
    body: string;
    created_at: Date;
};

export type SocialAck<TPayload> = 
    | { ok: true; event: TPayload }
    | { ok: false; error: string };

export type SocialSyncFriend = {
    user_id: number;
    pseudo: string;
    avatar: string;
    status: 'pending_in' | 'pending_out' | 'accepted' | 'blocked';
    last_event_at: Date;
};

export type SocialSyncPayload = {
    friends: SocialSyncFriend[];
    online_user_ids: number[];
    messages_by_user_id: Array<{
        user_id: number;
        messages: Array<{
            message_id: number;
            from_user_id: number;
            to_user_id: number;
            body: string;
            created_at: Date;
        }>;
    }>;
    unread_counts: Record<number, number>;
};

export type SocialPresenceEvent = {
    user_id: number;
    is_online: boolean;
};

export type SocialSearchResult = {
    user_id: number;
    pseudo: string;
    avatar: string;
};

export type FriendRemovedEvent = {
    by_user_id: number;
    removed_user_id: number;
    removed_at: Date;
};

export type FriendRequestRejectedEvent = {
    by_user_id: number;
    requester_user_id: number;
    rejected_at: Date;
};

export type FriendRequestCanceledEvent = {
    by_user_id: number;
    target_user_id: number;
    canceled_at: Date;
};
