#include "game/entities/vehicles/SailShip.hpp"
#include "game/entities/Troop.hpp"
#include <cmath>

namespace {
constexpr float kBoatModelYawOffset = 1.57079633f;
constexpr float kPassengerDeckY = 1.2f;
constexpr float kPassengerRowSpacing = 0.85f;
constexpr float kPassengerSideOffset = 0.65f;
}

SailShip::SailShip(int id, float x, float y, float z,
                   float rotX, float rotY, float rotZ, float scale,
                   int animId, const std::string& modelPath)
    : Entity(id, x, y, z, rotX, rotY, rotZ, scale, animId, modelPath) {
    // collision par défaut
    state.collision = true;
    
    for (int i = 0; i < 4; i++) {
        waypointsX[i] = x;
        waypointsZ[i] = z;
    }
}

void SailShip::setSquareRoute(float centerX, float centerZ, float size) {
    routeWaypoints.clear();
    routePingPong = false;
    routeDirection = 1;
    float halfSize = size / 2.0f;
    
    waypointsX[0] = centerX - halfSize;
    waypointsZ[0] = centerZ - halfSize;
    
    waypointsX[1] = centerX + halfSize;
    waypointsZ[1] = centerZ - halfSize;
    
    waypointsX[2] = centerX + halfSize;
    waypointsZ[2] = centerZ + halfSize;
    
    waypointsX[3] = centerX - halfSize;
    waypointsZ[3] = centerZ + halfSize;
    
    currentWaypoint = 1;
    routeActive = true;
    
    moveToWaterWaypoint(waypointsX[1], waypointsZ[1]);
}

void SailShip::setRoute(const std::vector<std::pair<float, float>>& route, bool pingPong) {
    routeWaypoints = route;
    routePingPong = pingPong;
    routeDirection = 1;
    currentWaypoint = 0;
    routeActive = routeWaypoints.size() > 1;

    if (routeActive) {
        currentWaypoint = 1;
        moveToWaterWaypoint(routeWaypoints[currentWaypoint].first, routeWaypoints[currentWaypoint].second);
    }
}

void SailShip::setTransportPassengers(const std::vector<Troop*>& troops, int destination, int transitGroup) {
    passengers = troops;
    destinationCampId = destination;
    transitGroupId = transitGroup;
    transportArrived = false;
    updatePassengerMovement(true);
}

void SailShip::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    
    Entity::onTick(dt);
    
    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);
    
    if (routeActive && wasMoving && !isMovingNow) {
        if (!routeWaypoints.empty()) {
            if (routePingPong) {
                if (currentWaypoint >= (int)routeWaypoints.size() - 1) routeDirection = -1;
                else if (currentWaypoint <= 0) routeDirection = 1;
                currentWaypoint += routeDirection;
            } else {
                if (currentWaypoint >= (int)routeWaypoints.size() - 1) {
                    routeActive = false;
                    transportArrived = !passengers.empty();
                    if (isNavalCombatUnit() && targetCampId_ < 0) {
                        needsNewRoute_ = true;
                    }
                    return;
                }
                currentWaypoint++;
            }
            moveToWaterWaypoint(routeWaypoints[currentWaypoint].first, routeWaypoints[currentWaypoint].second);
        } else {
            currentWaypoint = (currentWaypoint + 1) % 4;
            moveToWaterWaypoint(waypointsX[currentWaypoint], waypointsZ[currentWaypoint]);
        }
    } else if (!routeActive && !wasMoving && !isMovingNow) {
        if (isNavalCombatUnit() && targetCampId_ < 0) {
            needsNewRoute_ = true;
        }
    }
}

void SailShip::initNavalCombatStats() {
    if (boatType_ == 0) { 
        maxHp_ = hp_ = 300;
        damage_ = 20;
        hitSpeed_ = 0.4f;
        range_ = 15.0f;
    } else if (boatType_ == 1) {
        maxHp_ = hp_ = 150;
        damage_ = 12;
        hitSpeed_ = 0.8f;
        range_ = 28.0f;
    }
}

void SailShip::moveToWaterWaypoint(float destX, float destZ) {
    const float dx = destX - state.x;
    const float dz = destZ - state.z;
    const float dist = std::sqrt(dx * dx + dz * dz);

    if (dist < 0.1f) {
        stopMovement();
        return;
    }

    const float vX = (dx / dist) * MOVE_SPEED;
    const float vZ = (dz / dist) * MOVE_SPEED;
    const float angle = std::atan2(dx, dz) + kBoatModelYawOffset;

    setRotation(0.0f, angle, 0.0f);
    setMove(destX, state.y, destZ, vX, 0.0f, vZ, -1, -1);
    updatePassengerMovement(false);
}

void SailShip::updatePassengerMovement(bool snapCurrent) {
    if (passengers.empty()) return;

    const float c = std::cos(state.rotY);
    const float s = std::sin(state.rotY);
    const float y = state.y + kPassengerDeckY;

    for (size_t i = 0; i < passengers.size(); ++i) {
        Troop* troop = passengers[i];
        if (!troop || !troop->isAlive()) continue;

        const int rowCount = static_cast<int>((passengers.size() + 1) / 2);
        const float rowStart = -static_cast<float>(rowCount - 1) * kPassengerRowSpacing * 0.5f;
        const float lx = rowStart + static_cast<float>(i / 2) * kPassengerRowSpacing;
        const float lz = (i % 2 == 0) ? -kPassengerSideOffset : kPassengerSideOffset;

        const float currentX = state.x + c * lx + s * lz;
        const float currentZ = state.z - s * lx + c * lz;
        const float destX = state.destX + c * lx + s * lz;
        const float destZ = state.destZ - s * lx + c * lz;

        const EntityState troopState = troop->getState();
        if (snapCurrent) {
            troop->setPosition(currentX, y, currentZ);
        }
        troop->setMove(destX, y, destZ, state.velX, state.velY, state.velZ,
                       troopState.animId, troopState.finalAnimId);
    }
}
