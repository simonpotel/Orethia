#ifndef HEXWORLD_HPP
#define HEXWORLD_HPP

#include <vector>
#include <string>
#include <map>
#include <set>
#include <memory>
#include <cmath>
#include <iostream>

class Game;

namespace HexWFC {

struct Cube {
    int q, r, s;
    Cube(int _q = 0, int _r = 0, int _s = 0) : q(_q), r(_r), s(_s) {}
    bool operator<(const Cube& other) const {
        if (q != other.q) return q < other.q;
        if (r != other.r) return r < other.r;
        return s < other.s;
    }
};

enum class HexDir { NE = 0, E, SE, SW, W, NW };

struct TileDef {
    std::string name;
    std::string mesh;
    std::map<HexDir, std::string> edges;
    int weight;
    std::vector<HexDir> highEdges;
    int levelIncrement;
    bool preventChaining;
};

struct TileState {
    int type;
    int rotation;
    int level;
    
    TileState(int t = 0, int r = 0, int l = 0) : type(t), rotation(r), level(l) {}
    
    bool operator<(const TileState& other) const {
        if (type != other.type) return type < other.type;
        if (rotation != other.rotation) return rotation < other.rotation;
        return level < other.level;
    }
    
    std::string toKey() const {
        return std::to_string(type) + "_" + std::to_string(rotation) + "_" + std::to_string(level);
    }
};

struct EdgeInfo {
    std::string type;
    int level;
};

class AdjacencyRules {
public:
    static AdjacencyRules fromTileDefinitions(const std::vector<TileDef>& tileList);
    
    std::map<HexDir, EdgeInfo> getStateEdges(const std::string& stateKey) const;
    const std::set<std::string>& getByEdge(const std::string& edgeType, HexDir dir, int level) const;

private:
    std::map<std::string, std::map<HexDir, EdgeInfo>> stateEdges;
    std::map<std::string, std::map<HexDir, std::map<int, std::set<std::string>>>> byEdge;
};

class Cell {
public:
    std::set<std::string> possibilities;
    bool collapsed = false;
    TileState tile = {0, 0, 0};
    
    Cell() = default;
    Cell(const std::vector<std::string>& allStates) : possibilities(allStates.begin(), allStates.end()) {}
    
    float getEntropy() const;
    void collapse(const TileState& state);
};

struct Decision {
    Cube targetKey;
    std::set<std::string> prevPossibilities;
    size_t trailStart;
    size_t collapseOrderLen;
    std::set<std::string> triedStates;
};

struct TrailEntry {
    Cube key;
    std::string stateKey;
};

class Solver {
public:
    Solver(const std::vector<TileDef>& tileList, const AdjacencyRules& rules);
    
    void init(int radius);
    bool solve(int radius);
    std::map<Cube, TileState> getResult() const;
    bool forceCollapse(const Cube& key, const TileState& state);

private:
    const std::vector<TileDef>& tileList;
    const AdjacencyRules& rules;
    std::map<Cube, Cell> cells;
    std::vector<std::string> allPossibleStates;
    
    std::vector<Cube> propagationStack;
    std::vector<TrailEntry> trail;
    std::vector<Decision> decisions;
    std::vector<TileState> collapseOrder;
    
    bool propagate();
    Cube findLowestEntropyCell();
    bool collapseWithExclusions(const Cube& key, std::set<std::string>& excludeSet);
    bool backtrack();
    void pruneChaining(const Cube& key, int type);
};

}

class HexWorld {
public:
    static void generate(Game& game);

private:
    static const std::vector<HexWFC::TileDef> TILE_LIST;
};

#endif
