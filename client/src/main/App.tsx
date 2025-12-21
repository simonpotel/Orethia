import { useState, useEffect } from 'react';
import { Client } from '../client/client';
import { MessageType } from '../client/message';
import { Button } from '../ui/Button';

// instance unique du client
const client = new Client();

export function App() {
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        // mise à jour de l'état de connexion
        client.onConnect = () => setConnected(true);
        client.onDisconnect = () => setConnected(false);

        client.dispatcher.registerHandler(MessageType.PONG, () => {
            console.log('PONG received');
        });

        return () => client.disconnect();
    }, []);

    return (
        <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center gap-4">
            <h1 className="text-2xl font-bold">Climatic : Seasons of War</h1>

            <div className="flex gap-4">
                {/* bouton de connexion / déconnexion */}
                <Button onClick={() => {
                    if (connected) {
                        client.disconnect();
                    } else {
                        // utilise le hostname de la page (localhost ou domaine)
                        const host = window.location.hostname;
                        const port = 3041;
                        client.connect(host, port);
                    }
                }}>
                    {connected ? 'Disconnect' : 'Connect'}
                </Button>

                {/* bouton ping activé seulement si connecté */}
                <Button onClick={() => client.send(MessageType.PING)} disabled={!connected}>
                    Ping
                </Button>
            </div>

            {/* indicateur de connexion */}
            <div className="font-mono text-sm text-gray-400">
                Status: {connected ? 'Connected' : 'Disconnected'}
            </div>
        </div>
    );
}
