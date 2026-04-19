import { Html } from '@react-three/drei';
import { ui } from './theme';
export function Loader() {
    return (
        <Html center>
            <div className={`${ui.panel} px-8 py-4 flex flex-col items-center gap-4 min-w-[200px] shadow-2xl`}>
                <div className="relative">
                    <div className="w-8 h-8 rounded-full border-2 border-[#e89a42]/20 border-t-[#e89a42] animate-spin" />
                    <div className="absolute inset-0 bg-[#e89a42] rounded-full blur-xl opacity-20 animate-pulse" />
                </div>
                <div className={`${ui.label} text-[11px] animate-pulse`}>
                    ESTABLISHING CONNECTION
                </div>
            </div>
        </Html>
    );
}
