import { Button } from '@/components/ui/Button';

interface DebugToolbarProps {
    onToggleNetwork: () => void;
    networkActive: boolean;
    onToggleRender: () => void;
    renderActive: boolean;
    onToggleHitboxes: () => void;
    hitboxesActive: boolean;
    onToggleInterpolation: () => void;
    interpolationActive: boolean;
}

// toolbar de debug en haut de l'écran
export function DebugToolbar({
    onToggleNetwork,
    networkActive,
    onToggleRender,
    renderActive,
    onToggleHitboxes,
    hitboxesActive,
    onToggleInterpolation,
    interpolationActive
}: DebugToolbarProps) {
    return (
        <div className="fixed top-0 left-0 w-full h-8 bg-[#1a1c21] backdrop-blur-sm flex items-center px-3 z-[100] border-b border-[#353942]">
            <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 mr-3 uppercase tracking-widest flex items-center gap-2">
                    DEBUG
                    <span className={`px-1.5 py-0.5 rounded text-[9px] ${import.meta.env.DEV ? 'bg-amber-500/20 text-amber-500' : 'bg-green-500/20 text-green-500'}`}>
                        {import.meta.env.DEV ? 'DEV' : 'PROD'}
                    </span>
                </span>
                <Button
                    onClick={onToggleNetwork}
                    variant={networkActive ? 'primary' : 'secondary'}
                >
                    Network
                </Button>
                <Button
                    onClick={onToggleRender}
                    variant={renderActive ? 'primary' : 'secondary'}
                >
                    Render
                </Button>
                <Button
                    onClick={onToggleHitboxes}
                    variant={hitboxesActive ? 'primary' : 'secondary'}
                >
                    Hitboxes
                </Button>
                <Button
                    onClick={onToggleInterpolation}
                    variant={interpolationActive ? 'primary' : 'secondary'}
                >
                    Interpolation
                </Button>
            </div>
        </div>
    );
}
