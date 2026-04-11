#include "game/core/terrain/Biomes.hpp"
#include "game/core/terrain/Noise.hpp"
#include <cstring>
#include <algorithm>

namespace terrain {

// calcul des variations environnementales (biomes)
uint8_t BiomeModule::compute(int i, const StateInfo& s) const {
    const int radius = m_ctx.radius;
    NoiseModule noiseGen(m_ctx.seed);

    // facteur de latitude (froid au nord)
    // plus la coordonnée r est négative, plus on est au nord (en haut du disque)
    float northFactor = std::max(0.0f, -(float)m_ctx.coords[i].r / (float)std::max(1, radius)); 
    
    // micro-relief pour le placement de la neige
    // utilise une haute fréquence pour simuler les sommets escarpés
    float elevNoise = noiseGen.fbm(m_ctx.coords[i].q * 0.06f, m_ctx.coords[i].r * 0.06f, 2); 
    
    // zones de végétation (saisonalité)
    // définit si une zone est plutôt fleurie, sèche ou standard
    float seasNoise = noiseGen.fbm(m_ctx.coords[i].q * 0.08f + 12.3f, m_ctx.coords[i].r * 0.08f + 45.6f, 2); 

    uint8_t biome = 0; // index du biome par défaut (été/standard)
    
    // seuillage du bruit de saisonnalité
    if      (seasNoise > 0.55f) biome = 2; // automne
    else if (seasNoise > 0.35f) biome = 1; // été (plus lush)

    // logique de neige : réservée aux hautes latitudes et sommets, exclut l'eau
    // on identifie les tuiles d'eau ou de côte pour éviter d'y mettre du blanc
    bool isWaterOrCoast = (s.type == cst::T_WATER) ||
                           (std::strstr(TILES[s.type].name, "COAST") != nullptr);
    
    // score combinant latitude et relief local
    float snowScore = northFactor * 0.75f + elevNoise * 0.25f;
    if (!isWaterOrCoast && snowScore > 0.55f) biome = 3; // neige

    return biome;
}

} // namespace terrain
