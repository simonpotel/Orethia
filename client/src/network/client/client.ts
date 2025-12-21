import { MessageType, encodeMessage, decodeMessage } from './message';
import { MessageDispatcher } from './messageHandler';

// client websocket minimal
export class Client {
    private socket: WebSocket | null = null;
    public dispatcher = new MessageDispatcher();

    // callbacks
    onConnect?: () => void;
    onDisconnect?: () => void;

    // connexion au serveur avec promesse
    connect(host: string, port: number): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                this.socket = new WebSocket(`ws://${host}:${port}`);
                this.socket.binaryType = 'arraybuffer';

                this.socket.onopen = () => {
                    this.onConnect?.();
                    resolve();
                };

                this.socket.onclose = () => this.onDisconnect?.();
                this.socket.onerror = (e) => reject(e);

                // réception et décodage message
                this.socket.onmessage = (event) => {
                    const { header, data } = decodeMessage(event.data);
                    this.dispatcher.dispatch(header.type, data);
                };
            } catch (e) {
                reject(e);
            }
        });
    }

    // envoie un message binaire
    send(type: MessageType, data?: ArrayBuffer) {
        if (this.socket?.readyState === WebSocket.OPEN) {
            this.socket.send(encodeMessage(type, data));
        }
    }

    disconnect() {
        this.socket?.close();
        this.socket = null;
    }
}
