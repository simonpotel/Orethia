#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include <functional>
#include "../net/Message.hpp"

class Entity {
public:
    // callbacks granulaires appelés quand une propriété spécifique change
    using PositionCallback = std::function<void(Entity*)>;
    using RotationCallback = std::function<void(Entity*)>;
    using ScaleCallback = std::function<void(Entity*)>;
    using AnimCallback = std::function<void(Entity*)>;
    using MoveCallback = std::function<void(Entity*)>;

    Entity(int id, EntityType type, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    EntityState getState() const { return state; }
    
    int getId() const { return state.id; }
    EntityType getType() const { return state.type; }
    
    // définit les callbacks granulaires (appelés par Game)
    void setPositionCallback(PositionCallback cb) { onPositionChange = cb; }
    void setRotationCallback(RotationCallback cb) { onRotationChange = cb; }
    void setScaleCallback(ScaleCallback cb) { onScaleChange = cb; }
    void setAnimCallback(AnimCallback cb) { onAnimChange = cb; }
    void setMoveCallback(MoveCallback cb) { onMoveChange = cb; }
    
    // appelée par la boucle de jeu autoritaire
    virtual void onTick(float deltaTime);
    
    // setters avec broadcast automatique via callbacks granulaires
    void setPosition(float x, float y, float z);
    void setRotation(float rotX, float rotY, float rotZ);
    void setScale(float scale);
    void setAnimId(int animId);
    // définit une destination et vélocité pour le mouvement
    void setMove(float destX, float destY, float destZ, float velX, float velY, float velZ, int moveAnimId, int finalAnimId);

protected:
    EntityState state;
    PositionCallback onPositionChange;
    RotationCallback onRotationChange;
    ScaleCallback onScaleChange;
    AnimCallback onAnimChange;
    MoveCallback onMoveChange;
};

#endif

