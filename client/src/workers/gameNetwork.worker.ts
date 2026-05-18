import { MessageType } from '../network/client/messageTypes';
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
const FLUSH_INTERVAL_MS = 16; // ~60 fois par seconde on envoie tout au main thread
const PING_INTERVAL_MS = 30000; // 30s keep-alive pour cloudflare zero trust
let debugMode = false;
let pingInterval: any = null;
let authToken: string | null = null;
let connectionSeq = 0;

// paramètres de reconnexion auto - backoff exponentiel pour éviter le spam serveur
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;
const RECONNECT_MAX_ATTEMPTS = 5;
let intentionalClose = false;
let reconnectTimeout: any = null;
let reconnectAttempts = 0;
let authFailed = false;
let lastConnectParams: { host: string; port: number; secure: boolean } | null = null;

function scheduleReconnect() {
    if (intentionalClose || !lastConnectParams) return;
    if (authFailed) return; // ne pas retenter avec un token déjà rejeté
    if (reconnectTimeout) return;
    if (reconnectAttempts >= RECONNECT_MAX_ATTEMPTS) {
        ctx.postMessage({ type: 'RECONNECT_EXHAUSTED' });
        return;
    }
    const delay = Math.min(RECONNECT_BASE_DELAY_MS * Math.pow(2, reconnectAttempts), RECONNECT_MAX_DELAY_MS);
    reconnectAttempts++;
    reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
        if (intentionalClose || !lastConnectParams || authFailed) return;
        connect(lastConnectParams.host, lastConnectParams.port, lastConnectParams.secure);
    }, delay);
}

// boucle d'envoi vers le main thread
// on n'envoie pas à chaque message (trop d'overhead postMessage), on batch par frame
function flushToMain() {
    if (pendingUpdates.length > 0) {
        // on transfère le tableau d'updates
        ctx.postMessage({ type: 'BATCH', payload: pendingUpdates });
        pendingUpdates = [];
    }
    // on utilise setTimeout pour ne pas bloquer le thread worker s'il a beaucoup de parsing à faire
    setTimeout(flushToMain, FLUSH_INTERVAL_MS);
}
flushToMain();

// gestion des messages entrants du main thread
ctx.onmessage = (e) => {
    const msg = e.data;
    switch (msg.type) {
        case 'CONNECT':
            authToken = msg.token;
            intentionalClose = false;
            authFailed = false;
            reconnectAttempts = 0;
            lastConnectParams = { host: msg.host, port: msg.port, secure: msg.secure };
            if (reconnectTimeout) { clearTimeout(reconnectTimeout); reconnectTimeout = null; }
            connect(msg.host, msg.port, msg.secure);
            break;
        case 'DISCONNECT':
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
                    // on clone le buffer car il peut être détruit par le send ou le transfert
                    ctx.postMessage({ type: 'DEBUG_PACKET', direction: 'OUT', buffer: buffer.slice(0) });
                }
            }
            break;
        case 'ENABLE_DEBUG':
            debugMode = msg.enabled;
            break;
    }
};

function connect(host: string, port: number, secure: boolean) {
    connectionSeq++;
    const seq = connectionSeq;

    if (socket) socket.close();
    if (pingInterval) clearInterval(pingInterval);

    const protocol = secure ? 'wss' : 'ws';
    const url = secure ? `${protocol}://${host}` : `${protocol}://${host}:${port}`;

    try {
        const ws = new WebSocket(url);
        socket = ws;
        ws.binaryType = 'arraybuffer';

        ws.onopen = () => {
            if (socket !== ws || seq !== connectionSeq) return;
            // immidiatement on envoie l'auth si on a le token
            if (authToken) {
                const buffer = encodeMessage(MessageType.C2S_AUTHENTICATE, encodeAuthenticate(authToken));
                socket?.send(buffer);
            }

            // heartbeat
            pingInterval = setInterval(() => {
                if (socket?.readyState === WebSocket.OPEN) {
                    socket.send(encodeMessage(MessageType.PING));
                }
            }, PING_INTERVAL_MS);
        };
        ws.onclose = (event) => {
            if (socket !== ws || seq !== connectionSeq) return;
            if (pingInterval) clearInterval(pingInterval);
            ctx.postMessage({
                type: 'ERROR',
                error: `WebSocket closed (code=${event.code}, clean=${event.wasClean}, reason="${event.reason || 'none'}")`
            });
            ctx.postMessage({ type: 'DISCONNECTED' });
            scheduleReconnect();
        };
        ws.onerror = () => {
            if (socket !== ws || seq !== connectionSeq) return;
            if (pingInterval) clearInterval(pingInterval);
            const readyState = socket ? socket.readyState : -1;
            ctx.postMessage({
                type: 'ERROR',
                error: `WebSocket error (url=${url}, readyState=${readyState})`
            });
            scheduleReconnect();
        };

        ws.onmessage = (event) => {
            if (socket !== ws || seq !== connectionSeq) return;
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
        };

    } catch (e: any) {
        ctx.postMessage({ type: 'ERROR', error: e.message });
        scheduleReconnect();
    }
}

// transforme le buffer en objet js propre pour le main thread
function processPacket(type: MessageType, data: ArrayBuffer | undefined) {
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
            }
            break;
    }
}

// gère spécifiquement le résultat de l'authentification
function handleAuthResult(payload: any) {
    if (payload.success) {
        reconnectAttempts = 0;
        ctx.postMessage({ type: 'CONNECTED' });
    } else {
        // token rejeté: on ne retry pas, on demande au main thread un token frais
        authFailed = true;
        if (reconnectTimeout) { clearTimeout(reconnectTimeout); reconnectTimeout = null; }
        ctx.postMessage({ type: 'AUTH_FAILED' });
        ctx.postMessage({ type: 'ERROR', error: 'Authentication failed' });
        if (socket) socket.close();
    }
}
