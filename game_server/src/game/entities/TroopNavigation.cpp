#include "game/entities/Troop.hpp"

void Troop::setPendingDestinationCamp(int campId) {
    pendingDestinationCampId = campId;
    if (campId == -1) {
        marchRallyActive_ = false;
        arriveCallback = nullptr;
        clearNavigationPath();
    }
}

void Troop::setCampMarchRally(float rallyX, float rallyZ) {
    pendingCampRallyX = rallyX;
    pendingCampRallyZ = rallyZ;
    marchRallyActive_ = true;
}

void Troop::setPatrolAnchor(float x, float z) {
    spawnX = x;
    spawnZ = z;
    pendingDestinationCampId = -1;
    marchRallyActive_ = false;
    arriveCallback = nullptr;
    waitTime = WAIT_DURATION;
    clearNavigationPath();
    resetPatrolState();
}

void Troop::setMoveOrderAnchor(float x, float z) {
    spawnX = x;
    spawnZ = z;
    pendingDestinationCampId = -1;
    marchRallyActive_ = false;
    arriveCallback = nullptr;
    clearNavigationPath();
    resetPatrolState();
    waitTime = 0.0f;
}

void Troop::setNavigationPath(const std::vector<std::pair<float, float>>& path) {
    navigationPath_ = path;
    navigationPathIndex_ = 0;
    navLastDistanceSq_ = -1.0f;
    navStuckTime_ = 0.0f;
    navReroutes_ = 0;
}

void Troop::clearNavigationPath() {
    navigationPath_.clear();
    navigationPathIndex_ = 0;
    navLastDistanceSq_ = -1.0f;
    navStuckTime_ = 0.0f;
    navReroutes_ = 0;
}

bool Troop::moveToNextNavigationWaypoint(float speed, int moveAnimId, int finalAnimId) {
    while (navigationPathIndex_ < navigationPath_.size()) {
        const auto& waypoint = navigationPath_[navigationPathIndex_];
        const float dx = waypoint.first - state.x;
        const float dz = waypoint.second - state.z;
        if (dx * dx + dz * dz < 0.45f * 0.45f) {
            navigationPathIndex_++;
            continue;
        }

        moveTo(waypoint.first, waypoint.second, speed, moveAnimId, finalAnimId);
        navProgressDestX_ = waypoint.first;
        navProgressDestZ_ = waypoint.second;
        navLastDistanceSq_ = -1.0f;
        navStuckTime_ = 0.0f;
        return true;
    }

    clearNavigationPath();
    return false;
}
