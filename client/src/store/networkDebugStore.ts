import { decodeMessage, parseBatchPacket, parseMessageData } from '@/network/client/messageParser';
import { type Message, MessageType } from '@/network/client/messageTypes';

// message loggé avec métadonnées
export interface LoggedMessage {
    id: number;
    timestamp: number;
    message: Message;
    isSent: boolean;
}

// stockage global des messages réseau (persiste même si le panel est fermé)
class NetworkDebugStore {
    private messages: LoggedMessage[] = [];
    private idCounter = 0;
    private listeners: Set<() => void> = new Set();

    // ajoute un message au store
    addMessage(message: Message, isSent: boolean = false) {
        this.messages.push({
            id: this.idCounter++,
            timestamp: Date.now(),
            message,
            isSent
        });
        this.notifyListeners();
    }

    // ajoute un message depuis un buffer brut
    addFromBuffer(buffer: ArrayBuffer, isSent: boolean = false) {
        try {
            const message = decodeMessage(buffer);

            // si c'est un batch (reçu), on l'éclate pour logger les messages individuels
            if (message.type === MessageType.S2C_BATCH && message.data) {
                const batch = parseBatchPacket(message.data);
                batch.packets.forEach((pktBuffer) => {
                    const payload = parseMessageData(batch.packetType, pktBuffer);
                    this.addMessage({
                        type: batch.packetType,
                        data: payload,
                        size: pktBuffer.byteLength
                    }, isSent);
                });
            } else {
                if (message.data) {
                    message.data = parseMessageData(message.type, message.data);
                }
                this.addMessage(message, isSent);
            }
        } catch (error) {
            console.error("Network debug: decode error", error);
        }
    }

    // retourne tous les messages
    getMessages(): LoggedMessage[] {
        return this.messages;
    }

    // retourne le snapshot pour useSyncExternalStore
    getSnapshot = (): LoggedMessage[] => {
        return this.messages;
    };

    // efface tous les messages
    clear() {
        this.messages = [];
        this.idCounter = 0;
        this.notifyListeners();
    }

    // abonnement aux changements
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private notifyListeners() {
        this.listeners.forEach(l => l());
    }
}

// instance singleton du store
export const networkDebugStore = new NetworkDebugStore();
