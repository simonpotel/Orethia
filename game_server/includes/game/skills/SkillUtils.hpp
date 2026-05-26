#ifndef SKILL_UTILS_HPP
#define SKILL_UTILS_HPP

#include "game/core/Game.hpp"
#include "net/Message.hpp"

#include <set>

namespace skill_utils {

constexpr int MAX_VISUAL_EFFECTS_PER_CAST = 32;

class EffectBudget {
public:
    bool spawn(Game& game, EffectType effect, const Troop& troop, float duration) {
        if (used_ >= MAX_VISUAL_EFFECTS_PER_CAST) return false;
        const EntityState state = troop.getState();
        game.spawnWorldEffect(static_cast<int>(effect), troop.getId(), state.x, state.y, state.z, duration);
        ++used_;
        return true;
    }

private:
    int used_ = 0;
};

template <typename Fn>
bool forEachSelectedOwnedTroop(Game& game, int playerId, int troopType, const std::set<int>& selectedTroopIds, Fn fn) {
    bool applied = false;
    if (selectedTroopIds.empty()) return false;
    for (int troopId : selectedTroopIds) {
        const auto it = game.getEntities().find(troopId);
        if (it == game.getEntities().end()) continue;
        Troop* troop = dynamic_cast<Troop*>(it->second.get());
        if (!troop || !troop->isAlive()) continue;
        if (troop->getOwnerId() != playerId) continue;
        if (static_cast<int>(troop->getTroopType()) != troopType) continue;
        fn(*troop);
        applied = true;
    }
    return applied;
}

template <typename Fn>
bool forEachNearbyAlly(Game& game, Troop& source, float radius, Fn fn) {
    std::vector<Troop*> allies;
    std::vector<Troop*> enemies;
    bool applied = false;
    game.queryNearbyTroops(source, radius, allies, enemies);
    for (Troop* ally : allies) {
        if (!ally || !ally->isAlive()) continue;
        fn(*ally);
        applied = true;
    }
    return applied;
}

inline bool healTroop(Game& game, Troop& troop, int amount) {
    const int before = troop.getHp();
    troop.setHp(before + amount);
    if (troop.getHp() == before) return false;
    game.broadcastTroopStatUpdate(troop.getId(), 1, static_cast<float>(troop.getHp()));
    return true;
}

}

#endif
