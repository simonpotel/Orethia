#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/world/BiomeDecorator.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>

namespace {
    constexpr float kHexSize = 1.12f; // taille visuelle d'un hexagone
    constexpr int kCampCount = 10;    // nombre total de camps à placer
    constexpr int kCampZoneRadiusHex = 2; // rayon de la zone neutre autour d'un camp (19 hex)
    // marges de sécurité pour éviter de coller les camps aux bords de map
    constexpr int kCampEdgeMarginStrict = 6;
    constexpr int kCampEdgeMarginRelax = 3;
    constexpr float kTerrainBaseY = -1.0f; // altitude zéro du moteur
    constexpr float kCampGroundYOffset = 0.06f; // petit offset pour pas que le camp z-fight
    constexpr float kLobbyModelsGroupY = 0.2f;

    // stockage temporaire des infos de surface pour le placement
    struct TileSurfaceInfo {
        bool isCampGround = false; // peut-on construire ici ?
        bool isWaterLike = false;  // est-ce de l'eau ou approchant ?
        int level = 0;             // altitude de la tuile
    };

    // transforme (q, r) en clé unique 64 bits pour map
    inline uint64_t axialKey(int q, int r) {
        return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
               static_cast<uint32_t>(r);
    }

    // vérifie si le mesh est "constructible" (pas de l'eau)
    inline bool isCampGroundMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") == std::string::npos &&
               name.find("coast") == std::string::npos &&
               name.find("river") == std::string::npos;
    }

    // vérifie si le mesh est de type liquide
    inline bool isWaterLikeMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") != std::string::npos ||
               name.find("coast") != std::string::npos ||
               name.find("river") != std::string::npos;
    }

    // calcule la position 3d cartésienne depuis les coordonnées hex
    inline std::pair<float, float> axialToWorld(int q, int r) {
        const float x = kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f);
        const float z = kHexSize * 1.5f * static_cast<float>(r);
        return { x, z };
    }

    // vérifie si un disque de rayon donné est entièrement plat et constructible
    bool isHexDiscCampGround(
        int q,
        int r,
        int radius,
        const std::unordered_map<uint64_t, TileSurfaceInfo>& surfaceByCell,
        bool requireSameLevel
    ) {
        const uint64_t center = axialKey(q, r);
        auto itCenter = surfaceByCell.find(center);
        if (itCenter == surfaceByCell.end() || !itCenter->second.isCampGround) return false;

        const int expectedLevel = itCenter->second.level;

        for (int dq = -radius; dq <= radius; dq++) {
            const int drMin = std::max(-radius, -dq - radius);
            const int drMax = std::min(radius, -dq + radius);
            for (int dr = drMin; dr <= drMax; dr++) {
                const uint64_t nk = axialKey(q + dq, r + dr);
                auto it = surfaceByCell.find(nk);
                if (it == surfaceByCell.end() ||
                    !it->second.isCampGround) return false;
                if (requireSameLevel && it->second.level != expectedLevel) return false;
            }
        }
        return true;
    }


    // distance la plus courte vers un point d'eau
    int minDistanceToWaterLike(int q, int r, const std::vector<AxialCell>& waterTiles) {
        if (waterTiles.empty()) return 9999;
        int best = 9999;
        for (const auto& w : waterTiles) {
            const int d = hexDist(q - w.q, r - w.r);
            if (d < best) best = d;
        }
        return best;
    }
}

