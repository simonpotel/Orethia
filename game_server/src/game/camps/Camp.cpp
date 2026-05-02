#include "game/camps/Camp.hpp"
#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/TroopGroup.hpp"

Camp::Camp(Game& game, const std::string& name, float x, float y, float z) 
    : game(game), name(name), campId(0), x(x), y(y), z(z) {
}

bool Camp::removeEntity(Entity* entity) {
    auto it = std::find(staticEntities.begin(), staticEntities.end(), entity);
    if (it != staticEntities.end()) {
        game.removeEntity(entity);
        staticEntities.erase(it);
        return true;
    }
    return false;
}

bool Camp::removeEntityById(int id) {
    auto it = std::find_if(staticEntities.begin(), staticEntities.end(), [id](Entity* e) { return e->getId() == id; });
    if (it != staticEntities.end()) {
        game.removeEntity(*it);
        staticEntities.erase(it);
        return true;
    }
    return false;
}

Entity* Camp::findEntityById(int id) {
    auto it = std::find_if(staticEntities.begin(), staticEntities.end(), [id](Entity* e) { return e->getId() == id; });
    return it != staticEntities.end() ? *it : nullptr;
}

void Camp::attachGroup(TroopGroup* group) {
    if (!group) return;
    auto it = std::find(groups.begin(), groups.end(), group);
    if (it == groups.end()) groups.push_back(group);
}

bool Camp::hasGarrison() const {
    // un camp neutre n'a pas besoin de garnison
    if (ownerId == 0) return true;
    // parcourt les groupes attachés et s'arrête dès qu'une troupe valide est trouvée
    for (const TroopGroup* group : groups) {
        if (!group || group->ownerId != ownerId) continue;
        for (const Troop* t : group->troops) {
            if (t && t->isAlive() && t->getOwnerId() == ownerId) return true;
        }
    }
    return false;
}

bool Camp::detachGroup(TroopGroup* group) {
    auto it = std::find(groups.begin(), groups.end(), group);
    if (it != groups.end()) {
        groups.erase(it);
        return true;
    }
    return false;
}
