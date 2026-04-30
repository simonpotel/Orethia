import { Button } from '@/components/ui/Button';
import { game } from '@/store/gameStore';
import { useGameState } from '@/hooks/useGameState';
import { xrStore as store } from '@/store/xrStore';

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
    const isExpanded = useGameState(s => s.debugExpanded);

    const handleToggleAR = () => {
        game.toggleAr(true);
        store.enterAR();
    };

    return (
        <div 
            className={`fixed top-0 left-0 h-8 bg-[#1a1c21]/80 backdrop-blur-md flex items-center px-3 z-[100] border-b border-[#353942] transition-all duration-300 rounded-br-lg overflow-hidden ${isExpanded ? 'w-auto' : 'w-16'}`}
        >
            <div className="flex items-center gap-2 whitespace-nowrap">
                <span 
                    className="text-xs font-bold text-slate-500 mr-2 uppercase tracking-widest flex items-center gap-2 cursor-pointer hover:text-white transition-colors"
                    onClick={() => game.toggleDebugExpansion()}
                >
                    DEBUG
                </span>

                {isExpanded && (
                    <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-200">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] mr-2 ${import.meta.env.DEV ? 'bg-amber-500/20 text-amber-500' : 'bg-green-500/20 text-green-500'}`}>
                            {import.meta.env.DEV ? 'DEV' : 'PROD'}
                        </span>
                        <Button
                            onClick={onToggleNetwork}
                            variant="simple"
                            size="sm"
                            className={networkActive ? 'border-[#cba85d]/60 text-[#f5d76e]' : ''}
                        >
                            Network
                        </Button>
                        <Button
                            onClick={onToggleRender}
                            variant="simple"
                            size="sm"
                            className={renderActive ? 'border-[#cba85d]/60 text-[#f5d76e]' : ''}
                        >
                            Render
                        </Button>
                        <Button
                            onClick={onToggleHitboxes}
                            variant="simple"
                            size="sm"
                            className={hitboxesActive ? 'border-[#cba85d]/60 text-[#f5d76e]' : ''}
                        >
                            Hitboxes
                        </Button>
                        <Button
                            onClick={onToggleInterpolation}
                            variant="simple"
                            size="sm"
                            className={interpolationActive ? 'border-[#cba85d]/60 text-[#f5d76e]' : ''}
                        >
                            Interpolation
                        </Button>
                        <Button
                            onClick={handleToggleAR}
                            variant="simple"
                            size="sm"
                            className="ml-2 border-red-900/50 text-red-300 hover:border-red-500/60 hover:text-red-200"
                        >
                            AR
                        </Button>
                        <Button 
                            onClick={() => game.toggleDebugExpansion(false)}
                            variant="simple"
                            size="sm"
                            className="ml-2 min-h-0 px-2 py-1 text-slate-500 hover:text-white"
                        >
                            ✕
                        </Button>
                    </div>
                )}
                
                {!isExpanded && (
                    <Button 
                        onClick={() => game.toggleDebugExpansion(true)}
                        variant="simple"
                        size="sm"
                        className="min-h-0 px-2 py-1 text-slate-500 hover:text-white"
                    >
                        [+]
                    </Button>
                )}
            </div>
        </div>
    );
}
