#include "game/entities/Camp.hpp"

Camp::Camp(const std::string& name, float x, float y, float z) 
    : name(name), campId(0), x(x), y(y), z(z) {
}

void Camp::addEntity(Entity* entity) {
    entities.push_back(entity);
}

bool Camp::removeEntity(Entity* entity) {
    auto it = std::find(entities.begin(), entities.end(), entity);
    if (it != entities.end()) {
        if (entityRemover) entityRemover(entity);
        entities.erase(it);
        return true;
    }
    return false;
}

bool Camp::removeEntityById(int id) {
    auto it = std::find_if(entities.begin(), entities.end(), [id](Entity* e) { return e->getId() == id; });
    if (it != entities.end()) {
        if (entityRemover) entityRemover(*it);
        entities.erase(it);
        return true;
    }
    return false;
}

Entity* Camp::findEntityById(int id) {
    auto it = std::find_if(entities.begin(), entities.end(), [id](Entity* e) { return e->getId() == id; });
    return it != entities.end() ? *it : nullptr;
}
