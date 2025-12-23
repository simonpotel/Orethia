import { MessageType } from './message.types';
import { encodeMessage, decodeMessage } from './parser';
import { MessageDispatcher } from './messageHandler';

// client websocket minimal
export class Client {
    private socket: WebSocket | null = null;
    public dispatcher = new MessageDispatcher();

    // callbacks
    onConnect?: () => void;
    onDisconnect?: () => void;
    onMessageDebug?: (data: ArrayBuffer) => void;

    // connexion au serveur avec promesse
    connect(host: string, port: number): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                this.socket = new WebSocket(`ws://${host}:${port}`); // création du socket websocket
                this.socket.binaryType = 'arraybuffer'; // type de données envoyées et reçues par le socket

                this.socket.onopen = () => {
                    this.onConnect?.(); // callback lors de la connexion au serveur
                    resolve();
                }; // callback lors de la déconnexion au serveur

                this.socket.onclose = () => this.onDisconnect?.(); // callback lors de la déconnexion au serveur
                this.socket.onerror = (e) => reject(e); // callback lors d'une erreur

                // réception et décodage message
                this.socket.onmessage = (event) => { // callback lors de la réception d'un message
                    if (this.onMessageDebug) this.onMessageDebug(event.data);
                    const { type, data } = decodeMessage(event.data); // décodage du message
                    this.dispatcher.dispatch(type, data); // dispatch du message au gestionnaire de messages
                }; // dispatch du message au gestionnaire de messages
            } catch (e) {
                reject(e); // rejet de la promesse en cas d'erreur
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
