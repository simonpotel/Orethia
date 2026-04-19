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
                        <Button
                            onClick={handleToggleAR}
                            variant="danger"
                            className="ml-2 !px-2 !py-1 h-6"
                        >
                            AR
                        </Button>
                        <Button 
                            onClick={() => game.toggleDebugExpansion(false)}
                            className="ml-2 text-slate-500 hover:text-white text-xs p-1 bg-transparent border-none shadow-none min-w-0 h-auto"
                        >
                            ✕
                        </Button>
                    </div>
                )}
                
                {!isExpanded && (
                    <Button 
                        onClick={() => game.toggleDebugExpansion(true)}
                        className="text-[10px] text-slate-500 hover:text-white bg-transparent border-none shadow-none min-w-0 h-auto"
                    >
                        [+]
                    </Button>
                )}
            </div>
        </div>
    );
}
