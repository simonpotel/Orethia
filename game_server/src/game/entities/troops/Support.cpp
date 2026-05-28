#include "game/entities/troops/Support.hpp"
#include "game/core/Game.hpp"
#include <cmath>

Support::Support(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Support.glb", TroopType::SUPPORT,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Support::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& /*cb*/, std::vector<int>& outAnimIds) {
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, hitRadius(), allies, enemies);

    // throttle quand rien à faire: évite de scanner toutes les troupes à 60Hz
    constexpr float kIdleRecheckSeconds = 0.5f;

    // ne buff que pendant un combat: sans ennemi à portée, pas de raison de
    // dépenser une animation/effet réseau
    if (allies.empty() || enemies.empty()) {
        setAttackCooldown(kIdleRecheckSeconds);
        return false;
    }

    // cible le plus proche allié qui n'a PAS déjà un buff actif
    // (sinon on réécrit le buff à 60Hz et l'effet MAGIC_HIT spamme)
    constexpr float kMinBuffRefreshThreshold = 1.0f; // re-buff si <1s restant
    Troop* target = nullptr;
    const float hr = hitRadius();
    float minDistSq = hr * hr + 1.0f;
    for (Troop* a : allies) {
        if (!a->isAlive() || a == this) continue;
        if (a->buffTimeRemaining > kMinBuffRefreshThreshold) continue;
        float dx = a->getState().x - state.x;
        float dz = a->getState().z - state.z;
        float distSq = dx * dx + dz * dz;
        if (distSq < minDistSq) {
            minDistSq = distSq;
            target = a;
        }
    }

    if (!target) {
        setAttackCooldown(kIdleRecheckSeconds);
        return false;
    }

    float dx = target->getState().x - state.x;
    float dz = target->getState().z - state.z;
    setRotation(0.0f, std::atan2(dx, dz), 0.0f);

    target->applyBuff(1.2f, 1.2f, 5.0f);

    game.spawnWorldEffect(static_cast<int>(EffectType::MAGIC_HIT), target->getId(), target->getState().x, target->getState().y, target->getState().z, 1.0f);

    outAnimIds.push_back(ANIM_ATTAQUE_1);
    return true;
}
