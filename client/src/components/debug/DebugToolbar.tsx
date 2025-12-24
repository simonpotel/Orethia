interface ToolbarButtonProps {
    label: string;
    isActive: boolean;
    onClick: () => void;
    color?: 'emerald' | 'cyan';
}

// bouton de la toolbar
function ToolbarButton({ label, isActive, onClick, color = 'emerald' }: ToolbarButtonProps) {
    const activeClass = color === 'cyan'
        ? 'bg-cyan-600 text-white'
        : 'bg-emerald-600 text-white';

    return (
        <button
            onClick={onClick}
            className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors rounded-sm ${isActive
                    ? activeClass
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
        >
            {label}
        </button>
    );
}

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
        <div className="fixed top-0 left-0 w-full h-8 bg-zinc-950/90 backdrop-blur-sm flex items-center px-4 z-[100] border-b border-zinc-800">
            <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-zinc-500 mr-3 uppercase tracking-widest">Debug</span>
                <ToolbarButton
                    label="Network"
                    isActive={networkActive}
                    onClick={onToggleNetwork}
                    color="emerald"
                />
                <ToolbarButton
                    label="Render"
                    isActive={renderActive}
                    onClick={onToggleRender}
                    color="cyan"
                />
            </div>
        </div>
    );
}
