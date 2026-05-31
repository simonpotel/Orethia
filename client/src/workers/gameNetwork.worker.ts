import { MessageType, MessageTypeNames } from '../network/client/messageTypes';
import {
    decodeMessage,
    encodeMessage,
    parseBatchPacket,
    parseMessageData,
    encodeAuthenticate
} from '../network/client/messageParser';

// worker module 
const ctx: Worker = self as any;

// état local du worker
let socket: WebSocket | null = null;
let pendingUpdates: any[] = [];
const PING_INTERVAL_MS = 10000; // 10s keep-alive plus robuste contre le lag du navigateur

let flushScheduled = false;
const flushChannel = new MessageChannel();
flushChannel.port2.onmessage = () => {
    flushScheduled = false;
    if (pendingUpdates.length > 0) {
        ctx.postMessage({ type: 'BATCH', payload: pendingUpdates });
        pendingUpdates = [];
    }
};
function scheduleFlush() {
    if (flushScheduled) return;
    flushScheduled = true;
    flushChannel.port1.postMessage(null);
}
let debugMode = false;
let pingInterval: any = null;
let authToken: string | null = null;
let connectionSeq = 0;

// paramètres de reconnexion auto - backoff exponentiel pour éviter le spam serveur
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;
let intentionalClose = false;
let reconnectTimeout: any = null;
let reconnectAttempts = 0;
let silentReconnectAttempts = 0;
const MAX_SILENT_RECONNECT_ATTEMPTS = 5;
let authFailed = false;
let lastConnectParams: { host: string; port: number; secure: boolean } | null = null;

function scheduleReconnect() {
    if (intentionalClose || !lastConnectParams) return;
    if (authFailed) return; // ne pas retenter avec un token déjà rejeté
    if (reconnectTimeout) return;
    const delay = Math.min(RECONNECT_BASE_DELAY_MS * Math.pow(2, reconnectAttempts), RECONNECT_MAX_DELAY_MS);
    reconnectAttempts++;
    reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
        if (intentionalClose || !lastConnectParams || authFailed) return;
        connect(lastConnectParams.host, lastConnectParams.port, lastConnectParams.secure);
    }, delay);
}

function scheduleSilentReconnect() {
    if (intentionalClose || !lastConnectParams || authFailed) return;
    if (silentReconnectAttempts >= MAX_SILENT_RECONNECT_ATTEMPTS) {
        console.error(`[Worker] Nombre maximal de tentatives de reconnexion silencieuse atteint (${MAX_SILENT_RECONNECT_ATTEMPTS}). Déclaration de déconnexion réseau.`);
        ctx.postMessage({ type: 'DISCONNECTED' });
        return;
    }

    const delay = 1000; // reconnecte agressivement toutes les 1s en cas de coupure silencieuse
    silentReconnectAttempts++;
    
    if (reconnectTimeout) clearTimeout(reconnectTimeout);
    reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
        if (intentionalClose || !lastConnectParams || authFailed) return;
        console.log(`[Worker] Tentative de reconnexion silencieuse ${silentReconnectAttempts}/${MAX_SILENT_RECONNECT_ATTEMPTS}...`);
        connect(lastConnectParams.host, lastConnectParams.port, lastConnectParams.secure);
    }, delay);
}


