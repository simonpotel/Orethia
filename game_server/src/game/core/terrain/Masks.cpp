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

    const int cellCount = (int)m_ctx.coords.size();
    std::vector<float> elevField(cellCount, 0.0f);
    std::vector<int>   rawPolicy(cellCount, 0);

    for (int i = 0; i < cellCount; i++) {
        if (zones[i] != ZoneType::LAND) continue;
        float lo = noiseGen.fbm(m_ctx.coords[i].q * 0.018f + 11.3f, m_ctx.coords[i].r * 0.018f + 4.7f, 3);
        float hi = noiseGen.fbm(m_ctx.coords[i].q * 0.055f + 0.0f,  m_ctx.coords[i].r * 0.055f + 0.0f,  2);
        float elevRaw = lo * 0.7f + hi * 0.3f;

        float dNorm = (float)hexDist(m_ctx.coords[i].q, m_ctx.coords[i].r) / (float)std::max(1, m_ctx.radius);
        float fade  = std::max(0.0f, 1.0f - dNorm / 0.48f);
        fade        = fade * fade;

        elevField[i] = elevRaw * fade;
    }

    for (int pass = 0; pass < 2; pass++) {
        std::vector<float> next(elevField);
        for (int i = 0; i < cellCount; i++) {
            if (zones[i] != ZoneType::LAND) continue;
            float sum = elevField[i] * 2.0f;
            float w = 2.0f;
            for (int d = 0; d < 6; d++) {
                int ni = m_ctx.getCoordIndex(m_ctx.coords[i].q + kAxialDirs[d].q,
                                             m_ctx.coords[i].r + kAxialDirs[d].r);
                if (ni >= 0 && zones[ni] == ZoneType::LAND) {
                    sum += elevField[ni];
                    w += 1.0f;
                }
            }
            next[i] = sum / w;
        }
        elevField.swap(next);
    }

    for (int i = 0; i < cellCount; i++) {
        if (zones[i] != ZoneType::LAND) continue;
        float elev = elevField[i];

        int policy = 0;
        if      (elev > 0.60f) policy = 3;
        else if (elev > 0.48f) policy = 2;
        else if (elev > 0.34f) policy = 1;
        rawPolicy[i] = policy;
    }

    for (int i = 0; i < cellCount; i++) {
        if (zones[i] != ZoneType::LAND) continue;
        int policy = rawPolicy[i];
        int maxN = policy;
        for (int d = 0; d < 6; d++) {
            int ni = m_ctx.getCoordIndex(m_ctx.coords[i].q + kAxialDirs[d].q,
                                         m_ctx.coords[i].r + kAxialDirs[d].r);
            if (ni >= 0 && zones[ni] == ZoneType::LAND) {
                if (rawPolicy[ni] > maxN) maxN = rawPolicy[ni];
            }
        }
        if (maxN - policy >= 2) policy = maxN - 1;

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
