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
                    effect,
                    entities
                };

                switch (effect.effectId) {
                    case EffectType.HEAL: return <HealEffect key={effect.id} {...commonProps} />;
                    case EffectType.MAGIC: return <MagicEffect key={effect.id} {...commonProps} />;
                    case EffectType.POISON: return <PoisonEffect key={effect.id} {...commonProps} />;
                    case EffectType.SHIELD: return <ShieldEffect key={effect.id} {...commonProps} />;
                    case EffectType.CROSSBOW_BOLT: return <CrossbowBoltEffect key={effect.id} {...commonProps} />;
                    case EffectType.MELEE_HIT: return <MeleeHitEffect key={effect.id} {...commonProps} />;
                    case EffectType.ARROW: return <ArrowEffect key={effect.id} {...commonProps} />;
                    case EffectType.EXPLOSION: return <ExplosionEffect key={effect.id} {...commonProps} />;
                    case EffectType.MAGIC_HIT: return <MagicEffect key={effect.id} {...commonProps} />;
                    default: return null;
                }
            })}
        </group>
    );
}
