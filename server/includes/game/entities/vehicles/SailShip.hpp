#ifndef SAILSHIP_HPP
#define SAILSHIP_HPP

#include "game/entities/Entity.hpp"

// bateau à voile qui patrouille sur une route carrée
class SailShip : public Entity {
public:
    SailShip(int id, float x, float y, float z,
             float rotX, float rotY, float rotZ, float scale,
             int animId, const std::string& modelPath);
    
    void setSquareRoute(float centerX, float centerZ, float size);
    void onTick(float dt) override;

private:
    float waypointsX[4];
    float waypointsZ[4];
    int currentWaypoint = 0;
    bool routeActive = false;

    static constexpr float MOVE_SPEED = 15.0f;
};

#endif
