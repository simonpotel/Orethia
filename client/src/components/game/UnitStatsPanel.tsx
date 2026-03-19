import type { TroopState } from '@/network/client/messageTypes';
import { TROOP_INFO } from '@/network/client/messageTypes';

interface UnitStatsPanelProps {
    troop: TroopState;
    onClose: () => void;
}

export function UnitStatsPanel({ troop, onClose }: UnitStatsPanelProps) {
    const info = TROOP_INFO[troop.troopType as keyof typeof TROOP_INFO] || { name: 'Guerrier', color: '#dfbe73' };

    return (
        <div className="w-80 bg-black/60 backdrop-blur-xl border border-[#dfbe73]/30 rounded-2xl shadow-[0_0_30px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-left-5 duration-300 pointer-events-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-3 border-b border-[#dfbe73]/20 bg-gradient-to-r from-[#dfbe73]/10 to-transparent rounded-t-2xl">
                <div className="flex items-center gap-3">
                    <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#dfbe73]/30 shadow-[0_0_10px_rgba(223,190,115,0.2)]"
                        style={{ backgroundColor: info.color + '22' }}
                    >
                        <span className="text-lg">⚔️</span>
                    </div>
                    <div>
                        <h3 className="text-white font-cinzel font-bold tracking-widest uppercase text-[10px]">{info.name}</h3>
                        <p className="text-[#dfbe73]/60 text-[7px] font-bold uppercase tracking-[0.2em]">Régiment #{troop.id}</p>
                    </div>
                </div>
                <button 
                    onClick={onClose}
                    className="p-1 text-[#dfbe73]/60 hover:text-[#dfbe73] transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Stats Grid */}
            <div className="p-3 grid grid-cols-2 gap-2">
                <StatCard label="Santé" value={`${troop.hp}/${troop.maxHp}`} icon="❤️" color="#ef4444" />
                <StatCard label="Dégâts" value={troop.damage} icon="🏹" color="#fbbf24" />
                <StatCard label="Vitesse" value={troop.walkSpeed} icon="👣" color="#60a5fa" />
                <StatCard label="Célérité" value={troop.hitSpeed} icon="⏲️" color="#34d399" />
                <StatCard label="Portée" value={troop.range} icon="🎯" color="#a78bfa" />
                <StatCard label="Prix" value={troop.price} icon="💰" color="#dfbe73" />
            </div>
        </div>
    );
}

function StatCard({ label, value, icon, color }: { label: string, value: string | number, icon: string, color: string }) {
    return (
        <div className="bg-black/30 border border-[#dfbe73]/10 p-2 rounded-xl flex flex-col gap-0.5 transition-all hover:bg-black/50 hover:border-[#dfbe73]/30">
            <div className="flex items-center justify-between">
                <span className="text-[7px] font-bold text-[#a8a192] uppercase tracking-widest">{label}</span>
                <span className="text-[10px]" style={{ color }}>{icon}</span>
            </div>
            <div className="text-white font-cinzel font-bold text-xs tracking-widest">{value}</div>
        </div>
    );
}
