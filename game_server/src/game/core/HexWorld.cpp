#include "game/core/HexWorld.hpp"
#include "game/core/Game.hpp"
#include "game/camps/types/Basic.hpp"
#include <iostream>
#include <algorithm>
#include <random>
#include <cmath>
#include <string>
#include <cstdlib>
#include <ctime>

namespace HexWFC {

// AdjacencyRules implementation
AdjacencyRules AdjacencyRules::fromTileDefinitions(const std::vector<TileDef>& tileList) {
    AdjacencyRules rules;
    std::vector<TileState> allStates;
    const int LEVELS_COUNT = 3; // Reduced for performance/simplicity in C++

    for (int type = 0; type < (int)tileList.size(); ++type) {
        const auto& def = tileList[type];
        bool isSlope = !def.highEdges.empty();
        
        for (int rotation = 0; rotation < 6; ++rotation) {
            if (isSlope) {
                int increment = def.levelIncrement > 0 ? def.levelIncrement : 1;
                int maxBaseLevel = LEVELS_COUNT - 1 - increment;
                for (int level = 0; level <= maxBaseLevel; ++level) {
                   allStates.push_back({type, rotation, level});
                }
            } else {
                for (int level = 0; level < LEVELS_COUNT; ++level) {
                   allStates.push_back({type, rotation, level});
                }
            }
        }
    }

    auto getEdgeLevel = [&](int type, int rotation, HexDir dir, int baseLevel) {
        const auto& def = tileList[type];
        if (def.highEdges.empty()) return baseLevel;
        
        for (auto highDir : def.highEdges) {
            if ((int)((int)highDir + rotation) % 6 == (int)dir) {
                return baseLevel + (def.levelIncrement > 0 ? def.levelIncrement : 1);
            }
        }
        return baseLevel;
    };

    auto rotateEdges = [&](const std::map<HexDir, std::string>& baseEdges, int rotation) {
        std::map<HexDir, std::string> rotated;
        for (int i = 0; i < 6; ++i) {
            rotated[(HexDir)((i + rotation) % 6)] = baseEdges.at((HexDir)i);
        }
        return rotated;
    };

    for (const auto& state : allStates) {
        std::string stateKey = state.toKey();
        auto edges = rotateEdges(tileList[state.type].edges, state.rotation);
        
        for (int d = 0; d < 6; ++d) {
            HexDir dir = (HexDir)d;
            std::string edgeType = edges[dir];
            int edgeLevel = getEdgeLevel(state.type, state.rotation, dir, state.level);
            
            rules.stateEdges[stateKey][dir] = {edgeType, edgeLevel};
            rules.byEdge[edgeType][dir][edgeLevel].insert(stateKey);
        }
    }
    return rules;
}

std::map<HexDir, EdgeInfo> AdjacencyRules::getStateEdges(const std::string& stateKey) const {
    auto it = stateEdges.find(stateKey);
    return it != stateEdges.end() ? it->second : std::map<HexDir, EdgeInfo>();
}

const std::set<std::string>& AdjacencyRules::getByEdge(const std::string& edgeType, HexDir dir, int level) const {
    static const std::set<std::string> empty;
    auto it1 = byEdge.find(edgeType);
    if (it1 == byEdge.end()) return empty;
    auto it2 = it1->second.find(dir);
    if (it2 == it1->second.end()) return empty;
    auto it3 = it2->second.find(level);
    if (it3 == it2->second.end()) return empty;
    return it3->second;
}

// Cell implementation
float Cell::getEntropy() const {
    if (collapsed) return 0.0f;
    return (float)std::log(possibilities.size()) + (float)(rand() % 1000) * 0.000001f;
}

void Cell::collapse(const TileState& state) {
    possibilities.clear();
    possibilities.insert(state.toKey());
    collapsed = true;
    tile = state;
}

// Solver implementation
Solver::Solver(const std::vector<TileDef>& tileList, const AdjacencyRules& rules) 
    : tileList(tileList), rules(rules) {}

void Solver::init(int radius) {
    std::set<std::string> states;
    for (int type = 0; type < (int)tileList.size(); ++type) {
        const auto& def = tileList[type];
        int LEVELS_COUNT = 3;
        bool isSlope = !def.highEdges.empty();
        for (int rotation = 0; rotation < 6; ++rotation) {
            if (isSlope) {
                int increment = def.levelIncrement > 0 ? def.levelIncrement : 1;
                for (int level = 0; level <= LEVELS_COUNT - 1 - increment; ++level)
                    states.insert(TileState{type, rotation, level}.toKey());
            } else {
                for (int level = 0; level < LEVELS_COUNT; ++level)
                    states.insert(TileState{type, rotation, level}.toKey());
            }
        }
    }
    allPossibleStates.assign(states.begin(), states.end());

    for (int q = -radius; q <= radius; q++) {
        for (int r = std::max(-radius, -q - radius); r <= std::min(radius, -q + radius); r++) {
            cells[{q, r, -q - r}] = Cell(allPossibleStates);
        }
    }
}

static std::map<HexDir, Cube> neighborOffsets = {
    {HexDir::NE, {+1, -1, 0}}, {HexDir::E, {+1, 0, -1}}, {HexDir::SE, {0, +1, -1}},
    {HexDir::SW, {-1, +1, 0}}, {HexDir::W, {-1, 0, +1}}, {HexDir::NW, {0, -1, +1}}
};

static HexDir getOpposite(HexDir d) {
    return (HexDir)(((int)d + 3) % 6);
}

bool Solver::propagate() {
    while (!propagationStack.empty()) {
        Cube key = propagationStack.back();
        propagationStack.pop_back();

        const auto& cell = cells.at(key);
        for (int d = 0; d < 6; ++d) {
            HexDir dir = (HexDir)d;
            Cube nKey = {key.q + neighborOffsets[dir].q, key.r + neighborOffsets[dir].r, key.s + neighborOffsets[dir].s};
            
            auto it = cells.find(nKey);
            if (it == cells.end() || it->second.collapsed) continue;
            
            Cell& neighbor = it->second;
            std::set<std::string> allowed;
            std::map<std::pair<std::string, int>, bool> lookedUp;

            for (const auto& stateKey : cell.possibilities) {
                auto edges = rules.getStateEdges(stateKey);
                if (edges.find(dir) == edges.end()) continue;
                auto edgeInfo = edges.at(dir);
                
                if (lookedUp.count({edgeInfo.type, edgeInfo.level})) continue;
                lookedUp[{edgeInfo.type, edgeInfo.level}] = true;
                
                auto matches = rules.getByEdge(edgeInfo.type, getOpposite(dir), edgeInfo.level);
                for (const auto& m : matches) allowed.insert(m);
            }

            bool changed = false;
            for (auto neighborState = neighbor.possibilities.begin(); neighborState != neighbor.possibilities.end(); ) {
                if (!allowed.count(*neighborState)) {
                    trail.push_back({nKey, *neighborState});
                    neighborState = neighbor.possibilities.erase(neighborState);
                    changed = true;
                } else {
                    ++neighborState;
                }
            }

            if (neighbor.possibilities.empty()) return false;
            if (changed) propagationStack.push_back(nKey);
        }
    }
    return true;
}

Cube Solver::findLowestEntropyCell() {
    float minEntropy = 1e9f;
    Cube minKey = {0, 0, 0};
    bool found = false;

    for (auto const& [key, cell] : cells) {
        if (!cell.collapsed) {
            float e = cell.getEntropy();
            if (e < minEntropy) {
                minEntropy = e; minKey = key; found = true;
            }
        }
    }
    return found ? minKey : Cube{999, 999, 999}; 
}

bool Solver::collapseWithExclusions(const Cube& key, std::set<std::string>& excludeSet) {
    Cell& cell = cells.at(key);
    std::vector<std::string> available;
    for (const auto& p : cell.possibilities) if (!excludeSet.count(p)) available.push_back(p);
    
    if (available.empty()) return false;

    std::vector<int> weights;
    int total = 0;
    for (const auto& k : available) {
        int type = std::stoi(k.substr(0, k.find('_')));
        int w = tileList[type].weight;
        weights.push_back(w);
        total += w;
    }

    int r = rand() % total;
    std::string selected;
    for (size_t i = 0; i < available.size(); ++i) {
        r -= weights[i];
        if (r < 0) { selected = available[i]; break; }
    }
    if (selected.empty()) selected = available.front();

    excludeSet.insert(selected);
    
    auto parts = [](std::string k) {
        size_t p1 = k.find('_');
        size_t p2 = k.find('_', p1+1);
        return TileState{std::stoi(k.substr(0, p1)), std::stoi(k.substr(p1+1, p2-p1-1)), std::stoi(k.substr(p2+1))};
    };
    
    TileState state = parts(selected);
    cell.collapse(state);
    propagationStack.push_back(key);
    collapseOrder.push_back(state);
    
    if (tileList[state.type].preventChaining) pruneChaining(key, state.type);
    return true;
}

void Solver::pruneChaining(const Cube& key, int type) {
    std::string prefix = std::to_string(type) + "_";
    for (int d = 0; d < 6; ++d) {
        Cube nKey = {key.q + neighborOffsets[(HexDir)d].q, key.r + neighborOffsets[(HexDir)d].r, key.s + neighborOffsets[(HexDir)d].s};
        auto it = cells.find(nKey);
        if (it == cells.end() || it->second.collapsed) continue;
        
        bool changed = false;
        for (auto state = it->second.possibilities.begin(); state != it->second.possibilities.end(); ) {
            if (state->compare(0, prefix.size(), prefix) == 0) {
                trail.push_back({nKey, *state});
                state = it->second.possibilities.erase(state);
                changed = true;
            } else ++state;
        }
        if (changed) propagationStack.push_back(nKey);
    }
}

bool Solver::backtrack() {
    if (decisions.empty()) return false;
    Decision decision = decisions.back();
    decisions.pop_back();

    for (size_t i = trail.size(); i > decision.trailStart; --i) {
        const auto& entry = trail[i-1];
        cells.at(entry.key).possibilities.insert(entry.stateKey);
    }
    trail.resize(decision.trailStart);

    Cell& cell = cells.at(decision.targetKey);
    cell.possibilities = decision.prevPossibilities;
    cell.collapsed = false;

    collapseOrder.resize(decision.collapseOrderLen);
    propagationStack.clear();
    
    if (collapseWithExclusions(decision.targetKey, decision.triedStates)) {
        decisions.push_back(decision);
        return propagate() || backtrack();
    }
    return backtrack();
}

bool Solver::solve(int /*radius*/) {
    // init is now called externally to allow forceCollapse
    while (true) {
        Cube target = findLowestEntropyCell();
        if (target.q == 999) return true;

        decisions.push_back({target, cells.at(target).possibilities, trail.size(), collapseOrder.size(), {}});
        if (!collapseWithExclusions(target, decisions.back().triedStates)) return false;
        
        if (!propagate()) {
            if (!backtrack()) return false;
        }
    }
}

std::map<Cube, TileState> Solver::getResult() const {
    std::map<Cube, TileState> res;
    for (auto const& [key, cell] : cells) if (cell.collapsed) res[key] = cell.tile;
    return res;
}

bool Solver::forceCollapse(const Cube& key, const TileState& state) {
    auto it = cells.find(key);
    if (it != cells.end()) {
        it->second.collapse(state);
        propagationStack.push_back(key);
        return propagate();
    }
    return true;
}

} // namespace HexWFC

