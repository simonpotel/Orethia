#ifndef GAME_WORLD_BIOME_HPP
#define GAME_WORLD_BIOME_HPP

#include <cstddef>
#include <cstdint>

namespace game::world {

// correspond à PacketMapTile.biome et à la sortie de terrain::BiomeModule
enum class BiomeId : uint8_t {
    PLAINS = 0, // tuiles par défaut (grass standard)
    LUSH   = 1, // zones végétales denses (été fleuri)
    AUTUMN = 2, // feuillage automnal
    SNOW   = 3, // hautes latitudes et sommets
    COUNT  = 4,
};

// descripteur d'un asset décoratif (mesh client + modulations d'échelle)
struct BiomeAsset {
    const char* model;    // chemin relatif côté client (ex: "Assets Nature/.../foo.glb")
    float       minScale; // échelle minimale appliquée lors du spawn
    float       maxScale; // échelle maximale appliquée lors du spawn
    int         weight;   // poids pondéré pour le tirage au sort
};

// pool d'assets d'une catégorie (trees, bushes, etc.) stocké comme vue sur un tableau statique
struct BiomeAssetPool {
    const BiomeAsset* data;
    std::size_t       count;
};

// patch : sous-zone d'un biome avec son propre profil de densités.
// le bruit cohérent attribue un patch à chaque tuile pour créer des forêts,
// des prairies, des champs de fleurs ou des sols dénudés alternés.
struct BiomePatch {
    const char* name;
    float weight; // poids relatif d'apparition (somme arbitraire à l'intérieur d'un biome)
    // densités moyennes par catégorie (entités attendues par tuile)
    float treeDensity;
    float bushDensity;
    float flowerDensity;
    float grassDensity;
    float rockDensity;
    float propDensity;
};

// vue typée sur la liste des patches d'un biome
struct BiomePatchList {
    const BiomePatch* data;
    std::size_t       count;
};

// paramètres statiques d'un biome : multiplicateurs par catégorie + pools + patches.
// les multiplicateurs permettent d'ajuster le pourcentage global d'un groupe (arbres,
// buissons, fleurs, rochers...) sans toucher aux densités fines des patches.
struct BiomeDef {
    const char* name;

    // multiplicateurs globaux par catégorie (1.0 = inchangé, 0.0 = désactivé).
    // appliqués au-dessus des densités définies par chaque patch.
    float treeMultiplier;
    float bushMultiplier;
    float flowerMultiplier;
    float grassMultiplier;
    float rockMultiplier;
    float propMultiplier;

    // patches procéduraux qui définissent l'identité visuelle locale
    BiomePatchList patches;

    // pools d'assets partagés par tous les patches du biome
    BiomeAssetPool trees;
    BiomeAssetPool bushes;
    BiomeAssetPool flowers;
    BiomeAssetPool grass;
    BiomeAssetPool rocks;
    BiomeAssetPool props;
};

// accès à la définition d'un biome (biome inconnu -> PLAINS)
const BiomeDef& getBiomeDef(BiomeId id);

// conversion sûre depuis la valeur réseau
inline BiomeId biomeFromByte(uint8_t v) {
    return (v < static_cast<uint8_t>(BiomeId::COUNT)) ? static_cast<BiomeId>(v) : BiomeId::PLAINS;
}

// sélectionne le patch d'un biome via une valeur normalisée [0,1) (typiquement issue d'un fbm).
// renvoie nullptr seulement si le biome n'a aucun patch défini.
const BiomePatch* selectPatch(const BiomeDef& def, float noise01);

} // namespace game::world

#endif
