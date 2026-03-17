#ifndef ENTITY_HPP
#define ENTITY_HPP

#include <memory>
#include <string>
#include <functional>
#include "net/Message.hpp"
#include "game/core/Hitbox.hpp"
#include <vector>

// entité de base du jeu (arbre, rocher, animal, personnage, etc.)
class Entity {
public:
    using Callback = std::function<void(Entity*)>;

    Entity(int id, float x, float y, float z, 
           float rotX, float rotY, float rotZ, float scale, 
           int animId, const std::string& modelPath);
    virtual ~Entity() = default;

    virtual void takeDamage(int damage) { (void)damage; }

    EntityState getState() const { return state; }
    int getId() const { return state.id; }
    
    // setters de callbacks
    void setOnMove(Callback cb) { onMove = cb; }
    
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
    void setBoundingBox(float halfX, float halfZ) { state.bbHalfX = halfX; state.bbHalfZ = halfZ; }
    void setMove(float destX, float destY, float destZ,
                 float velX, float velY, float velZ, 
                 int moveAnimId, int finalAnimId);

    void moveTo(float destX, float destZ, float speed, int moveAnimId, int finalAnimId);

    // Hitbox / Hurtbox management
    void addHurtbox(const Collision::Hurtbox& hurtbox) { hurtboxes.push_back(hurtbox); }
    void addHitbox(const Collision::Hitbox& hitbox) { hitboxes.push_back(hitbox); }
    void clearHitboxes() { hitboxes.clear(); }
    void clearHurtboxes() { hurtboxes.clear(); }
    
    std::vector<Collision::Hurtbox>& getHurtboxes() { return hurtboxes; }
    std::vector<Collision::Hitbox>& getHitboxes() { return hitboxes; }
    
    Vector3 getPosition() const { return {state.x, state.y, state.z}; }

protected:
    EntityState state;
    Callback onMove;
    EffectCallback effectCallback;

    std::vector<Collision::Hurtbox> hurtboxes;
    std::vector<Collision::Hitbox> hitboxes;

    bool hasArrived() const;
    void stopMovement();
};

#endif
