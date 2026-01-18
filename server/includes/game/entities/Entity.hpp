#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include <functional>
#include "net/Message.hpp"

// entité de base du jeu (arbre, rocher, animal, personnage, etc.)
class Entity {
public:
    using Callback = std::function<void(Entity*)>;

    Entity(int id, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    EntityState getState() const { return state; }
    int getId() const { return state.id; }
    
    // setters de callbacks
    void setOnMove(Callback cb) { onMove = cb; }
    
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

    void moveTo(float destX, float destZ, float speed, int moveAnimId, int finalAnimId);

protected:
    EntityState state;
    Callback onMove;

    bool hasArrived() const;
    void stopMovement();
};

#endif
