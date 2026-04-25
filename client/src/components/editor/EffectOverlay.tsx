import { EffectType } from '@/network/client/messageTypes';
import { HealEffect } from '../game/effects/HealEffect';
import { MagicEffect } from '../game/effects/MagicEffect';
import { PoisonEffect } from '../game/effects/PoisonEffect';
import { ShieldEffect } from '../game/effects/ShieldEffect';
import { CrossbowBoltEffect } from '../game/effects/CrossbowBoltEffect';
import { useGameState } from '@/hooks/useGameState';

export function EffectOverlay() {
    const effects = useGameState(s => s.effects);
    const entities = useGameState(s => s.entities);
    
    return (
        <group>
            {Array.from(effects.values()).map(effect => {
                switch (effect.effectId) {
                    case EffectType.HEAL: return <HealEffect key={effect.id} effect={effect} entities={entities} />;
                    case EffectType.MAGIC: return <MagicEffect key={effect.id} effect={effect} entities={entities} />;
                    case EffectType.POISON: return <PoisonEffect key={effect.id} effect={effect} entities={entities} />;
                    case EffectType.SHIELD: return <ShieldEffect key={effect.id} effect={effect} entities={entities} />;
                    case EffectType.CROSSBOW_BOLT: return <CrossbowBoltEffect key={effect.id} effect={effect} entities={entities} />;
                    default: return null;
                }
            })}
        </group>
    );
}
