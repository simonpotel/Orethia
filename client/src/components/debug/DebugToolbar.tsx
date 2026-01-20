import { Button } from '@/components/ui/Button';

interface DebugToolbarProps {
    onToggleNetwork: () => void;
    networkActive: boolean;
    onToggleRender: () => void;
    renderActive: boolean;
}

// toolbar de debug en haut de l'écran
export function DebugToolbar({
    onToggleNetwork,
    networkActive,
    onToggleRender,
    renderActive
}: DebugToolbarProps) {
    return (
        <div className="fixed top-0 left-0 w-full h-8 bg-[#1a1c21] backdrop-blur-sm flex items-center px-3 z-[100] border-b border-[#353942]">
            <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 mr-3 uppercase tracking-widest">DEBUG</span>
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
            </div>
        </div>
    );
}

