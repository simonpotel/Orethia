#ifndef COLLISION_ENGINE_HPP
#define COLLISION_ENGINE_HPP

#include "game/entities/Entity.hpp"
#include <map>
#include <memory>

class CollisionEngine {
public:
    void update(std::map<int, std::unique_ptr<Entity>>& entities);
};

#endif
