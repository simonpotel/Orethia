import { useState } from 'react';
import { DebugToolbar } from '@/components/debug/DebugToolbar';
import { NetworkPanel } from '@/components/debug/NetworkPanel';
import { useNetworkCapture } from '@/hooks/useNetworkDebug';

// composant principal de debug qui gère tous les panneaux
export function Debug() {
    const [showNetwork, setShowNetwork] = useState(false);

    // active la capture des messages réseau (même si le panel est fermé)
    useNetworkCapture();

    return (
        <>
            <DebugToolbar
                onToggleNetwork={() => setShowNetwork(!showNetwork)}
                networkActive={showNetwork}
            />
            {showNetwork && <NetworkPanel onClose={() => setShowNetwork(false)} />}
        </>
    );
}
