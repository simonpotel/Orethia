import { Window } from './Window';
import { useThree } from './Context_Three';

interface ThreeDebugProps {
    onClose?: () => void;
}

export function Panel_Three({ onClose }: ThreeDebugProps = {}) {
    const { stats } = useThree();

    return (
        <Window
            title="Three.js Rendering"
            onClose={onClose}
            initialPosition={{ top: 50, left: 320 }}
            width="w-64"
            variant="green"
        >
            <div className="space-y-3 p-1">
                {/* statistiques de rendu */}
                <div className="grid grid-cols-2 gap-2 text-[10px] border border-[#70c283]/50 bg-black/20 p-2">
                    <div>
                        <div className="uppercase opacity-40 text-[9px]">Models Loaded</div>
                        <div className="font-bold text-[#70c283] text-lg">
                            {stats.modelsLoaded}
                        </div>
                    </div>
                    <div>
                        <div className="uppercase opacity-40 text-[9px]">Total Instances</div>
                        <div className="font-bold text-white text-lg">
                            {stats.totalInstances.toLocaleString()}
                        </div>
                    </div>
                </div>

                {/* informations supplémentaires */}
                <div className="text-[10px] text-zinc-500 italic leading-tight border-t border-zinc-800 pt-2">
                    <div className="flex justify-between">
                        <span>GPU Instancing:</span>
                        <span className="text-[#70c283]">Active</span>
                    </div>
                    <div className="flex justify-between mt-1">
                        <span>Draw Calls:</span>
                        <span className="text-white">~{stats.modelsLoaded * 2}</span>
                    </div>
                </div>
            </div>
        </Window>
    );
}