// HexWorld static data and main function
const std::vector<HexWFC::TileDef> HexWorld::TILE_LIST = {
    // Base
    {"GRASS", "hex/tiles/base/hex_grass.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "grass"}, {HexWFC::HexDir::NW, "grass"}}, 800, {}, 0, false},
    {"WATER", "hex/tiles/base/hex_water.gltf", {{HexWFC::HexDir::NE, "water"}, {HexWFC::HexDir::E, "water"}, {HexWFC::HexDir::SE, "water"}, {HexWFC::HexDir::SW, "water"}, {HexWFC::HexDir::W, "water"}, {HexWFC::HexDir::NW, "water"}}, 400, {}, 0, false},
    
    // Roads
    {"ROAD_A", "hex/tiles/roads/hex_road_A.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "road"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 50, {}, 0, false},
    {"ROAD_B", "hex/tiles/roads/hex_road_B.gltf", {{HexWFC::HexDir::NE, "road"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 20, {}, 0, false},
    {"ROAD_D", "hex/tiles/roads/hex_road_D.gltf", {{HexWFC::HexDir::NE, "road"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "road"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},
    {"ROAD_E", "hex/tiles/roads/hex_road_E.gltf", {{HexWFC::HexDir::NE, "road"}, {HexWFC::HexDir::E, "road"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},
    {"ROAD_F", "hex/tiles/roads/hex_road_F.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "road"}, {HexWFC::HexDir::SE, "road"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},
    {"ROAD_END", "hex/tiles/roads/hex_road_M.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "road"}, {HexWFC::HexDir::NW, "grass"}}, 2, {}, 0, true},

    // Rivers
    {"RIVER_A", "hex/tiles/rivers/hex_river_A.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "river"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 40, {}, 0, false},
    {"RIVER_B", "hex/tiles/rivers/hex_river_B.gltf", {{HexWFC::HexDir::NE, "river"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 40, {}, 0, false},
    {"RIVER_D", "hex/tiles/rivers/hex_river_D.gltf", {{HexWFC::HexDir::NE, "river"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "river"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},
    {"RIVER_E", "hex/tiles/rivers/hex_river_E.gltf", {{HexWFC::HexDir::NE, "river"}, {HexWFC::HexDir::E, "river"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},
    {"RIVER_F", "hex/tiles/rivers/hex_river_F.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "river"}, {HexWFC::HexDir::SE, "river"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},

    // Coasts
    {"COAST_A", "hex/tiles/coast/hex_coast_A.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "coast"}, {HexWFC::HexDir::SE, "water"}, {HexWFC::HexDir::SW, "coast"}, {HexWFC::HexDir::W, "grass"}, {HexWFC::HexDir::NW, "grass"}}, 80, {}, 0, false},
    {"COAST_B", "hex/tiles/coast/hex_coast_B.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "coast"}, {HexWFC::HexDir::SE, "water"}, {HexWFC::HexDir::SW, "water"}, {HexWFC::HexDir::W, "coast"}, {HexWFC::HexDir::NW, "grass"}}, 60, {}, 0, false},
    {"COAST_C", "hex/tiles/coast/hex_coast_C.gltf", {{HexWFC::HexDir::NE, "coast"}, {HexWFC::HexDir::E, "water"}, {HexWFC::HexDir::SE, "water"}, {HexWFC::HexDir::SW, "water"}, {HexWFC::HexDir::W, "coast"}, {HexWFC::HexDir::NW, "grass"}}, 60, {}, 0, false},
    {"COAST_D", "hex/tiles/coast/hex_coast_D.gltf", {{HexWFC::HexDir::NE, "water"}, {HexWFC::HexDir::E, "water"}, {HexWFC::HexDir::SE, "water"}, {HexWFC::HexDir::SW, "water"}, {HexWFC::HexDir::W, "coast"}, {HexWFC::HexDir::NW, "coast"}}, 60, {}, 0, true},
    {"COAST_E", "hex/tiles/coast/hex_coast_E.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "coast"}, {HexWFC::HexDir::SW, "coast"}, {HexWFC::HexDir::W, "grass"}, {HexWFC::HexDir::NW, "grass"}}, 50, {}, 0, true},

    // Crossings
    {"RIVER_CROSSING_A", "hex/tiles/rivers/hex_river_crossing_A.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "river"}, {HexWFC::HexDir::SE, "road"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "road"}}, 5, {}, 0, true},
    {"RIVER_CROSSING_B", "hex/tiles/rivers/hex_river_crossing_B.gltf", {{HexWFC::HexDir::NE, "road"}, {HexWFC::HexDir::E, "river"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "road"}, {HexWFC::HexDir::W, "river"}, {HexWFC::HexDir::NW, "grass"}}, 5, {}, 0, true},

    // Slopes
    {"GRASS_SLOPE_HIGH", "hex/tiles/base/hex_grass_sloped_high.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "grass"}, {HexWFC::HexDir::NW, "grass"}}, 40, {HexWFC::HexDir::NE, HexWFC::HexDir::E, HexWFC::HexDir::SE}, 2, false},
    {"GRASS_SLOPE_LOW", "hex/tiles/base/hex_grass_sloped_low.gltf", {{HexWFC::HexDir::NE, "grass"}, {HexWFC::HexDir::E, "grass"}, {HexWFC::HexDir::SE, "grass"}, {HexWFC::HexDir::SW, "grass"}, {HexWFC::HexDir::W, "grass"}, {HexWFC::HexDir::NW, "grass"}}, 40, {HexWFC::HexDir::NE, HexWFC::HexDir::E, HexWFC::HexDir::SE}, 1, false},
};

void HexWorld::generate(Game& game) {
    int radius = 18; // Increased from 10 to 18 to enlarge the map
    HexWFC::AdjacencyRules rules = HexWFC::AdjacencyRules::fromTileDefinitions(TILE_LIST);
    HexWFC::Solver solver(TILE_LIST, rules);
    
    std::srand(game.getWorldSeed());
    solver.init(radius);
    
    // Convert GRASS and WATER types correctly by looking them up in TILE_LIST
    int T_GRASS = 0;
    int T_WATER = 1;
    for (size_t i = 0; i < TILE_LIST.size(); ++i) {
        if (TILE_LIST[i].name == "GRASS") T_GRASS = (int)i;
        if (TILE_LIST[i].name == "WATER") T_WATER = (int)i;
    }
    
    std::cout << "[HexWorld] Seeding WFC constraints..." << std::endl;
    // Central landmass constraint
    solver.forceCollapse(HexWFC::Cube(0, 0, 0), HexWFC::TileState(T_GRASS, 0, 0));
    
    // Pick one random edge to be the starting point of the ocean, like reference implementation
    // This allows the land to expand naturally instead of being squeezed by a full water perimeter
    HexWFC::Cube dirs[6] = {{1,-1,0}, {1,0,-1}, {0,1,-1}, {-1,1,0}, {-1,0,1}, {0,-1,1}};
    int dIndex = std::rand() % 6;
    HexWFC::Cube d = dirs[dIndex];
    HexWFC::Cube d2 = dirs[(dIndex + 1) % 6];
    int half = radius / 2;
    int water_q = d.q * (radius - half) + d2.q * half;
    int water_r = d.r * (radius - half) + d2.r * half;
    int water_s = d.s * (radius - half) + d2.s * half;
    
    solver.forceCollapse(HexWFC::Cube(water_q, water_r, water_s), HexWFC::TileState(T_WATER, 0, 0));
    
    std::cout << "[HexWorld] Generating WFC map with radius " << radius << "..." << std::endl;
    
    if (solver.solve(radius)) {
        auto result = solver.getResult();
        const float SQRT3 = 1.73205f;
        for (auto const& [coord, state] : result) {
            float x = 2.0f * (coord.q + coord.r / 2.0f);
            float z = SQRT3 * coord.r;
            float y = state.level * 0.5f; // Level height is 0.5 units in the reference grid
            float rotY = -state.rotation * (3.14159f / 3.0f); // IMPORTANT: Negative rotation to match C++ logical HexDir to ThreeJS CCW Y-axis!
            
            std::string mesh = TILE_LIST[state.type].mesh;
            game.createStaticEntity(x, y, z, 0.f, rotY, 0.f, 1.0f, -1, mesh);

            // Spawn decorations naturally on flat grass tiles only (to avoid floating/clipping on slopes)
            std::string tileName = TILE_LIST[state.type].name;
            if (tileName == "GRASS" && std::rand() % 100 < 15) {
                float offX = ((std::rand() % 100) / 100.0f - 0.5f) * 0.8f;
                float offZ = ((std::rand() % 100) / 100.0f - 0.5f) * 0.8f;
                // Surface of the flat tile is exactly at y (level * 0.5f)
                float decY = y;
                
                int rndDec = std::rand() % 10;
                std::string decMesh;
                float scale = 1.0f; // Adjusted to Normal size
                
                if (rndDec < 4) {
                    decMesh = "Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_01.glb";
                    scale = 0.2f;
                } else if (rndDec < 7) {
                    decMesh = "Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb";
                    scale = 0.15f;
                } else if (rndDec < 8) {
                    decMesh = "Flower_Group.glb";
                    scale = 0.25f;
                } else {
                    decMesh = "tulip 3.glb";
                    scale = 0.3f;
                }
                
                float decRot = (std::rand() % 360) * 3.14159f / 180.0f;
                game.createStaticEntity(x + offX, decY, z + offZ, 0.f, decRot, 0.f, scale, -1, decMesh);
            }
        }

        // --- 3-HEX CAMP GENERATION ---
        std::vector<HexWFC::Cube> possibleCamps;
        for (auto const& [coord, state] : result) {
            std::string tileName = TILE_LIST[state.type].name;
            if (tileName == "GRASS") {
                float x = 2.0f * (coord.q + coord.r / 2.0f);
                float z = SQRT3 * coord.r;
                
                // Exclude very center zone to give space to initial players
                if (std::sqrt(x*x + z*z) > 5.0f) {
                    possibleCamps.push_back(coord);
                }
            }
        }
        
        std::shuffle(possibleCamps.begin(), possibleCamps.end(), std::default_random_engine(game.getWorldSeed()));
        
        game.worldCampCount = 0;
        const float MIN_SEP = 18.0f;
        int targetCamps = 6; // Max 6 because worldCamp arrays are hardcoded to 6 in packets
        
        HexWFC::Cube dirs[6] = {{1,-1,0}, {1,0,-1}, {0,1,-1}, {-1,1,0}, {-1,0,1}, {0,-1,1}};
        std::set<HexWFC::Cube> usedCampHexes;
        static const char* factionColors[] = {"blue", "green", "neutral", "red", "yellow"};
        static const char* buildingTypes[] = {
            "building_barracks", "building_home_A", "building_market", 
            "building_mine", "building_tavern", "building_watermill",
            "building_well", "building_church", "building_blacksmith"
        };
        
        for (const auto& center : possibleCamps) {
            if (game.worldCampCount >= targetCamps) break;
            
            // Need exactly 6 neighbors to form a 7-hex cluster (center + 6 neighbors)
            std::vector<HexWFC::Cube> validNeighbors;
            for (int d = 0; d < 6; ++d) {
                HexWFC::Cube nKey = {center.q + dirs[d].q, center.r + dirs[d].r, center.s + dirs[d].s};
                auto it = result.find(nKey);
                if (it != result.end() && TILE_LIST[it->second.type].name == "GRASS" && !usedCampHexes.count(nKey)) {
                    validNeighbors.push_back(nKey);
                }
            }
            
            if (validNeighbors.size() == 6) {
                float cx = 2.0f * (center.q + center.r / 2.0f);
                float cz = SQRT3 * center.r;
                float cy = result.at(center).level * 0.5f;
                
                bool ok = true;
                for (int j = 0; j < game.worldCampCount; ++j) {
                    float dx = cx - game.worldCampX[j];
                    float dz = cz - game.worldCampZ[j];
                    if (std::sqrt(dx*dx + dz*dz) < MIN_SEP) {
                        ok = false; break;
                    }
                }
                
                if (ok && !usedCampHexes.count(center)) {
                    game.worldCampX[game.worldCampCount] = cx;
                    game.worldCampZ[game.worldCampCount] = cz;
                    game.addCampTyped<Basic>(cx, cy, cz, false); // false = do not spawn legacy decorations
                    
                    static const char* activeFactions[] = {"blue", "green", "red", "yellow"};
                    const char* faction = activeFactions[std::rand() % 4];
                    std::string factionSuffix = "_" + std::string(faction);
                    
                    // Main castle at the center of the camp
                    float crot = (std::rand() % 6) * (3.14159f / 3.0f);
                    std::string castlePath = "medieval/" + std::string(faction) + "/building_castle" + factionSuffix + ".gltf";
                    game.createStaticEntity(cx, cy, cz, 0.f, crot, 0.f, 0.5f, 0, castlePath);
                    usedCampHexes.insert(center);
                    
                    // All 6 surrounding neighbors populated with buildings
                    for (int n = 0; n < 6; n++) {
                        HexWFC::Cube nC = validNeighbors[n];
                        float nx = 2.0f * (nC.q + nC.r / 2.0f);
                        float nz = SQRT3 * nC.r;
                        float ny = result.at(nC).level * 0.5f;
                        float nrot = (std::rand() % 6) * (3.14159f / 3.0f);
                        
                        const char* type = buildingTypes[std::rand() % 9];
                        std::string bPath = "medieval/" + std::string(faction) + "/" + std::string(type) + factionSuffix + ".gltf";
                        
                        game.createStaticEntity(nx, ny, nz, 0.f, nrot, 0.f, 0.5f, 0, bPath);
                        usedCampHexes.insert(nC);
                    }
                    
                    game.worldCampCount++;
                    std::cout << "[HexWorld] Placed camp " << game.worldCampCount << " of " << targetCamps << " at (" << cx << "," << cz << ") with faction " << faction << std::endl;
                }
            }
        }
    } else {
        std::cerr << "[HexWorld] WFC solver failed to find a valid solution!" << std::endl;
    }
}
