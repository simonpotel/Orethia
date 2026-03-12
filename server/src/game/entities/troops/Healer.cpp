#include "game/entities/troops/Healer.hpp"

Healer::Healer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Healer.glb", TroopType::HEALER,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
}

void Healer::onTick(float dt) {
    Troop::onTick(dt);
    
    lastEffectTime += dt;
    if (lastEffectTime >= EFFECT_COOLDOWN) {
        lastEffectTime = 0.0f;
        
        // si une troupe de soin est présente, on déclenche l'effet visuel de soin
        triggerEffect((int)EffectType::HEAL, 1.0f);
    }
}
