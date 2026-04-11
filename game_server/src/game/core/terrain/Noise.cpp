#include "game/core/terrain/Noise.hpp"
#include <cmath>
#include <random>
#include <vector>

namespace terrain {

// interpolation linéaire entre a et b par le facteur t
static float lerp(float a, float b, float t) {
    return a + t * (b - a);
}

// interpolation lisse (sigmoidale) entre 0 et 1
static float smoothstep(float t) { 
    return t * t * (3.0f - 2.0f * t); 
}

// hachage 2d déterministe utilisant la bibliothèque standard (seed_seq)
// permet de combiner seed, x et y sans nombres magiques arbitraires dans notre code
static float hash2(int seed, int x, int y) {
    std::seed_seq ss{seed, x, y};
    uint32_t output = 0;
    ss.generate(&output, &output + 1);
    
    // transformation du bitset en un flottant [0, 1]
    return (float)output / (float)std::numeric_limits<uint32_t>::max();
}

// bruit de valeur 2d simple avec interpolation bilinéaire
static float valueNoise2D(int seed, float x, float y) {
    int   x0 = (int)std::floor(x), y0 = (int)std::floor(y);
    float sx  = smoothstep(x - x0), sy = smoothstep(y - y0);
    
    // valeurs aux 4 coins du carré unitaire
    float n00 = hash2(seed, x0,     y0), n10 = hash2(seed, x0+1, y0);
    float n01 = hash2(seed, x0,     y0+1), n11 = hash2(seed, x0+1, y0+1);
    
    // interpolation sur l'axe x puis sur l'axe y
    float a = lerp(n00, n10, sx);
    float b = lerp(n01, n11, sx);
    return lerp(a, b, sy);
}

// fbm : accumulation d'octaves, chaque octave double la fréquence et coupe l'amplitude
// permet de créer des formes naturelles fractales
float NoiseModule::fbm(float x, float y, int octaves) const {
    float amp = 0.5f, freq = 1.0f, sum = 0.0f, norm = 0.0f;
    for (int i = 0; i < octaves; i++) {
        sum  += valueNoise2D(m_seed + i, x * freq, y * freq) * amp;
        norm += amp; // normalisation pour rester entre 0 et 1
        amp  *= 0.5f;
        freq *= 2.0f;
    }
    return norm > 0.0f ? sum / norm : 0.0f;
}

} // namespace terrain
