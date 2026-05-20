export type PrivateMessageEvent = {
    friendship_id: number;
    message_id: number;
    from_user_id: number;
    to_user_id: number;
    body: string;
    created_at: string;
};

export type SocialAck<TEvent> = {
    ok: true;
    event: TEvent;
} | {
    ok: false;
    error: string;
};

export function readAckError(ack: unknown, fallback: string): string | null {
    if (ack && typeof ack === 'object' && 'ok' in ack && (ack as { ok?: unknown }).ok === false) {
        const error = (ack as { error?: unknown }).error;
        return typeof error === 'string' && error.trim() ? error : fallback;
    }
    return null;
}
