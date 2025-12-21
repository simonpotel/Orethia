import { MessageType } from './message';

type Handler = (data?: ArrayBuffer) => void;

// gestionnaire d'événements server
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
