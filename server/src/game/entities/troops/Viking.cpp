#include "game/entities/troops/Viking.hpp"
#include "game/core/Game.hpp"

Viking::Viking(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Viking.glb", TroopType::VIKING,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Viking::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& cb, std::vector<int>& outAnimIds) {
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, RANGE * 3.0f, allies, enemies);

    if (enemies.empty()) return false;

    // Cible l'ennemi le plus proche
    Troop* target = enemies[0]; 
    float dx = target->getPosition().x - state.x;
    float dz = target->getPosition().z - state.z;
    float distSq = dx * dx + dz * dz;

    if (distSq <= RANGE * RANGE) {
        // En portée d'attaque
        outAnimIds.push_back(ANIM_STANDING_MELEE_COMBO_ATTACK_V2_VIKING);
        return true;
    } else {
        // Trop loin, on se rapproche (optionnel ici car géré par le mouvement, 
        // mais on peut forcer une approche plus agressive)
    }

    return false;
}
