#ifndef TERRAIN_HPP
#define TERRAIN_HPP

#include "game/core/terrain/Types.hpp"
#include "game/core/terrain/WFC.hpp"
#include "game/core/terrain/Zonemap.hpp"
#include "net/Message.hpp"
#include <map>
#include <string>
#include <vector>

namespace terrain {

// detailed performance and memory report
struct GenerationReport {
    std::vector<PacketMapTile> tiles;
    std::map<std::string, float> stepMs; // step name -> duration in ms
    float peakMemoryKb;                  // peak memory usage during generation in KB
};

// hexagonal map generation engine (orchestrator)
class TerrainGenerator {
public:
    TerrainGenerator(int seed, int radius, int satelliteIslandCount = SATELLITE_ISLAND_COUNT_DISABLED, const std::vector<int>& biomePercents = {});

    // generate the complete map
    std::vector<PacketMapTile> generate();

    // generate with telemetry for tests/benchmarks
    GenerationReport generateWithReport();

private:
    int m_seed;           
    int m_radius;         
    int m_satelliteIslandCount;
    std::vector<int> m_biomePercents;

    std::vector<AxialCell>  m_coords;     
    std::vector<int>        m_coordIndex; 
    std::vector<StateInfo>  m_states;     
    std::vector<int>        m_slopeTypes; 
    std::vector<BitSet>     m_compat;     
    std::vector<Decision>   m_decisions;  
    std::vector<TrailEntry> m_trail;      

    // phase de démarrage : construit les bibliothèques d'états
    void setupStates();
    void setupCompatibility();
};

} // namespace terrain

#endif
