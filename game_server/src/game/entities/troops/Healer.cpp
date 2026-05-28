#include "game/entities/troops/Healer.hpp"
#include "game/core/Game.hpp"
#include <algorithm>
#include <cmath>
#include <iostream>

Healer::Healer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Healer.glb", TroopType::HEALER,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Healer::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& cb, std::vector<int>& outAnimIds) {
    // soigne les alliés blessés à portée (présence d'ennemis non requise)
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, hitRadius(), allies, enemies);

    if (allies.empty()) return false;

    // selectionne l'allié blessé avec le plus petit ratio HP
    Troop* target = nullptr;
    float minHpRatio = 1.0f;
    for (Troop* a : allies) {
        if (!a->isAlive() || a == this) continue;
        const int hp = a->getHp();
        const int maxHp = a->getMaxHp();
        if (maxHp <= 0 || hp >= maxHp) continue;
        const float ratio = static_cast<float>(hp) / static_cast<float>(maxHp);
        if (ratio < minHpRatio) {
            minHpRatio = ratio;
            target = a;
        }
    }

    if (!target) return false;

    // garantit que le heal apporte au moins 1 HP, peu importe le damageMultiplier
    const int missingHp = target->getMaxHp() - target->getHp();
    int healAmt = static_cast<int>(getDamage() * getDamageMultiplier());
    if (healAmt < 1) healAmt = 1;
    const int actualHeal = std::min(healAmt, missingHp);
    if (actualHeal <= 0) return false;

    float dx = target->getState().x - state.x;
    float dz = target->getState().z - state.z;
    setRotation(0.0f, std::atan2(dx, dz), 0.0f);

    target->setHp(target->getHp() + actualHeal);

    game.spawnWorldEffect(static_cast<int>(EffectType::HEAL), target->getId(), target->getState().x, target->getState().y, target->getState().z, 1.5f);

    if (cb.onHpChanged) cb.onHpChanged(target);
    outAnimIds.push_back(ANIM_HEAL);
    return true;
}
