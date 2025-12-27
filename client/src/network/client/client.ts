import { MessageType } from '@/network/client/messageTypes';
import { encodeMessage, decodeMessage, parseBatchPacket } from '@/network/client/messageParser';
import { MessageDispatcher } from '@/network/client/MessageDispatcher';

// client websocket minimal
export class Client {
    private socket: WebSocket | null = null;
    public dispatcher = new MessageDispatcher();

    // callbacks
    onConnect?: () => void;
    onDisconnect?: () => void;
    onMessageDebug?: (data: ArrayBuffer) => void;

    // connexion au serveur avec promesse
    connect(host: string, port: number, secure: boolean = false): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                const protocol = secure ? 'wss' : 'ws';
                const url = secure ? `${protocol}://${host}` : `${protocol}://${host}:${port}`;
                this.socket = new WebSocket(url); // création du socket websocket
                this.socket.binaryType = 'arraybuffer'; // type de données envoyées et reçues par le socket

                this.socket.onopen = () => {
                    this.onConnect?.(); // callback lors de la connexion au serveur
                    resolve();
                };

                this.socket.onclose = () => this.onDisconnect?.(); // callback lors de la déconnexion au serveur
                this.socket.onerror = (e) => reject(e); // callback lors d'une erreur

                // réception et décodage message
                // réception et décodage message
                this.socket.onmessage = (event) => { // callback lors de la réception d'un message
                    const { type, data } = decodeMessage(event.data); // décodage du message

                    // si c'est un batch, on décompose et dispatch chaque packet individuellement
                    // on reconstruit aussi le message pour le debugger afin que le replay fonctionne packet par packet
                    if (type === MessageType.S2C_BATCH && data) {
                        const batch = parseBatchPacket(data);
                        console.log(`Received batch: ${batch.count} packets of type ${batch.packetType}`);

                        // dispatch chaque packet individuel
                        for (const packet of batch.packets) {
                            // notifie le debugger comme si c'était un message unique
                            this.onMessageDebug?.(encodeMessage(batch.packetType, packet));
                            this.dispatcher.dispatch(batch.packetType, packet);
                        }
                    } else {
                        // message normal, dispatch direct
                        this.onMessageDebug?.(event.data);
                        this.dispatcher.dispatch(type, data);
                    }
                };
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
