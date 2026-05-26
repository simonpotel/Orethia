#include "game/entities/troops/Healer.hpp"
#include "game/core/Game.hpp"
#include <cmath>
#include <iostream>

Healer::Healer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Healer.glb", TroopType::HEALER,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Healer::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& cb, std::vector<int>& outAnimIds) {
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, hitRadius(), allies, enemies);

    if (allies.empty()) {
        return false;
    }

    Troop* target = nullptr;
    float minHpRatio = 1.01f;
    for (Troop* a : allies) {
        if (!a->isAlive() || a == this) continue;
        float hpRatio = static_cast<float>(a->getHp()) / a->getMaxHp();
        if (hpRatio < minHpRatio && hpRatio < 1.0f) {
            minHpRatio = hpRatio;
            target = a;
        }
    }

        if (target) {
            float dx = target->getState().x - state.x;
            float dz = target->getState().z - state.z;
            setRotation(0.0f, std::atan2(dx, dz), 0.0f);

            int healAmt = static_cast<int>(getDamage() * getDamageMultiplier());
            target->setHp(target->getHp() + healAmt);

            // Effet de soin sur la cible
            game.spawnWorldEffect(static_cast<int>(EffectType::HEAL), target->getId(), target->getState().x, target->getState().y, target->getState().z, 1.5f);

            if (cb.onHpChanged) cb.onHpChanged(target);
            outAnimIds.push_back(ANIM_HEAL);
            return true;
        }

    return false;
}
