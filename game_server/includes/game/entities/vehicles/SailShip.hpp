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
};

#endif
