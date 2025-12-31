#ifndef DOCK_HPP
#define DOCK_HPP

#include "../game/Entity.hpp"

class Dock : public Entity {
public:
    Dock(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Dock, x, y, z, rotX, rotY, rotZ, scale, animId, "Dock.glb") {}
};

#endif
