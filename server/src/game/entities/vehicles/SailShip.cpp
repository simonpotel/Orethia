#include "game/entities/vehicles/SailShip.hpp"
#include "game/assets/ModelBounds.hpp"
#include <cmath>

SailShip::SailShip(int id, float x, float y, float z,
                   float rotX, float rotY, float rotZ, float scale,
                   int animId, const std::string& modelPath)
    : Entity(id, x, y, z, rotX, rotY, rotZ, scale, animId, modelPath) {
    const ModelBounds* bounds = ModelBoundsDB::getBounds(modelPath);
    state.collision = bounds->collision;
    state.bbHalfX = bounds->bbHalfX * scale;
    state.bbHalfZ = bounds->bbHalfZ;
    
    for (int i = 0; i < 4; i++) {
        waypointsX[i] = x;
        waypointsZ[i] = z;
    }
}

void SailShip::setSquareRoute(float centerX, float centerZ, float size) {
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
    
    moveTo(waypointsX[1], waypointsZ[1], MOVE_SPEED, -1, -1);
}

void SailShip::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    
    Entity::onTick(dt);
    
    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);
    
    if (routeActive && wasMoving && !isMovingNow) {
        currentWaypoint = (currentWaypoint + 1) % 4;
        moveTo(waypointsX[currentWaypoint], waypointsZ[currentWaypoint], MOVE_SPEED, -1, -1);
    }
}
