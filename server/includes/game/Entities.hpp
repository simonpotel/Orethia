#ifndef ENTITIES_HPP
#define ENTITIES_HPP

#include <map>
#include <memory>
#include <functional>
#include "Entity.hpp"
#include "../entities/House.hpp"
#include "../entities/Whale.hpp"
#include "../entities/CampFire.hpp"
#include "../entities/Ship.hpp"
#include "../entities/Island.hpp"
#include "../entities/Shark.hpp"
#include "../entities/Dock.hpp"
#include "../entities/Bridge.hpp"
#include "../entities/Horse.hpp"
#include "../entities/Fighter.hpp"
#include "../entities/PinkFlowerCorail.hpp"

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
