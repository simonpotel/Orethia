#ifndef PORT_HPP
#define PORT_HPP

#include "game/camps/Camp.hpp"
#include <cstdint>

class Port : public Camp {
public:
    Port(Game& game, float x, float y, float z, uint8_t shoreTileRotation,
         float modelX, float modelZ, float berthX, float berthZ, float dockRotationY);

    Kind getKind() const override { return Kind::Port; }
    void initialize() override;
    void onInteract(int actionType, int boatType = 0) override;

    float getBerthX() const { return berthX; }
    float getBerthZ() const { return berthZ; }
    float getDockRotationY() const { return dockRotationY; }

private:
    uint8_t shoreTileRotation = 0;
    float modelX = 0.0f;
    float modelZ = 0.0f;
    float berthX = 0.0f;
    float berthZ = 0.0f;
    float dockRotationY = 0.0f;
};

#endif
