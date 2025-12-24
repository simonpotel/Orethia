import { MessageType } from '@/network/client/messageTypes';

type Handler = (data?: ArrayBuffer) => void;

// gestionnaire d'événements server
// il gère la réception et le dispatching des messages
// quand on reçoit un message, on appelle la fonction handler associée au type de message (via le map handlers)
export class MessageDispatcher {
    private handlers = new Map<MessageType, Handler[]>();

    registerHandler(type: MessageType, handler: Handler) {
        const list = this.handlers.get(type) || [];
        list.push(handler);
        this.handlers.set(type, list);
    }

    dispatch(type: MessageType, data?: ArrayBuffer) {
        this.handlers.get(type)?.forEach(h => h(data));
    }
}
