import { EffectType } from '@/network/client/messageTypes';
import { HealEffect } from '../game/effects/HealEffect';
import { MagicEffect } from '../game/effects/MagicEffect';
import { PoisonEffect } from '../game/effects/PoisonEffect';
import { ShieldEffect } from '../game/effects/ShieldEffect';
import { CrossbowBoltEffect } from '../game/effects/CrossbowBoltEffect';
import { MeleeHitEffect } from '../game/effects/MeleeHitEffect';
import { ArrowEffect } from '../game/effects/ArrowEffect';
import { ExplosionEffect } from '../game/effects/ExplosionEffect';
import { useGameState } from '@/hooks/useGameState';

export function EffectOverlay() {
    const effects = useGameState(s => s.effects);
    const entities = useGameState(s => s.entities);
    
    return (
        <group>
            {Array.from(effects.values()).map(effect => {
                const commonProps = {
                    key: effect.id,
                    effect,
                    entities
                };

                switch (effect.effectId) {
                    case EffectType.HEAL: return <HealEffect {...commonProps} />;
                    case EffectType.MAGIC: return <MagicEffect {...commonProps} />;
                    case EffectType.POISON: return <PoisonEffect {...commonProps} />;
                    case EffectType.SHIELD: return <ShieldEffect {...commonProps} />;
                    case EffectType.CROSSBOW_BOLT: return <CrossbowBoltEffect {...commonProps} />;
                    case EffectType.MELEE_HIT: return <MeleeHitEffect {...commonProps} />;
                    case EffectType.ARROW: return <ArrowEffect {...commonProps} />;
                    case EffectType.EXPLOSION: return <ExplosionEffect {...commonProps} />;
                    case EffectType.MAGIC_HIT: return <MagicEffect {...commonProps} />;
                    default: return null;
                }
            })}
        </group>
    );
}