// gestion des messages entrants du main thread
ctx.onmessage = (e) => {
    try {
        const msg = e.data;
        console.log("[Worker] Received message from main thread, type:", msg.type);
        switch (msg.type) {
            case 'CONNECT':
                console.log("[Worker] CONNECT command received. host:", msg.host, "port:", msg.port, "secure:", msg.secure);
                authToken = msg.token;
                intentionalClose = false;
                authFailed = false;
                reconnectAttempts = 0;
                lastConnectParams = { host: msg.host, port: msg.port, secure: msg.secure };
                if (reconnectTimeout) { clearTimeout(reconnectTimeout); reconnectTimeout = null; }
                connect(msg.host, msg.port, msg.secure);
                break;
            case 'DISCONNECT':
                console.log("[Worker] DISCONNECT command received. Closing socket...");
                intentionalClose = true;
                if (reconnectTimeout) { clearTimeout(reconnectTimeout); reconnectTimeout = null; }
                if (socket) socket.close();
                if (pingInterval) clearInterval(pingInterval);
                socket = null;
                pendingUpdates = [];
                break;
            case 'SEND':
                if (socket?.readyState === WebSocket.OPEN) {
                    const buffer = encodeMessage(msg.msgType, msg.data);
                    socket.send(buffer);
                    if (debugMode) {
                        ctx.postMessage({ type: 'DEBUG_PACKET', direction: 'OUT', buffer: buffer.slice(0) });
                    }
                } else {
                    console.warn("[Worker] SEND requested but socket is not OPEN. readyState:", socket ? socket.readyState : "no socket");
                }
                break;
            case 'ENABLE_DEBUG':
                debugMode = msg.enabled;
                console.log("[Worker] Debug mode set to:", debugMode);
                break;
        }
    } catch (err: any) {
        console.error("[Worker] CRITICAL error in ctx.onmessage:", err);
    }
};

function connect(host: string, port: number, secure: boolean) {
    connectionSeq++;
    const seq = connectionSeq;

    console.log(`[Worker] [seq=${seq}] connect() invoked. target: ${secure ? 'wss' : 'ws'}://${host}:${port}`);

    if (socket) {
        console.log(`[Worker] [seq=${seq}] Closing existing socket before connecting.`);
        socket.close();
    }
    if (pingInterval) clearInterval(pingInterval);

    const protocol = secure ? 'wss' : 'ws';
    const url = secure ? `${protocol}://${host}` : `${protocol}://${host}:${port}`;

    try {
        console.log(`[Worker] [seq=${seq}] Instantiating WebSocket. URL:`, url);
        const ws = new WebSocket(url);
        socket = ws;
        ws.binaryType = 'arraybuffer';

        ws.onopen = () => {
            if (socket !== ws || seq !== connectionSeq) {
                console.warn(`[Worker] [seq=${seq}] ws.onopen ignored. sequence mismatch or stale socket.`);
                return;
            }
            console.log(`[Worker] [seq=${seq}] WebSocket connection opened successfully.`);
            // immidiatement on envoie l'auth si on a le token
            if (authToken) {
                console.log(`[Worker] [seq=${seq}] Sending authentication token, size:`, authToken.length);
                const buffer = encodeMessage(MessageType.C2S_AUTHENTICATE, encodeAuthenticate(authToken));
                socket?.send(buffer);
            } else {
                console.warn(`[Worker] [seq=${seq}] No authentication token available on open.`);
            }

            sendPing();
            pingInterval = setInterval(sendPing, PING_INTERVAL_MS);
        };

        ws.onclose = (event) => {
            if (socket !== ws || seq !== connectionSeq) {
                console.warn(`[Worker] [seq=${seq}] ws.onclose ignored. sequence mismatch or stale socket.`);
                return;
            }
            console.log(`[Worker] [seq=${seq}] WebSocket closed. code: ${event.code}, clean: ${event.wasClean}, reason: "${event.reason || 'none'}"`);
            if (pingInterval) clearInterval(pingInterval);
            
            ctx.postMessage({
                type: 'ERROR',
                error: `WebSocket closed (code=${event.code}, clean=${event.wasClean}, reason="${event.reason || 'none'}")`
            });

            // Si fermeture intentionnelle ou échec d'authentification préalable, déconnecter proprement
            if (intentionalClose || authFailed) {
                ctx.postMessage({ type: 'DISCONNECTED' });
                return;
            }

            // Tentative de récupération silencieuse agressive
            console.log(`[Worker] [seq=${seq}] Coupure anormale détectée. Lancement de la récupération silencieuse...`);
            scheduleSilentReconnect();
        };

        ws.onerror = () => {
            if (socket !== ws || seq !== connectionSeq) {
                console.warn(`[Worker] [seq=${seq}] ws.onerror ignored. sequence mismatch or stale socket.`);
                return;
            }
            const readyState = socket ? socket.readyState : -1;
            console.error(`[Worker] [seq=${seq}] WebSocket error encountered. url: ${url}, readyState: ${readyState}`);
            if (pingInterval) clearInterval(pingInterval);
            ctx.postMessage({
                type: 'ERROR',
                error: `WebSocket error (url=${url}, readyState=${readyState})`
            });
            scheduleReconnect();
        };

        ws.onmessage = (event) => {
            if (socket !== ws || seq !== connectionSeq) return;
            try {
                const raw = event.data as ArrayBuffer;

                if (debugMode) {
                    ctx.postMessage({ type: 'DEBUG_PACKET', direction: 'IN', buffer: raw.slice(0) });
                }

                const { type, data } = decodeMessage(raw);

                if (type === MessageType.S2C_BATCH && data) {
                    const batch = parseBatchPacket(data);
                    // on éclate le batch immédiatement
                    for (const packet of batch.packets) {
                        processPacket(batch.packetType, packet);
                    }
                } else {
                    processPacket(type, data);
                }
            } catch (err: any) {
                console.error(`[Worker] [seq=${seq}] CRITICAL ERROR while decoding/processing message:`, err);
                ctx.postMessage({
                    type: 'ERROR',
                    error: `Worker decoding error: ${err.message || err}`
                });
            }
        };

    } catch (e: any) {
        console.error(`[Worker] [seq=${seq}] WebSocket instantiation threw exception:`, e);
        ctx.postMessage({ type: 'ERROR', error: e.message });
        scheduleReconnect();
    }
}

