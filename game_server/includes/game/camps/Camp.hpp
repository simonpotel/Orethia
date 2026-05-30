#ifndef CAMP_HPP
#define CAMP_HPP

#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include "game/entities/Entity.hpp"

class Game;
struct TroopGroup;
class Troop;

// camp = point stratégique avec des entités (feu, tentes, etc.)
// entitées statiques et entitées dynamiques (animaux, personnages, etc.)
class Camp {
public:
    enum class Kind : int {
        Basic = 0,
        Port = 1,
    };

    Camp(Game& game, const std::string& name, float x, float y, float z);
    virtual ~Camp() = default;

    virtual void initialize() {}
    virtual void onTick(float deltaTime, const std::vector<Troop*>& troops) {}
    virtual Kind getKind() const { return Kind::Basic; }

    // propriétés du camp
    int getCampId() const { return campId; }
    void setCampId(int id) { campId = id; }
    // entitées statiques du camp
    const std::vector<Entity*>& getStaticEntities() const { return staticEntities; }
    // troupes attachées au camp
    const std::vector<TroopGroup*>& getGroups() const { return groups; }
    
    // propriétaire du camp (joueur)
    void setOwnerId(int id) { ownerId = id; }
    int getOwnerId() const { return ownerId; }
    int getTroopPriceMultiplier() const { return troopPriceMultiplier; }
    void setTroopPriceMultiplier(int value) { troopPriceMultiplier = std::max(1, value); }
    
    float getX() const { return x; }
    float getY() const { return y; }
    float getZ() const { return z; }

    // progression de la capture (0.0 = pas de capture, 1.0 = capture complète)
    float getCaptureProgress() const { return captureProgress; }
    void setCaptureProgress(float value) { captureProgress = value; }
    int getCapturingPlayerId() const { return capturingPlayerId; }
    void setCapturingPlayerId(int id) { capturingPlayerId = id; }
    float getRecruitmentCooldownRemaining() const { return std::max(0.0f, recruitmentCooldownRemaining); }
    virtual float getRecruitmentCooldownDuration() const { return 0.0f; }


    
    
    // ajoute une entité statique au camp
    void addEntity(Entity* entity) { staticEntities.push_back(entity); }
    
    // retire une entité statique du camp
    bool removeEntity(Entity* entity);
    bool removeEntityById(int id);
    Entity* findEntityById(int id);

    // API des groupes (troupes attachées via groupes, pas directement comme entités)
    void attachGroup(TroopGroup* group);
    bool detachGroup(TroopGroup* group);

    // action de l'utilisateur sur le camp
    virtual void onInteract(int actionType, int troopType = 0) {}
    
    

protected:
    Game& game;
    std::string name;
    int campId;
    float x, y, z;
    std::vector<Entity*> staticEntities;
    std::vector<TroopGroup*> groups;
    int ownerId = 0; // 0 = no owner
    int troopPriceMultiplier = 1;

    float captureProgress = 0.0f;
    int capturingPlayerId = 0; // joueur en train de capturer
    float recruitmentCooldownRemaining = 0.0f;
};

#endif
