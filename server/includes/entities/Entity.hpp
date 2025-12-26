#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include <functional>
#include "../net/Message.hpp"

class Entity {
public:
    // callback appelé quand l'entité change d'état
    using UpdateCallback = std::function<void(Entity*)>;

    Entity(int id, EntityType type, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    EntityState getState() const { return state; }
    
    int getId() const { return state.id; }
    EntityType getType() const { return state.type; }
    
    // définit le callback de mise à jour (appelé par Game)
    void setUpdateCallback(UpdateCallback callback) { onUpdate = callback; }
    
    // appelée par le timer global (override dans les sous-classes)
    virtual void onTick() {}
    
    // setters avec broadcast automatique
    void setPosition(float x, float y, float z);
    void setRotation(float rotX, float rotY, float rotZ);
    void setScale(float scale);
    void setAnimId(int animId);

protected:
    EntityState state;
    UpdateCallback onUpdate;
};

#endif

