#ifndef ENTITY_CONTAINER_HPP
#define ENTITY_CONTAINER_HPP

#include <map>
#include <memory>
#include <functional>
#include "game/Entity.hpp"

// terrain
#include "entities/terrain/House.hpp"
#include "entities/terrain/Whale.hpp"
#include "entities/terrain/CampFire.hpp"
#include "entities/terrain/Ship.hpp"
#include "entities/terrain/Island.hpp"
#include "entities/terrain/Shark.hpp"
#include "entities/terrain/Dock.hpp"
#include "entities/terrain/Bridge.hpp"
#include "entities/terrain/PinkFlowerCorail.hpp"

// npc
#include "entities/npc/Horse.hpp"
#include "entities/npc/Fighter.hpp"

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

// classe de base pour les conteneurs d'entités (terrain, npcs, etc.)
class EntityContainer {
public:
    EntityContainer() = default;
    virtual ~EntityContainer() = default;
    
    // lie le conteneur à l'entitymap et au compteur d'id du game
    void bind(EntityMap* entities, int* nextEntityId) {
        this->entities = entities;
        this->nextEntityId = nextEntityId;
    }
    
    virtual void initialize() = 0;

protected:
    EntityMap* entities = nullptr;
    int* nextEntityId = nullptr;
    
    // ajoute une entité au conteneur
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        if (!entities || !nextEntityId) return;
        int id = (*nextEntityId)++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        onEntityCreated(entity.get());
        (*entities)[id] = std::move(entity);
    }
    
    // hook pour configurer l'entité après création
    virtual void onEntityCreated(Entity*) {}
};

#endif
