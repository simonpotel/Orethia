#include "game/camps/types/Basic.hpp"
#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/TroopGroup.hpp"
#include <cmath>
#include <string>

namespace {
constexpr float kPi = 3.14159265f;
constexpr float kCampZoneScale = 4.0f;
constexpr float kPropY = 0.08f * kCampZoneScale;
constexpr float kAutoAttackRange = 30.0f;
constexpr float kAutoAttackDamage = 25.0f;
constexpr float kAutoAttackSpeed = 0.4f; // tirs par seconde
constexpr float kBoltEffectDuration = 0.35f;
constexpr float kRecruitmentCooldownSeconds = 15.0f;
constexpr float kRecruitmentReadyThresholdSeconds = 0.05f;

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
    Basic* camp,
    Game& game,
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
    Entity* e = game.createStaticEntity(wx, wy, wz, rx, wry, rz, scale, -1, model);
    camp->addEntity(e);
}
} // namespace

Basic::Basic(Game& game, float x, float y, float z, uint8_t centerTileRotation)
    : Camp(game, "Basic Camp", x, y, z), centerTileRotation(centerTileRotation) {
}

void Basic::initialize() {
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

    placeProp(this, game, x, y, z, gridRotY, 0.85f * S, kPropY, 0.35f * S, 0.0f, jRot(cid, 1, 0.85f), 0.0f, 1.25f * S, props + "cannonball_pallet.gltf");
    placeProp(this, game, x, y, z, gridRotY, -0.65f * S, kPropY, 0.9f * S, 0.0f, jRot(cid, 2, 2.25f), 0.0f, 1.15f * S, props + "bucket_water.gltf");
    placeProp(this, game, x, y, z, gridRotY, 0.95f * S, kPropY, -0.45f * S, 0.0f, jRot(cid, 3, 4.1f), 0.0f, 1.15f * S, props + "bucket_arrows.gltf");
    placeProp(this, game, x, y, z, gridRotY, -0.75f * S, kPropY, -0.55f * S, 0.05f, jRot(cid, 4, 5.35f), 0.04f, 1.25f * S, props + "barrel.gltf");
    placeProp(this, game, x, y, z, gridRotY, 0.45f * S, kPropY, 0.95f * S, 0.0f, jRot(cid, 5, 1.15f), 0.0f, 1.2f * S, props + "crate_long_C.gltf");
    placeProp(this, game, x, y, z, gridRotY, -0.15f * S, kPropY, 0.2f * S, 0.0f, jRot(cid, 6, 3.55f), 0.0f, 1.0f * S, props + "tent.gltf");
    placeProp(this, game, x, y, z, gridRotY, -0.95f * S, kPropY, -0.85f * S, 0.0f, jRot(cid, 7, 0.25f), 0.0f, 1.35f * S, nature + "tree_single_A.gltf");
    placeProp(this, game, x, y, z, gridRotY, 0.75f * S, kPropY, -0.95f * S, 0.0f, jRot(cid, 8, 4.65f), 0.0f, 1.45f * S, buildingPath);
    placeProp(this, game, x, y, z, gridRotY, 0.20f * S, kPropY, -0.15f * S, 0.0f, jRot(cid, 9, 2.85f), 0.0f, 1.10f * S, "Campfire.glb");
    Entity* arbalet = game.createStaticEntity(x, y + 0.6f, z, 0.0f, gridRotY, 0.0f, 1.2f, -1, "arbalet.glb");
    addEntity(arbalet);
    arbaletEntityId = arbalet ? arbalet->getId() : -1;
}

void Basic::onTick(float deltaTime, const std::vector<Troop*>& troops) {
    if (recruitmentCooldownRemaining > 0.0f) {
        recruitmentCooldownRemaining -= deltaTime;
        if (recruitmentCooldownRemaining <= kRecruitmentReadyThresholdSeconds) {
            recruitmentCooldownRemaining = 0.0f;
        }
    }
    attackCooldown -= deltaTime;
    if (attackCooldown > 0.0f) return;

    const int ownerId = getOwnerId();
    Troop* bestTarget = nullptr;
    float bestDistSq = kAutoAttackRange * kAutoAttackRange;
    for (Troop* troop : troops) {
        if (!troop || !troop->isAlive()) continue;
        if (troop->getOwnerId() == ownerId) continue;
        if (ownerId != 0 && troop->getOwnerId() == 0) continue;

        const EntityState targetState = troop->getState();
        const float dx = targetState.x - x;
        const float dz = targetState.z - z;
        const float distSq = dx * dx + dz * dz;
        if (distSq > bestDistSq) continue;

        bestDistSq = distSq;
        bestTarget = troop;
    }

    if (!bestTarget) return;

    const float interval = (kAutoAttackSpeed > 0.01f) ? (1.0f / kAutoAttackSpeed) : 1.25f;
    attackCooldown = interval;
    const int targetId = bestTarget->getId();
    game.applyCampDamage(bestTarget, static_cast<int>(kAutoAttackDamage));

    Entity* arbalet = (arbaletEntityId >= 0) ? findEntityById(arbaletEntityId) : nullptr;
    const float fx = arbalet ? arbalet->getState().x : x;
    const float fy = arbalet ? arbalet->getState().y + 1.0f : y + 1.0f;
    const float fz = arbalet ? arbalet->getState().z : z;
    game.spawnWorldEffect(0x5, targetId, fx, fy, fz, kBoltEffectDuration);
}

float Basic::getRecruitmentCooldownDuration() const {
    return kRecruitmentCooldownSeconds;
}

void Basic::onInteract(int actionType, int troopType) {
    if (actionType == 1) {
        if (recruitmentCooldownRemaining > 0.0f) return;
        recruitmentCooldownRemaining = kRecruitmentCooldownSeconds;

        int troopCountAtCamp = 0;
        for (TroopGroup* group : groups) {
            if (!group) continue;
            troopCountAtCamp += static_cast<int>(group->troops.size());
        }

        float spawnX = x;
        float spawnZ = z;
        Troop::findBestSpawnPosition(game, x, z, troopCountAtCamp, spawnX, spawnZ);

        game.spawnTroop(spawnX, y, spawnZ, troopType);
    }
}
