export type FriendRequestEvent = {
    friendship_id: number;
    from_user_id: number;
    to_user_id: number;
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

export type SocialAck<TPayload> = {
    ok: true;
    event: TPayload;
};

export type SocialSyncFriend = {
    user_id: number;
    pseudo: string;
    status: 'pending_in' | 'pending_out' | 'accepted' | 'blocked';
    last_event_at: Date;
};

export type SocialSyncPayload = {
    friends: SocialSyncFriend[];
    online_user_ids: number[];
};

export type SocialPresenceEvent = {
    user_id: number;
    is_online: boolean;
};

export type SocialSearchResult = {
    user_id: number;
    pseudo: string;
};