function sendPing() {
    if (socket?.readyState === WebSocket.OPEN) {
        const buf = new ArrayBuffer(4);
        new DataView(buf).setUint32(0, performance.now() >>> 0, true);
        socket.send(encodeMessage(MessageType.PING, buf));
    }
}

// transforme le buffer en objet js propre pour le main thread
function processPacket(type: MessageType, data: ArrayBuffer | undefined) {
    if (type === MessageType.PONG) {
        return;
    }

    const name = MessageTypeNames[type] || `UNKNOWN(0x${type.toString(16)})`;
    if (type === MessageType.S2C_AUTH_RESULT || 
        type === MessageType.S2C_GAME_START || 
        type === MessageType.S2C_GAME_END || 
        type === MessageType.S2C_LOBBY_COUNTDOWN || 
        type === MessageType.S2C_GAME_PREPARE || 
        type === MessageType.S2C_MAP_CONFIG ||
        type === MessageType.S2C_LOBBY_JOINED) {
        console.log(`[Worker] Received key packet: ${name} (size: ${data ? data.byteLength : 0} bytes)`);
    }

    const payload = parseMessageData(type, data);

    // pas de payload et pas un ping -> on ignore
    if (!payload && type !== MessageType.PING) return;

    switch (type) {
        case MessageType.S2C_AUTH_RESULT:
            handleAuthResult(payload);
            break;
        case MessageType.PING:
            // le ping interne est géré mais pas envoyé au main thread
            break;
        default:
            if (payload) {
                pendingUpdates.push({ type, payload });
                scheduleFlush();
            }
            break;
    }
}

// gère spécifiquement le résultat de l'authentification
function handleAuthResult(payload: any) {
    if (payload.success) {
        reconnectAttempts = 0;
        silentReconnectAttempts = 0; // réinitialise le compteur après une reconnexion réussie
        ctx.postMessage({ type: 'CONNECTED' });
    } else {
        // token rejeté: on ne retry pas, on demande au main thread un token frais
        authFailed = true;
        if (reconnectTimeout) { clearTimeout(reconnectTimeout); reconnectTimeout = null; }
        ctx.postMessage({ type: 'AUTH_FAILED' });
        ctx.postMessage({ type: 'ERROR', error: 'Authentication failed' });
        ctx.postMessage({ type: 'DISCONNECTED' }); // Notifie la déconnexion définitive
        if (socket) socket.close();
    }
}
