import type { Socket } from 'socket.io-client';
import { readAckError, type PrivateMessageEvent, type SocialAck } from '@/store/socialProtocol';

type PendingPrivateMessage = {
    targetUserId: number;
    body: string;
    clientMessageId: string;
};

type PrivateMessageQueueOptions = {
    getSocket: () => Socket | null;
    onError: (message: string | null) => void;
    onReconnectNeeded: () => void;
};

const PRIVATE_MESSAGE_ACK_TIMEOUT_MS = 10000;

function createClientMessageId(): string {
    const randomUUID = globalThis.crypto?.randomUUID;
    if (randomUUID) {
        return randomUUID.call(globalThis.crypto);
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export class PrivateMessageQueue {
    private readonly pending: PendingPrivateMessage[] = [];
    private readonly options: PrivateMessageQueueOptions;

    constructor(options: PrivateMessageQueueOptions) {
        this.options = options;
    }

    enqueue(targetUserId: number, body: string): void {
        this.pending.push({
            targetUserId,
            body,
            clientMessageId: createClientMessageId(),
        });
        this.flush();
    }

    flush(): void {
        while (this.pending.length > 0) {
            const socket = this.options.getSocket();
            if (!socket || !socket.connected) return;

            const message = this.pending.shift();
            if (!message) return;

            socket.timeout(PRIVATE_MESSAGE_ACK_TIMEOUT_MS).emit(
                'private_message',
                {
                    to_user_id: message.targetUserId,
                    body: message.body,
                    client_message_id: message.clientMessageId,
                },
                (err: Error | null, ack?: SocialAck<PrivateMessageEvent>) => {
                    if (err) {
                        if (!this.options.getSocket()?.connected) {
                            this.pending.unshift(message);
                            this.options.onError('Private message queued until social socket reconnects');
                            this.options.onReconnectNeeded();
                        }
                        return;
                    }

                    const error = readAckError(ack, 'Private message failed');
                    if (error) {
                        this.options.onError(error);
                        window.setTimeout(() => this.flush(), 0);
                        return;
                    }

                    if (!ack?.ok || !ack.event) {
                        this.options.onError('Private message failed');
                        window.setTimeout(() => this.flush(), 0);
                        return;
                    }

                    this.options.onError(null);
                    window.setTimeout(() => this.flush(), 0);
                }
            );
        }
    }
}
