import { useState } from 'react';
import { DebugToolbar } from '@/components/debug/DebugToolbar';
import { NetworkPanel } from '@/components/debug/NetworkPanel';
import { RenderPanel } from '@/components/debug/RenderPanel';
import { useNetworkCapture } from '@/hooks/useNetworkDebug';
import { useRenderStats, useRenderActions } from '@/hooks/useRenderDebug';

// composant principal de debug qui gère tous les panneaux
export function Debug() {
    const [showNetwork, setShowNetwork] = useState(false);
    const [showRender, setShowRender] = useState(false);
    const { showHitboxes } = useRenderStats();
    const { toggleHitboxes } = useRenderActions();

    // active la capture des messages réseau (même si le panel est fermé)
    useNetworkCapture();

    return (
        <>
            <DebugToolbar
                onToggleNetwork={() => setShowNetwork(!showNetwork)}
                networkActive={showNetwork}
                onToggleRender={() => setShowRender(!showRender)}
                renderActive={showRender}
                onToggleHitboxes={toggleHitboxes}
                hitboxesActive={showHitboxes}
            />
            {showNetwork && <NetworkPanel onClose={() => setShowNetwork(false)} />}
            {showRender && <RenderPanel onClose={() => setShowRender(false)} />}
        </>
    );
}
