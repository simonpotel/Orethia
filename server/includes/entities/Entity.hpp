#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include <functional>
#include "../net/Message.hpp"

class Entity {
public:
    using Callback = std::function<void(Entity*)>;

    Entity(int id, EntityType type, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    EntityState getState() const { return state; }
    int getId() const { return state.id; }
    EntityType getType() const { return state.type; }
    
    // setters de callbacks
    void setPositionCallback(Callback cb) { onPositionChange = cb; }
    void setRotationCallback(Callback cb) { onRotationChange = cb; }
    void setScaleCallback(Callback cb) { onScaleChange = cb; }
    void setAnimCallback(Callback cb) { onAnimChange = cb; }
    void setMoveCallback(Callback cb) { onMoveChange = cb; }
    
    // tick de la boucle de jeu
    virtual void onTick(float dt);
    
    // setters avec broadcast automatique
    void setPosition(float x, float y, float z);
    void setRotation(float rotX, float rotY, float rotZ);
    void setScale(float scale);
    void setAnimId(int animId);
    void setMove(float destX, float destY, float destZ, 
                 float velX, float velY, float velZ, 
                 int moveAnimId, int finalAnimId);

protected:
    EntityState state;
    Callback onPositionChange;
    Callback onRotationChange;
    Callback onScaleChange;
    Callback onAnimChange;
    Callback onMoveChange;
};

#endif
