import { useEffect, useRef } from 'react';
import { useSyncExternalStore } from 'react';
import { MessageType, type PacketEntityMove } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';

// état debug d'une entité
export interface EntityDebugState {
    id: number;
    name: string;
    first: PacketEntityMove | null;
    last: PacketEntityMove | null;
    count: number;
    teleports: number;
}

// store simplifié
class DebugStore {
    private data: Map<number, EntityDebugState> = new Map();
    private snapshot: EntityDebugState[] = [];
    private listeners = new Set<() => void>();
    public showVisualizer = false;

    add(entityId: number, packet: PacketEntityMove) {
        const entity = game.state.entities.get(entityId);
        if (!entity) return;

        let state = this.data.get(entityId);

        if (!state) {
            state = { id: entityId, name: entity.modelPath, first: packet, last: packet, count: 1, teleports: 0 };
            this.data.set(entityId, state);
        } else {
            // détection téléport
            const dx = packet.x - state.last!.x;
            const dy = packet.y - state.last!.y;
            const dz = packet.z - state.last!.z;
            if (Math.sqrt(dx * dx + dy * dy + dz * dz) > 5.0) state.teleports++;
            
            state.last = packet;
            state.count++;
        }

        this.snapshot = Array.from(this.data.values());
        this.listeners.forEach(l => l());
    }

    get = () => this.snapshot;
    getVisualizer = () => this.showVisualizer;
    clear = () => {
        this.data.clear();
        this.snapshot = [];
        this.listeners.forEach(l => l());
    };
    toggleVisualizer = () => {
        this.showVisualizer = !this.showVisualizer;
        this.listeners.forEach(l => l());
    };
    subscribe = (l: () => void) => {
        this.listeners.add(l);
        return () => this.listeners.delete(l);
    };
}

export const debugStore = new DebugStore();

// hook de capture
export function useInterpolationCapture(enabled: boolean) {
    const originalRef = useRef<typeof game.handleWorkerBatch | null>(null);

    useEffect(() => {
        if (!enabled) return;

        originalRef.current = game.handleWorkerBatch.bind(game);

        game.handleWorkerBatch = function(updates: any[]) {
            for (const u of updates) {
                if (u.type === MessageType.S2C_ENTITY_MOVE) {
                    debugStore.add(u.payload.id, u.payload);
                }
            }
            if (originalRef.current) originalRef.current.call(game, updates);
        };

        return () => {
            if (originalRef.current) game.handleWorkerBatch = originalRef.current;
        };
    }, [enabled]);
}

// hook d'accès aux données
export function useInterpolationStates() {
    return useSyncExternalStore(debugStore.subscribe, debugStore.get);
}

export function useInterpolationVisualizerEnabled() {
    return useSyncExternalStore(debugStore.subscribe, debugStore.getVisualizer);
}
