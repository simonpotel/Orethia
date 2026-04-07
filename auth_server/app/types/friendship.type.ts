export type FriendshipStatus = 'pending' | 'accepted' | 'blocked';

export type FriendshipRow = {
    id: number;
    user_a_id: number;
    user_b_id: number;
    status: FriendshipStatus;
    requested_by: number;
    created_at: Date;
    updated_at: Date;
};

export type FriendshipMessageRow = {
    id: number;
    friendship_id: number;
    sender_id: number;
    body: string;
    created_at: Date;
};

