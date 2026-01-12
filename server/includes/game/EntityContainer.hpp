#ifndef ENTITY_CONTAINER_HPP
#define ENTITY_CONTAINER_HPP

#include <map>
#include <memory>
#include <functional>
#include "game/Entity.hpp"

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

// classe de base pour les layers d'entités
class EntityContainer {
public:
    EntityContainer() = default;
    virtual ~EntityContainer() = default;
    
    void bind(EntityMap* entities, int* nextEntityId) {
        this->entities = entities;
        this->nextEntityId = nextEntityId;
    }
    
    virtual void initialize() = 0;

protected:
    EntityMap* entities = nullptr;
    int* nextEntityId = nullptr;
    
    // ajoute une entité au layer et retourne son ID
    template<typename T, typename... Args>
    int addEntity(Args&&... args) {
        if (!entities || !nextEntityId) return -1;
        int id = (*nextEntityId)++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        onEntityCreated(entity.get());
        (*entities)[id] = std::move(entity);
        return id;
    }
    
    virtual void onEntityCreated(Entity*) {}
};

#endif
