#include "game/core/terrain/Masks.hpp"
#include "game/core/terrain/Noise.hpp"
#include <cmath>
#include <cstring>
#include <algorithm>

namespace terrain {

// applique un masque d'élévation sur les cellules land avant le solveur wfc.
void MaskModule::applyRelief(const std::vector<ZoneType>& zones,
                             std::vector<BitSet>& possible,
                             std::vector<int>& counts) const {
    const int stateCount = (int)m_ctx.states.size();
    NoiseModule noiseGen(m_ctx.seed);

    for (int i = 0; i < (int)m_ctx.coords.size(); i++) {
        // on ignore les zones océaniques (gérées par applyWater)
        if (zones[i] != ZoneType::LAND) continue;

        // fbm basse fréquence : grandes formes, pas de collines pixel par pixel
        float elevRaw = noiseGen.fbm(m_ctx.coords[i].q * 0.03f, m_ctx.coords[i].r * 0.03f, 2);

        // atténuation quadratique : s'annule à dnorm ≥ 0.42 - côtes et petites îles plates
        // cela garantit que les bords de l'île restent au niveau de la mer
        float dNorm = (float)hexDist(m_ctx.coords[i].q, m_ctx.coords[i].r) / (float)std::max(1, m_ctx.radius);
        float fade  = std::max(0.0f, 1.0f - dNorm / 0.42f);
        fade        = fade * fade;

        float elev = elevRaw * fade;

        // seuils élevés : peu de surface en hauteur, sommets rares
        // définit le niveau maximum autorisé pour la tuile à cette coordonnée
        int policy = 0;
        if      (elev > 0.56f) policy = 3; // sommets
        else if (elev > 0.44f) policy = 2; // versants
        else if (elev > 0.32f) policy = 1; // piedmont

        // élagage des états wfc qui dépassent la politique d'altitude
        for (int s = 0; s < stateCount; s++) {
            if (!possible[i].test(s)) continue;
            if (m_ctx.states[s].level > policy) {
                possible[i].reset(s);
                counts[i]--;
            }
        }

        // secours si le masque est trop restrictif : on autorise l'herbe plate de base
        if (counts[i] == 0) {
            for (int s = 0; s < stateCount; s++) {
                if (m_ctx.states[s].type == cst::T_GRASS && m_ctx.slopeTypes[s] == 0 && m_ctx.states[s].level == 0) {
                    possible[i].set(s);
                    counts[i]++;
                }
            }
        }
    }
}

// restreint les tuiles disponibles pour les cellules land avant le solveur wfc.
void MaskModule::applyWater(const std::vector<ZoneType>& zones,
                           std::vector<BitSet>& possible,
                           std::vector<int>& counts) const {
    const int stateCount = (int)m_ctx.states.size();

    for (int i = 0; i < (int)m_ctx.coords.size(); i++) {
        // on se concentre sur les terres (le centre des îles)
        if (zones[i] != ZoneType::LAND) continue;

        // vérification de la proximité de l'océan
        bool coastal = false;
        for (int d = 0; d < 6 && !coastal; d++) {
            int ni = m_ctx.getCoordIndex(m_ctx.coords[i].q + kAxialDirs[d].q,
                                         m_ctx.coords[i].r + kAxialDirs[d].r);
            if (ni >= 0 && zones[ni] != ZoneType::LAND) coastal = true;
        }

        // interdiction de l'eau à l'intérieur des terres
        // et interdiction des côtes si on n'est pas au bord de l'océan
        for (int s = 0; s < stateCount; s++) {
            if (!possible[i].test(s)) continue;
            const char* nm = TILES[m_ctx.states[s].type].name;
            bool isWater = std::strstr(nm, "WATER") != nullptr;
            bool isCoast = std::strstr(nm, "COAST") != nullptr;
            if (isWater || (isCoast && !coastal)) {
                possible[i].reset(s); counts[i]--;
            }
        }

        // sécurité : évite de bloquer la génération si les contraintes s'annulent
        if (counts[i] == 0) {
            for (int s = 0; s < stateCount; s++) {
                if (m_ctx.states[s].type == cst::T_GRASS &&
                    m_ctx.slopeTypes[s] == 0 && m_ctx.states[s].level == 0) {
                    possible[i].set(s); counts[i]++;
                }
            }
        }
    }
}

} // namespace terrain
