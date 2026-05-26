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
const PING_INTERVAL_MS = 30000; // 30s keep-alive pour cloudflare zero trust
const MAX_RTT_FILTER_MS = 2000;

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

            sendPing();
            pingInterval = setInterval(sendPing, PING_INTERVAL_MS);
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
        if (data && data.byteLength >= 4) {
            const sentMs = new DataView(data).getUint32(0, true);
            const nowMs = performance.now() >>> 0;
            const rtt = (nowMs - sentMs + 0x100000000) & 0xFFFFFFFF;
            if (rtt < MAX_RTT_FILTER_MS) {
                ctx.postMessage({ type: 'LATENCY_UPDATE', halfRTT: Math.max(1, rtt >>> 1) });
            }
        }
        return;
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