// charge le monde par défaut en plaçant les camps intelligemment sur la map générée
void World::loadDefault(Game& game) {
    std::mt19937 rng(static_cast<uint32_t>(game.getMapSeed())); // rng déterministe via la seed map
    const int mapRadius = game.getMapRadius();

    const auto& tiles = game.getGeneratedMapTiles();
    std::unordered_map<uint64_t, TileSurfaceInfo> surfaceByCell;
    surfaceByCell.reserve(tiles.size());

    // 1. pré-analyse de la topographie
    for (const auto& t : tiles) {
        surfaceByCell[axialKey(static_cast<int>(t.q), static_cast<int>(t.r))] = {
            isCampGroundMesh(t.mesh),
            isWaterLikeMesh(t.mesh),
            static_cast<int>(t.level)
        };
    }

    // 2. indexation des zones d'eau
    std::vector<AxialCell> waterLikeTiles;
    waterLikeTiles.reserve(tiles.size());
    for (const auto& t : tiles) {
        const uint64_t key = axialKey(static_cast<int>(t.q), static_cast<int>(t.r));
        auto it = surfaceByCell.find(key);
        if (it != surfaceByCell.end() && it->second.isWaterLike) {
            waterLikeTiles.push_back({ static_cast<int>(t.q), static_cast<int>(t.r) });
        }
    }

    // 3. filtrage des candidats (strict vs relaxé)
    std::vector<AxialCell> strictCandidates;
    std::vector<AxialCell> relaxedCandidates;
    strictCandidates.reserve(tiles.size());
    relaxedCandidates.reserve(tiles.size());
    for (const auto& t : tiles) {
        const int q = static_cast<int>(t.q);
        const int r = static_cast<int>(t.r);
        const int edgeDist = mapRadius - hexDist(q, r);
        const int distToWater = minDistanceToWaterLike(q, r, waterLikeTiles);
        // strict: zone de 19 hex parfaitement plate, loin de l'eau (idéal pour spawn)
        if (edgeDist >= kCampEdgeMarginStrict &&
            isHexDiscCampGround(q, r, kCampZoneRadiusHex, surfaceByCell, true) &&
            distToWater >= 4) {
            strictCandidates.push_back({ q, r });
        }
        // relaxé: zone constructible mais potentiellement sur plusieurs niveaux
        if (edgeDist >= kCampEdgeMarginRelax &&
            isHexDiscCampGround(q, r, kCampZoneRadiusHex, surfaceByCell, false) &&
            distToWater >= 3) {
            relaxedCandidates.push_back({ q, r });
        }
    }

    // mélange aléatoire pour éviter des motifs trop cycliques
    std::shuffle(strictCandidates.begin(), strictCandidates.end(), rng);
    std::shuffle(relaxedCandidates.begin(), relaxedCandidates.end(), rng);

    // fusion des pools de candidats
    std::vector<AxialCell> spreadPool = strictCandidates;
    for (const auto& c : relaxedCandidates) {
        const bool exists = std::any_of(spreadPool.begin(), spreadPool.end(), [&](const AxialCell& s) {
            return s.q == c.q && s.r == c.r;
        });
        if (!exists) spreadPool.push_back(c);
    }

    std::vector<AxialCell> selected;
    selected.reserve(kCampCount);

    auto alreadySelected = [&](const AxialCell& c) {
        return std::any_of(selected.begin(), selected.end(), [&](const AxialCell& s) {
            return s.q == c.q && s.r == c.r;
        });
    };

    auto minDistToSelected = [&](const AxialCell& c) {
        if (selected.empty()) return 9999;
        int best = 9999;
        for (const auto& s : selected) {
            best = std::min(best, hexDist(c.q - s.q, c.r - s.r));
        }
        return best;
    };

    // logique de sélection gloutonne pour maximiser l'espacement entre camps
    auto pickByMaxMinDistance = [&](int requiredMinDist) -> bool {
        int bestScore = -1;
        AxialCell bestCell{0, 0};
        bool found = false;

        for (const auto& c : spreadPool) {
            if (alreadySelected(c)) continue;
            const int dSel = minDistToSelected(c);
            if (dSel < requiredMinDist) continue;
            // score favorisant l'espacement et l'éloignement des côtes
            const int dWater = minDistanceToWaterLike(c.q, c.r, waterLikeTiles);
            const int score = dSel * 100 + dWater;
            if (!found || score > bestScore) {
                found = true;
                bestScore = score;
                bestCell = c;
            }
        }

        if (!found) return false;
        selected.push_back(bestCell);
        return true;
    };

    if (!spreadPool.empty()) {
        // premier point : le plus "terrien" possible
        auto bestIt = spreadPool.begin();
        int bestWater = -1;
        for (auto it = spreadPool.begin(); it != spreadPool.end(); ++it) {
            const int dWater = minDistanceToWaterLike(it->q, it->r, waterLikeTiles);
            if (dWater > bestWater) {
                bestWater = dWater;
                bestIt = it;
            }
        }
        selected.push_back(*bestIt);
    }

    // placement par paliers de distance décroissants
    const std::array<int, 5> minDistTiers = { 6, 5, 4, 3, 2 };
    for (int tierDist : minDistTiers) {
        while ((int)selected.size() < kCampCount && pickByMaxMinDistance(tierDist)) {}
        if ((int)selected.size() >= kCampCount) break;
    }

    // fallback ultime pour remplir le quota de camps si besoin
    while ((int)selected.size() < kCampCount && pickByMaxMinDistance(0)) {}

    // 4. instanciation finale des camps dans le moteur de jeu
    for (size_t i = 0; i < selected.size(); i++) {
        const auto [x, z] = axialToWorld(selected[i].q, selected[i].r);
        uint8_t rot = 0;
        uint8_t level = 0;
        for (const auto& t : tiles) {
            if (static_cast<int>(t.q) == selected[i].q && static_cast<int>(t.r) == selected[i].r) {
                rot = t.rotation;
                level = t.level;
                break;
            }
        }
        // calcul de l'altitude y réelle en fonction de l'étage (level)
        const float campY =
            kTerrainBaseY + static_cast<float>(level) * 0.5f + kCampGroundYOffset - kLobbyModelsGroupY;
        game.addCampTyped<Basic>(x, campY, z, rot);
    }

    // 5. décoration biome-aware : arbres, buissons, fleurs, rochers, props
    //    placés en fonction de tile.biome (plains / lush / autumn / snow).
    //    la zone neutre autour des camps est exclue pour ne pas encombrer le gameplay.
    std::vector<std::pair<int, int>> campAxials;
    campAxials.reserve(selected.size());
    for (const auto& c : selected) campAxials.emplace_back(c.q, c.r);

    game::world::BiomeDecorator::decorate(
        game,
        tiles,
        mapRadius,
        game.getMapSeed(),
        campAxials,
        kCampZoneRadiusHex + 1 // marge d'un hex supplémentaire pour laisser respirer les camps
    );
}

