#ifndef TROOP_HPP
#define TROOP_HPP

#include "game/entities/Entity.hpp"
#include <string>

// types de troupes disponibles
enum class TroopType : int {
    INFANTRY = 0,    // unité de mêlée basique
    SUPPORT = 1,     // boost vitesse d'attaque, vitesse, ou dégâts (spell activable)
    HEAL = 2,        // soin (spell activable avec cooldown)
    RANGE = 3,       // unité à distance basique
    HEAVY = 4,       // gros dégâts, gros hp, lent, portée moyenne
    ANTI_ARMOR = 5,  // faible sauf contre heavy
    MORTAR = 6       // attaque de zone à distance, dégâts décroissants avec la distance
};

// troupe = entité avec des stats de combat (prix, hp, dégâts, etc.)
class Troop : public Entity {
public:
    Troop(int id, float x, float y, float z,
          const std::string& modelPath, TroopType type,
          int price, int hp, int damage, float hitSpeed,
          float buildTime, float walkSpeed, float range);
    
    virtual ~Troop() = default;

    // getters
    TroopType getTroopType() const { return troopType; }
    int getCampId() const { return campId; }
    int getPrice() const { return price; }
    int getHp() const { return hp; }
    int getMaxHp() const { return maxHp; }
    int getDamage() const { return damage; }
    float getHitSpeed() const { return hitSpeed; }
    float getBuildTime() const { return buildTime; }
    float getWalkSpeed() const { return walkSpeed; }
    float getRange() const { return range; }

    // setter pour rattacher la troupe à un camp
    void setCampId(int id) { campId = id; }

    // setters avec notification possible
    void setHp(int value);
    void setDamage(int value);
    void setHitSpeed(float value);
    void setWalkSpeed(float value);
    void setRange(float value);

    // vérifie si la troupe est en vie
    bool isAlive() const { return hp > 0; }

    void onTick(float dt) override;

protected:
    TroopType troopType;
    int campId = -1; // -1 = pas de camp
    int price;
    int hp;
    int maxHp;
    int damage;
    float hitSpeed;
    float buildTime;
    float walkSpeed;
    float range;

    // système de patrouille commun à toutes les troupes
    float spawnX = 0.0f, spawnZ = 0.0f;
    float patrolRadius = 10.0f;
    float waitTime = 0.0f;

    static constexpr float WAIT_DURATION = 3.0f;
    static constexpr int ANIM_IDLE = 0;
    static constexpr int ANIM_RUN = 1;
};

#endif
