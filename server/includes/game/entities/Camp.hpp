#ifndef CAMP_HPP
#define CAMP_HPP

#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include "game/Entity.hpp"

class Camp {
public:
    using EntityRemover = std::function<void(Entity*)>;

    Camp(const std::string& name, float x, float y, float z);
    virtual ~Camp() = default;

    const std::string& getName() const { return name; }
    int getCampId() const { return campId; }
    void setCampId(int id) { campId = id; }
    float getX() const { return x; }
    float getY() const { return y; }
    float getZ() const { return z; }
    const std::vector<Entity*>& getEntities() const { return entities; }
    
    void setOwnerId(int id) { ownerId = id; }
    int getOwnerId() const { return ownerId; }

    void setEntityRemover(EntityRemover remover) { entityRemover = remover; }

    void addEntity(Entity* entity);
    bool removeEntity(Entity* entity);
    bool removeEntityById(int id);
    Entity* findEntityById(int id);

protected:
    std::string name;
    int campId;
    float x, y, z;
    std::vector<Entity*> entities;
    EntityRemover entityRemover;
    int ownerId = 0; // 0 = no owner
};

#endif
