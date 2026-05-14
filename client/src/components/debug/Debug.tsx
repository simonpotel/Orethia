import { useState } from 'react';
import { DebugToolbar } from '@/components/debug/DebugToolbar';
import { NetworkPanel } from '@/components/debug/NetworkPanel';
import { RenderPanel } from '@/components/debug/RenderPanel';
import { InterpolationPanel } from '@/components/debug/InterpolationPanel';
import { useNetworkCapture } from '@/hooks/useNetworkDebug';
import { useInterpolationCapture } from '@/hooks/useInterpolationDebug';
import { useShowHitboxes, useRenderActions } from '@/hooks/useRenderDebug';

// composant principal de debug qui gère tous les panneaux
export function Debug() {
    const [showNetwork, setShowNetwork] = useState(false);
    const [showRender, setShowRender] = useState(false);
    const [showInterpolation, setShowInterpolation] = useState(false);
    const showHitboxes = useShowHitboxes();
    const { toggleHitboxes } = useRenderActions();

    // Expensive captures run only while their panels are open.
    useNetworkCapture(showNetwork);
    useInterpolationCapture(showInterpolation);

    return (
        <>
            <DebugToolbar
                onToggleNetwork={() => setShowNetwork(!showNetwork)}
                networkActive={showNetwork}
                onToggleRender={() => setShowRender(!showRender)}
                renderActive={showRender}
                onToggleHitboxes={toggleHitboxes}
                hitboxesActive={showHitboxes}
                onToggleInterpolation={() => setShowInterpolation(!showInterpolation)}
                interpolationActive={showInterpolation}
            />
            {showNetwork && <NetworkPanel onClose={() => setShowNetwork(false)} />}
            {showRender && <RenderPanel onClose={() => setShowRender(false)} />}
            {showInterpolation && <InterpolationPanel onClose={() => setShowInterpolation(false)} />}
        </>
    );
}
