#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include "../net/Message.hpp"

class Entity {
public:
    static std::unique_ptr<Entity> create(int id, EntityType type, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId);

    Entity() = default;
    Entity(int id, EntityType type, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    virtual EntityState getState() const;

protected:
    EntityState state;
};

#endif
