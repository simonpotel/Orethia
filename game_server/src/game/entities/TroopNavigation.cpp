#include "game/entities/Troop.hpp"

void Troop::setPendingDestinationCamp(int campId) {
    pendingDestinationCampId = campId;
    if (campId == -1) {
        marchRallyActive_ = false;
        arriveCallback = nullptr;
        clearNavigationPath();
    }
}

void Troop::resetForceThroughTracking() {
    navForceThrough_ = false;
    navForceThroughTime_ = 0.0f;
    navCheckpointX_ = state.x;
    navCheckpointZ_ = state.z;
    navCheckpointTime_ = 0.0f;
    navNoProgressTime_ = 0.0f;
}

void Troop::setCampMarchRally(float rallyX, float rallyZ) {
    pendingCampRallyX = rallyX;
    pendingCampRallyZ = rallyZ;
    marchRallyActive_ = true;
    navMarchBestDistSq_ = -1.0f;
    navMarchStuckTime_ = 0.0f;
    resetForceThroughTracking();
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
    resetForceThroughTracking();
}

void Troop::setMoveOrderAnchor(float x, float z) {
    spawnX = x;
    spawnZ = z;
    pendingDestinationCampId = -1;
    marchRallyActive_ = false;
    arriveCallback = nullptr;
    clearNavigationPath();
    resetPatrolState();
    resetForceThroughTracking();
    waitTime = 0.0f;
}

void Troop::setNavigationPath(const std::vector<std::pair<float, float>>& path) {
    navigationPath_ = path;
    navigationPathIndex_ = 0;
    navStuckTime_ = 0.0f;
    navLastWpDistSq_ = -1.0f;
    navForcing_ = false;
}

void Troop::clearNavigationPath() {
    navigationPath_.clear();
    navigationPathIndex_ = 0;
    navStuckTime_ = 0.0f;
    navLastWpDistSq_ = -1.0f;
    navForcing_ = false;
    // repathCooldown_ volontairement conservé : garde le throttle d'A* entre 2 chemins.
}

bool Troop::moveToNextNavigationWaypoint(float speed, int moveAnimId, int finalAnimId) {
    // rayon d'arrivée >= rayon de séparation entre troupes (0.72) pour qu'une
    // troupe coincée dans une foule valide quand même son waypoint et avance.
    constexpr float kWaypointArriveRadius = 0.85f;
    while (navigationPathIndex_ < navigationPath_.size()) {
        const auto& waypoint = navigationPath_[navigationPathIndex_];
        const float dx = waypoint.first - state.x;
        const float dz = waypoint.second - state.z;
        if (dx * dx + dz * dz < kWaypointArriveRadius * kWaypointArriveRadius) {
            navigationPathIndex_++;
            continue;
        }

        moveTo(waypoint.first, waypoint.second, speed, moveAnimId, finalAnimId);
        navStuckTime_ = 0.0f;
        navLastWpDistSq_ = -1.0f;
        navForcing_ = false;
        return true;
    }

    clearNavigationPath();
    return false;
}
