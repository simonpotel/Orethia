#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include "../net/Message.hpp"

class Entity {
public:
    Entity(int id, EntityType type, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    EntityState getState() const { return state; }
    
    int getId() const { return state.id; }
    EntityType getType() const { return state.type; }

protected:
    EntityState state;
};

#endif
