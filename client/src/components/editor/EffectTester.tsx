import { useState } from 'react';
import { game } from '@/store/gameStore';
import { EffectType } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';

const EFFECTS = [
    { id: EffectType.HEAL, name: 'Heal' },
    { id: EffectType.MAGIC, name: 'Magic' },
    { id: EffectType.POISON, name: 'Poison' },
    { id: EffectType.SHIELD, name: 'Shield' },
];

export function EffectTester({ selectedEntityId }: { selectedEntityId: number | null }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const handleTrigger = (effectId: number) => {
        if (selectedEntityId !== null) {
            game.triggerEffect(effectId, selectedEntityId);
        } else {
            game.triggerEffect(effectId, -1, 0, 0, 0);
        }
    };

    return (
        <div className="absolute top-4 left-4 z-50 bg-black/80 border border-white/10 p-2 rounded-lg flex flex-col gap-2 backdrop-blur-md transition-all duration-300">
            <div 
                className="text-[10px] uppercase tracking-widest text-white/50 flex items-center justify-between gap-4 cursor-pointer select-none"
                onClick={() => setIsCollapsed(!isCollapsed)}
            >
                <span>Effects Debug {selectedEntityId !== null ? `(#${selectedEntityId})` : ''}</span>
                <span className="text-[8px] opacity-50">{isCollapsed ? '▼' : '▲'}</span>
            </div>
            
            {!isCollapsed && (
                <div className="grid grid-cols-1 gap-1 mt-1">
                    {EFFECTS.map(eff => (
                        <Button
                            key={eff.id}
                            onClick={() => handleTrigger(eff.id)}
                            className="px-3 py-1.5 text-[11px] bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-all text-left flex items-center gap-3 active:scale-95 shadow-none min-h-0 h-auto"
                        >
                            {eff.name}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    );
}
