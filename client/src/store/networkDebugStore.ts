import { decodeMessage } from '@/network/client/messageParser';
import type { Message } from '@/network/client/messageTypes';

// message loggé avec métadonnées
export interface LoggedMessage {
    id: number;
    timestamp: number;
    message: Message;
}

// stockage global des messages réseau (persiste même si le panel est fermé)
class NetworkDebugStore {
    private messages: LoggedMessage[] = [];
    private idCounter = 0;
    private listeners: Set<() => void> = new Set();

    // ajoute un message au store
    addMessage(message: Message) {
        this.messages.push({
            id: this.idCounter++,
            timestamp: Date.now(),
            message
        });
        this.notifyListeners();
    }

    // ajoute un message depuis un buffer brut
    addFromBuffer(buffer: ArrayBuffer) {
        try {
            const message = decodeMessage(buffer);
            this.addMessage(message);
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
