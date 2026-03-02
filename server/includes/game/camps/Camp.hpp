#ifndef CAMP_HPP
#define CAMP_HPP

#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include "game/entities/Entity.hpp"

// camp = point stratégique avec des entités (feu, tentes, etc.)
// entitées statiques et entitées dynamiques (animaux, personnages, etc.)
class Camp {
public:
    using EntityRemover = std::function<void(Entity*)>;

    Camp(const std::string& name, float x, float y, float z);
    virtual ~Camp() = default;

    // propriétés du camp
    int getCampId() const { return campId; }
    void setCampId(int id) { campId = id; }
    const std::vector<Entity*>& getEntities() const { return entities; }
    
    // propriétaire du camp (joueur)
    void setOwnerId(int id) { ownerId = id; }
    int getOwnerId() const { return ownerId; }
    
    float getX() const { return x; }
    float getY() const { return y; }
    float getZ() const { return z; }

    void setEntityRemover(EntityRemover remover) { entityRemover = remover; }
    
    // ajoute une entité au camp
    void addEntity(Entity* entity) { entities.push_back(entity); }
    
    // retire des entités du camp
    bool removeEntity(Entity* entity);
    bool removeEntityById(int id);
    Entity* findEntityById(int id);

    virtual void onInteract(int actionType, int troopType = 0) {}
    
    using TroopSpawner = std::function<Entity*(float x, float y, float z, int troopType)>;
    void setTroopSpawner(TroopSpawner spawner) { troopSpawner = spawner; }

protected:
    std::string name;
    int campId;
    float x, y, z;
    std::vector<Entity*> entities;
    EntityRemover entityRemover;
    int ownerId = 0; // 0 = no owner
    TroopSpawner troopSpawner;
};

#endif
