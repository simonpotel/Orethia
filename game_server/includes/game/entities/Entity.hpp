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
    void setOnAnimChange(Callback cb) { onAnimChange = cb; }
    
    using EffectCallback = std::function<void(int entityId, int effectId, float x, float y, float z, float duration)>;
    void setEffectCallback(EffectCallback cb) { effectCallback = cb; }

    // déclenche un effet visuel sur ou autour de l'entité
    void triggerEffect(int effectId, float duration = 1.0f);
    
    // tick de la boucle de jeu
    virtual void onTick(float dt);
    
    // setters avec broadcast automatique
    void setPosition(float x, float y, float z);
    void setRotation(float rotX, float rotY, float rotZ);
    void setScale(float scale);
    void setAnimId(int animId);
    void setCollision(bool enabled) { state.collision = enabled; }
    void setBoundingBox(float halfX, float halfY, float halfZ) { state.bbHalfX = halfX; state.bbHalfY = halfY; state.bbHalfZ = halfZ; }
    void setMove(float destX, float destY, float destZ,
                 float velX, float velY, float velZ, 
                 int moveAnimId, int finalAnimId);

    void moveTo(float destX, float destZ, float speed, int moveAnimId, int finalAnimId);

    /// arrête la vélocité et aligne dest sur la position (ex: après correction hors-eau)
    void freezeAt(float x, float y, float z);

protected:
    EntityState state;
    Callback onMove;
    Callback onAnimChange;
    EffectCallback effectCallback;

    bool hasArrived() const;
    void stopMovement();
};

#endif
