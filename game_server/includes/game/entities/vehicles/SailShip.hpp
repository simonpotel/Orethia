#ifndef SAILSHIP_HPP
#define SAILSHIP_HPP

#include "game/entities/Entity.hpp"
#include <utility>
#include <vector>

class Troop;

// bateau à voile qui patrouille sur une route carrée
class SailShip : public Entity {
public:
    SailShip(int id, float x, float y, float z,
             float rotX, float rotY, float rotZ, float scale,
             int animId, const std::string& modelPath);
    
    void setSquareRoute(float centerX, float centerZ, float size);
    void setRoute(const std::vector<std::pair<float, float>>& route, bool pingPong = true);
    void setTransportPassengers(const std::vector<Troop*>& troops, int destinationCampId, int transitGroupId);
    const std::vector<Troop*>& getPassengers() const { return passengers; }
    int getDestinationCampId() const { return destinationCampId; }
    int getTransitGroupId() const { return transitGroupId; }
    bool hasTransportArrived() const { return transportArrived; }
    void clearTransportArrived() { transportArrived = false; }
    void onTick(float dt) override;

    // Naval combat unit fields (frigates and destroyers)
    int getBoatType() const { return boatType_; }
    void setBoatType(int t) { boatType_ = t; }
    int getOwnerId() const { return ownerId_; }
    void setOwnerId(int id) { ownerId_ = id; }
    int getHp() const { return hp_; }
    void setHp(int hp) { hp_ = hp; }
    int getMaxHp() const { return maxHp_; }
    int getDamage() const { return damage_; }
    float getHitSpeed() const { return hitSpeed_; }
    float getRange() const { return range_; }
    float getAttackCooldown() const { return attackCooldown_; }
    void setAttackCooldown(float cd) { attackCooldown_ = cd; }
    int getTargetCampId() const { return targetCampId_; }
    void setTargetCampId(int id) { targetCampId_ = id; if (id >= 0) needsNewRoute_ = true; }
    bool getNeedsNewRoute() const { return needsNewRoute_; }
    void setNeedsNewRoute(bool v) { needsNewRoute_ = v; }
    bool isNavalCombatUnit() const { return boatType_ == 0 || boatType_ == 1; }
    void initNavalCombatStats();
    bool hasActiveRoute() const { return routeActive; }
    void clearRoute() { routeActive = false; routeWaypoints.clear(); }

private:
    void moveToWaterWaypoint(float destX, float destZ);
    void updatePassengerMovement(bool snapCurrent);

    float waypointsX[4];
    float waypointsZ[4];
    int currentWaypoint = 0;
    bool routeActive = false;
    bool routePingPong = false;
    int routeDirection = 1;
    std::vector<std::pair<float, float>> routeWaypoints;
    std::vector<Troop*> passengers;
    int destinationCampId = -1;
    int transitGroupId = -1;
    bool transportArrived = false;

    static constexpr float MOVE_SPEED = 15.0f;

    int boatType_ = 2;
    int ownerId_ = 0;
    int hp_ = 0;
    int maxHp_ = 0;
    int damage_ = 0;
    float hitSpeed_ = 1.0f;
    float range_ = 0.0f;
    float attackCooldown_ = 0.0f;
    int targetCampId_ = -1;
    bool needsNewRoute_ = false;
};

#endif
