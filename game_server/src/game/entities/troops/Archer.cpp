#include "game/entities/troops/Archer.hpp"
#include "game/core/Game.hpp"
#include <cmath>

Archer::Archer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Archer.glb", TroopType::ARCHER,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Archer::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& cb, std::vector<int>& outAnimIds) {
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, hitRadius(), allies, enemies);

    if (enemies.empty()) {
        return false;
    }

    Troop* target = nullptr;
    const float hr = hitRadius();
    float minDistSq = hr * hr + 1.0f;
    for (Troop* e : enemies) {
        if (!e->isAlive()) continue;
        float dx = e->getState().x - state.x;
        float dz = e->getState().z - state.z;
        float distSq = dx * dx + dz * dz;
        if (distSq < minDistSq) {
            minDistSq = distSq;
            target = e;
        }
    }

        if (target) {
            float dx = target->getState().x - state.x;
            float dz = target->getState().z - state.z;
            setRotation(0.0f, std::atan2(dx, dz), 0.0f);

            int finalDamage = static_cast<int>(getDamage() * getDamageMultiplier());
            target->setHp(target->getHp() - finalDamage);

            // Effet de projectile de flèche : de l'archer vers la cible
            game.spawnWorldEffect(static_cast<int>(EffectType::ARROW), target->getId(), state.x, state.y + 1.2f, state.z, 0.5f);

            if (cb.onHpChanged) cb.onHpChanged(target);
            if (!target->isAlive()) {
                if (cb.onKilled) cb.onKilled(target);
            }

            outAnimIds.push_back(ANIM_TIR);
            return true;
        }

    return false;
}
