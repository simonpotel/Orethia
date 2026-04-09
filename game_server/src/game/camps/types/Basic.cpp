#include "game/camps/types/Basic.hpp"
#include <cmath>
#include <string>

namespace {
constexpr float kPi = 3.14159265f;
constexpr float kCampZoneScale = 4.0f;
constexpr float kPropY = 0.08f * kCampZoneScale;

const char* kKayBase = "KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/";

float jitterY(int campId, int salt) {
    const float t = std::sin(static_cast<float>(campId) * 12.9898f + static_cast<float>(salt) * 78.233f) * 43758.5453f;
    const float f = t - std::floor(t);
    return (f - 0.5f) * 0.55f;
}

inline float jRot(int campId, int salt, float baseY) {
    return baseY + jitterY(campId, salt);
}

void placeProp(
    Camp* camp,
    const Basic::EntityCreator& createEntity,
    const std::function<void(Entity*)>& onMove,
    float cx,
    float cy,
    float cz,
    float gridRotY,
    float lx,
    float ly,
    float lz,
    float rx,
    float ry,
    float rz,
    float scale,
    const std::string& model
) {
    const float c = std::cos(gridRotY);
    const float s = std::sin(gridRotY);
    const float wx = cx + c * lx - s * lz;
    const float wz = cz + s * lx + c * lz;
    const float wy = cy + ly;
    const float wry = gridRotY + ry;
    Entity* e = createEntity(wx, wy, wz, rx, wry, rz, scale, -1, model);
    camp->addEntity(e);
    onMove(e);
}
} // namespace

Basic::Basic(float x, float y, float z, uint8_t centerTileRotation)
    : Camp("Basic Camp", x, y, z), centerTileRotation(centerTileRotation) {
}

void Basic::setup(EntityCreator createEntity, std::function<void(Entity*)> onMove) {
    const int cid = getCampId();
    const float gridRotY = -(static_cast<float>(centerTileRotation) * kPi) / 3.0f;

    const std::string props = std::string(kKayBase) + "decoration/props/";
    const std::string nature = std::string(kKayBase) + "decoration/nature/";
    const std::string bBase = std::string(kKayBase) + "buildings/";

    static const char* kBuildings[] = {
        "blue/building_home_A_blue.gltf",
        "red/building_home_A_red.gltf",
        "green/building_home_A_green.gltf",
        "yellow/building_home_A_yellow.gltf",
        "neutral/building_stage_A.gltf",
    };
    const std::string buildingPath = bBase + kBuildings[static_cast<size_t>(cid % 5)];

    const float S = kCampZoneScale;

    placeProp(this, createEntity, onMove, x, y, z, gridRotY, 0.85f * S, kPropY, 0.35f * S, 0.0f, jRot(cid, 1, 0.85f), 0.0f, 1.25f * S, props + "cannonball_pallet.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, -0.65f * S, kPropY, 0.9f * S, 0.0f, jRot(cid, 2, 2.25f), 0.0f, 1.15f * S, props + "bucket_water.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, 0.95f * S, kPropY, -0.45f * S, 0.0f, jRot(cid, 3, 4.1f), 0.0f, 1.15f * S, props + "bucket_arrows.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, -0.75f * S, kPropY, -0.55f * S, 0.05f, jRot(cid, 4, 5.35f), 0.04f, 1.25f * S, props + "barrel.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, 0.45f * S, kPropY, 0.95f * S, 0.0f, jRot(cid, 5, 1.15f), 0.0f, 1.2f * S, props + "crate_long_C.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, -0.15f * S, kPropY, 0.2f * S, 0.0f, jRot(cid, 6, 3.55f), 0.0f, 1.0f * S, props + "tent.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, -1.35f * S, kPropY, -1.15f * S, 0.0f, jRot(cid, 7, 0.25f), 0.0f, 1.45f * S, nature + "tree_single_A.gltf");
    placeProp(this, createEntity, onMove, x, y, z, gridRotY, 1.15f * S, kPropY, -1.25f * S, 0.0f, jRot(cid, 8, 4.65f), 0.0f, 1.55f * S, buildingPath);
}

void Basic::onInteract(int actionType, int troopType) {
    if (actionType == 1 && troopSpawner) {
        troopSpawner(x + 10.0f, y, z + 5.0f, troopType);
    }
}
