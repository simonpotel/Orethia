#ifndef HITBOX_DATA_HPP
#define HITBOX_DATA_HPP

#include <array>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <string_view>

struct AnimHitbox {
    float halfX;
    float halfY;
    float halfZ;
};

// fnv-1a 64 bits, résolu à la compilation
constexpr uint64_t fnv1a(std::string_view s) noexcept {
    uint64_t h = 0xcbf29ce484222325ULL;
    for (char c : s) {
        h ^= static_cast<uint64_t>(static_cast<unsigned char>(c));
        h *= 0x100000001b3ULL;
    }
    return h;
}

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROCK_ARCHES_ROCK_ARCH_04_HITBOXES = {{
    { 10.06845558549935f, 4.983773445280157f, 4.534352068606758f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_L_03_HITBOXES = {{
    { 1.1999111771583557f, 1.233130346736719f, 1.066325258216669f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_11_HITBOXES = {{
    { 0.6845526397228241f, 0.38862161173351306f, 0.5972509218645861f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_16_HITBOXES = {{
    { 0.3849999913945794f, 0.7452255838071072f, 0.3850001432503749f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_01_HITBOXES = {{
    { 0.25421082973480225f, 0.9840728785224839f, 0.23265752897938924f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_STUMPS_OAK_STUMP_01_HITBOXES = {{
    { 0.3167817903284327f, 0.6742527515646437f, 0.3835389519102599f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_M_04_HITBOXES = {{
    { 4.342989099703971f, 4.3464379918613085f, 2.791443844031467f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_S_01_HITBOXES = {{
    { 1.1401428563860905f, 0.884021690026356f, 1.0385356702992008f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_M_01_HITBOXES = {{
    { 2.6927090615173626f, 3.7474427289940393f, 2.1071605448167494f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_01_HITBOXES = {{
    { 0.4510598844797933f, 1.3257353937510328f, 0.5716204394459271f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_06_HITBOXES = {{
    { 0.21712385645976973f, 0.7699281701123023f, 0.21632613551971963f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_ACACIA_TREES_ACACIA_TREE_NOLEAVES_CRK_L_SNOW_03_HITBOXES = {{
    { 6.039953249395936f, 5.573876837597335f, 3.5789371544045103f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_ACACIA_TREES_ACACIA_TREE_L_SNOW_04_HITBOXES = {{
    { 4.931372570439294f, 6.026724815470142f, 3.77810532837719f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_S_SNOW_03_HITBOXES = {{
    { 1.1341540273840565f, 1.5217727394886083f, 0.8045752610123853f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_WITH_BOTTOMS_FIR_TREES_FIR_TREE_M_SNOW_BT_06_HITBOXES = {{
    { 1.636630365029788f, 3.7610849577989818f, 1.8382123811496278f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_WITH_BOTTOMS_FIR_TREES_FIR_TREE_S_SNOW_BT_06_HITBOXES = {{
    { 0.21712385645976973f, 0.7699281701123011f, 0.2163261259829754f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_01_HITBOXES = {{
    { 0.1318877451121807f, 0.410325344129494f, 0.1403148169061454f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_02_HITBOXES = {{
    { 0.20979011803865433f, 0.40327370289243014f, 0.21582246694243704f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_03_HITBOXES = {{
    { 0.2916546165943146f, 0.42178265870941034f, 0.2526226055754458f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_04_HITBOXES = {{
    { 0.2410884127020836f, 0.36541925042996615f, 0.22017252862582415f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_05_HITBOXES = {{
    { 0.22811129689216614f, 0.33985262026545393f, 0.24500179698225846f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_06_HITBOXES = {{
    { 0.1784655675292015f, 0.36630116840684873f, 0.13761628856742844f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_07_HITBOXES = {{
    { 0.1617140918970108f, 0.4125432293482663f, 0.16665672842344065f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_08_HITBOXES = {{
    { 0.2078804299235344f, 0.3285218675429257f, 0.20714877292460526f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_09_HITBOXES = {{
    { 0.2720767706632614f, 0.34229540407319564f, 0.26433370217342866f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_10_HITBOXES = {{
    { 0.2816920876502991f, 0.354379090340118f, 0.24762586397049857f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_11_HITBOXES = {{
    { 0.30156971514225006f, 0.32487181127565795f, 0.2518747106243937f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_01_HITBOXES = {{
    { 0.09522437676787376f, 0.23222824900154052f, 0.09818233984265505f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_02_HITBOXES = {{
    { 0.16681896895170212f, 0.21201752584638767f, 0.1964084905779617f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_03_HITBOXES = {{
    { 0.18094921112060547f, 0.24923443527783498f, 0.1745559397515212f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_04_HITBOXES = {{
    { 0.1634543277323246f, 0.21461670588865062f, 0.19602384720160743f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_05_HITBOXES = {{
    { 0.14955122955143452f, 0.22946114398139233f, 0.12596191770928616f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_06_HITBOXES = {{
    { 0.10387734696269035f, 0.2552853183192501f, 0.12825806376760102f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_07_HITBOXES = {{
    { 0.1731664463877678f, 0.1975866561951755f, 0.19488835392619352f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_08_HITBOXES = {{
    { 0.18247804045677185f, 0.27000048935616267f, 0.18694616288149607f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_09_HITBOXES = {{
    { 0.2023324817419052f, 0.267728369625728f, 0.23092088842622505f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_01_HITBOXES = {{
    { 0.12824930623173714f, 0.24271974780976935f, 0.09508576685011547f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_02_HITBOXES = {{
    { 0.1507149189710617f, 0.18973170241705128f, 0.14453750124565312f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_03_HITBOXES = {{
    { 0.14805585891008377f, 0.2289787831458922f, 0.07789990331267077f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_04_HITBOXES = {{
    { 0.13708334043622017f, 0.19539298950620318f, 0.07458759187646533f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_05_HITBOXES = {{
    { 0.1283983774483204f, 0.21514547376656049f, 0.12746620311164375f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_06_HITBOXES = {{
    { 0.12919477373361588f, 0.21426693841041217f, 0.09953864782274852f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_07_HITBOXES = {{
    { 0.1309303343296051f, 0.22101139548812582f, 0.10419331576321794f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_08_HITBOXES = {{
    { 0.1438828781247139f, 0.21061944331524782f, 0.10293305035231523f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_09_HITBOXES = {{
    { 0.16621452569961548f, 0.21996633497447976f, 0.19062113318042165f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_10_HITBOXES = {{
    { 0.1507149189710617f, 0.1824227833836118f, 0.14453750026363527f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_11_HITBOXES = {{
    { 0.17573143541812897f, 0.22136325003639667f, 0.17970404202178925f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_12_HITBOXES = {{
    { 0.13908891379833221f, 0.19013906662049493f, 0.11628474686923226f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_13_HITBOXES = {{
    { 0.1535794660449028f, 0.19852427745780407f, 0.1881611494215435f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_14_HITBOXES = {{
    { 0.12919477373361588f, 0.20084879866392918f, 0.11402373148651429f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_15_HITBOXES = {{
    { 0.17573144286870956f, 0.2054359014731473f, 0.1797040324312276f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_16_HITBOXES = {{
    { 0.1438828781247139f, 0.19766615620972405f, 0.1288936316144634f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_01_HITBOXES = {{
    { 0.0963644627481699f, 0.1644398698695032f, 0.09765808453038613f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_02_HITBOXES = {{
    { 0.11921719089150429f, 0.12335753913213031f, 0.11974699336279647f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_03_HITBOXES = {{
    { 0.1091214008629322f, 0.15322131643381193f, 0.09481462071027828f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_04_HITBOXES = {{
    { 0.1281495839357376f, 0.17557061178658812f, 0.08048661327038611f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_05_HITBOXES = {{
    { 0.09911283478140831f, 0.19025355138481131f, 0.09592759356499189f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_06_HITBOXES = {{
    { 0.10975857824087143f, 0.14236186128977465f, 0.11139955055836367f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_07_HITBOXES = {{
    { 0.1091214045882225f, 0.17533018628297078f, 0.11594798976717222f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_08_HITBOXES = {{
    { 0.12814372032880783f, 0.1773149223666645f, 0.08722571485154401f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_01_HITBOXES = {{
    { 0.07312036119401455f, 0.18401124808673414f, 0.07354763630513698f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_02_HITBOXES = {{
    { 0.0722242072224617f, 0.18795275118084553f, 0.08847100742043859f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_03_HITBOXES = {{
    { 0.10159982368350029f, 0.19964244610360507f, 0.05146962891063335f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_04_HITBOXES = {{
    { 0.09850166365504265f, 0.16121073764905025f, 0.09866684069081834f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_05_HITBOXES = {{
    { 0.09960007667541504f, 0.18266269566353446f, 0.06700354164328462f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_06_HITBOXES = {{
    { 0.0731203518807888f, 0.18739268409276683f, 0.13438654916549403f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_07_HITBOXES = {{
    { 0.09864261746406555f, 0.192277962024247f, 0.20739101027969054f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_08_HITBOXES = {{
    { 0.20696711540222168f, 0.1966952609525233f, 0.1863960840434938f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_09_HITBOXES = {{
    { 0.20940906554460526f, 0.15678332952162688f, 0.17741264050206607f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_10_HITBOXES = {{
    { 0.20940908044576645f, 0.17666186345439855f, 0.1872250926650733f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_01_HITBOXES = {{
    { 0.13527475856244564f, 0.2305382911994973f, 0.02797178299575244f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_02_HITBOXES = {{
    { 0.12911194935441017f, 0.22970941297372321f, 0.11740035012026764f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_03_HITBOXES = {{
    { 0.14347128197550774f, 0.2938300507126947f, 0.11235008258210614f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_04_HITBOXES = {{
    { 0.20477552711963654f, 0.28290595347354447f, 0.1226148554153207f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_05_HITBOXES = {{
    { 0.24611572921276093f, 0.2601385052366708f, 0.35750552369789823f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_06_HITBOXES = {{
    { 0.6934042274951935f, 0.2997651111550514f, 0.5405064162082855f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_07_HITBOXES = {{
    { 0.5773205459117889f, 0.2829060187611976f, 0.6085349028978744f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_08_HITBOXES = {{
    { 0.8208004534244537f, 0.2938301364784802f, 0.7506838652198877f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_01_HITBOXES = {{
    { 0.19270970299839973f, 0.20618817393733982f, 0.09859950837745193f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_02_HITBOXES = {{
    { 0.23571375012397766f, 0.22902260468210472f, 0.16807942957486402f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_03_HITBOXES = {{
    { 0.27425961196422577f, 0.2264755000872595f, 0.19326802022290057f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_04_HITBOXES = {{
    { 0.36329270899295807f, 0.3487786794217993f, 0.4235040838035513f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_05_HITBOXES = {{
    { 0.4147547632455826f, 0.3487786752251152f, 0.39226918938431776f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_06_HITBOXES = {{
    { 0.6128067970275879f, 0.23278840465485068f, 0.5034879541212223f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_07_HITBOXES = {{
    { 0.5865851789712906f, 0.34877871838088736f, 0.7134670552300999f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_08_HITBOXES = {{
    { 1.1339204907417297f, 0.3487787549678257f, 0.9857746963683536f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> BOAT_HITBOXES = {{
    { 2.3343784734606743f, 1.004828975925275f, 4.505357313323389f }, // 0: static
}};

constexpr std::array<AnimHitbox, 25> BULL_HITBOXES = {{
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 0: Attack_Headbutt
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 1: Attack_Kick
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 2: Death
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 3: Eating
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 4: Gallop
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 5: Gallop_Jump
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 6: Idle_HitReact_Left
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 7: Idle_HitReact_Right
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 8: Jump_toIdle
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 9: Walk
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 10: Idle_Headlow
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 11: Idle_2
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 12: Idle
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 14: AnimalArmature|Attack_Kick
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 15: AnimalArmature|Death
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 16: AnimalArmature|Eating
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 17: AnimalArmature|Gallop
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 18: AnimalArmature|Gallop_Jump
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 19: AnimalArmature|Idle
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 20: AnimalArmature|Idle_2
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 21: AnimalArmature|Idle_Headlow
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 23: AnimalArmature|Jump_toIdle
    { 1.3273152969729716f, 2.302123254792279f, 4.0710870661226f }, // 24: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> CAMPFIRE_1_HITBOXES = {{
    { 0.8385480046272278f, 1.3335570394992828f, 0.7926310002803802f }, // 0: static
}};

constexpr std::array<AnimHitbox, 7> CHARACTERS_ARCHER_HITBOXES = {{
    { 0.9383991099860752f, 1.20692882266786f, 0.82280993508606f }, // 0: idle
    { 0.9383991099860752f, 1.0938492719472444f, 2.0155791153926232f }, // 1: run
    { 0.9383991099860752f, 1.0938495049531913f, 0.7198190822311362f }, // 2: run_onplace
    { 0.9383991099860752f, 1.4706034705466062f, 0.9247824066776006f }, // 3: tir
    { 0.9383991099860752f, 1.3809066104210612f, 0.7919681422499466f }, // 4: vise
    { 0.9383991099860752f, 1.2118516275664073f, 1.406228172117614f }, // 5: walk
    { 0.9383991099860752f, 1.2118517913358027f, 0.8108713898955138f }, // 6: walk_onplace
}};

constexpr std::array<AnimHitbox, 11> CHARACTERS_HEALER_HITBOXES = {{
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 0: Armature.001_Idle.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 1: Armature.001_run.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 2: Armature.001_walk.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 3: die
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 4: heal
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 5: Idle.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 6: mixamo.com.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 7: run.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 8: run_onplace
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 9: walk.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 10: walk_onplace
}};

constexpr std::array<AnimHitbox, 9> CHARACTERS_SUPPORT_HITBOXES = {{
    { 1.4610259042919649f, 1.8369918357026571f, 1.5400357376233949f }, // 0: attaque_1
    { 1.5311737003795034f, 2.0336485334443353f, 1.497487442905327f }, // 1: attaque_2
    { 1.6839123389653088f, 1.4553843255403924f, 1.0869214187146103f }, // 2: die
    { 0.9383991059693659f, 1.218111490736551f, 0.6993007175749155f }, // 3: idle
    { 0.9864396887251817f, 1.2685645900303604f, 1.9815379273945233f }, // 4: run
    { 0.9864381601703873f, 1.2685637516972597f, 0.9910736157744638f }, // 5: run_onplace
    { 1.5311737003795034f, 2.0336485334443353f, 1.497487442905327f }, // 6: usele
    { 0.9383991059693659f, 1.2346052754547128f, 1.4340159878227645f }, // 7: walk
    { 0.9383991059693659f, 1.2346053490412148f, 1.1685491556681349f }, // 8: walk_onplace
}};

constexpr std::array<AnimHitbox, 10> CHARACTERS_VIKING_HITBOXES = {{
    { 1.3976895443253685f, 1.194186920674638f, 0.8066983479518322f }, // 0: die
    { 0.958088702358009f, 1.5237261920695673f, 1.7684182880359458f }, // 1: fast_run_viking
    { 0.8316229209036692f, 1.0000001318903193f, 0.5162675797046578f }, // 2: idle_viking
    { 0.8488345067657677f, 1.0000001318903193f, 0.7149247434142985f }, // 3: mixamo.com.001
    { 0.848834383098467f, 1.0000001318903193f, 1.4087609899275422f }, // 4: run
    { 0.8488345067657677f, 1.0000001318903193f, 0.7149247434142985f }, // 5: run_onplace
    { 1.3224074250681905f, 1.738094589413656f, 1.2840834701910144f }, // 6: standing_melee_combo_attack_v2_viking
    { 0.9286981365221952f, 1.0000001318903193f, 1.170849835723227f }, // 7: standing_walk_forward_viking
    { 0.8316229209036692f, 1.0000001318903193f, 0.8824421895988769f }, // 8: walk_onplace
    { 0.8316229209036692f, 1.0000001318903193f, 1.0107229755363967f }, // 9: walking_viking
}};

constexpr std::array<AnimHitbox, 25> COW_HITBOXES = {{
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 0: Attack_Headbutt
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 1: Attack_Kick
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 2: Death
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 3: Eating
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 4: Gallop
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 5: Gallop_Jump
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 6: Idle_HitReact_Left
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 7: Idle_HitReact_Right
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 8: Jump_toIdle
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 9: Walk
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 10: Idle_Headlow
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 11: Idle_2
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 12: Idle
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 14: AnimalArmature|Attack_Kick
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 15: AnimalArmature|Death
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 16: AnimalArmature|Eating
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 17: AnimalArmature|Gallop
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 18: AnimalArmature|Gallop_Jump
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 19: AnimalArmature|Idle
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 20: AnimalArmature|Idle_2
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 21: AnimalArmature|Idle_Headlow
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 23: AnimalArmature|Jump_toIdle
    { 1.1561706833226686f, 2.2933224417563323f, 4.033492217769898f }, // 24: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> FLOWER_GROUP_HITBOXES = {{
    { 0.7442382872104645f, 1.0274175517261028f, 0.7955635190010071f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HOUSE_HITBOXES = {{
    { 4.228280112147331f, 5.321367333908711f, 1.8889234401285648f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MUSHROOM_1_HITBOXES = {{
    { 0.06243522837758064f, 0.06960000097751617f, 0.07209400087594986f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCKS_HITBOXES = {{
    { 0.1518297183793038f, 0.04005290711486624f, 0.13093155665902517f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SAIL_SHIP_HITBOXES = {{
    { 0.8475294802337885f, 1.9248393620885804f, 3.187713575234451f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHIP_HITBOXES = {{
    { 7.71647822111845f, 5.7395159266889095f, 2.6502909138798714f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHIPPING_PORT_HITBOXES = {{
    { 0.6539537629578263f, 0.48559302266412f, 0.3621126810401426f }, // 0: static
}};

constexpr std::array<AnimHitbox, 26> STAG_HITBOXES = {{
    { 1.7614055704035563f, 2.869042971523575f, 3.167699603593412f }, // 0: Attack_Headbutt
    { 1.2680437136359963f, 2.909041721782527f, 3.062599956640307f }, // 1: Attack_Kick
    { 2.9659367069273905f, 3.027312958546993f, 2.6375817927616154f }, // 2: Death
    { 1.2680455746122328f, 2.698654878551538f, 3.1614989666470152f }, // 3: Eating
    { 1.2910805870949322f, 2.738031955930774f, 2.587009204860483f }, // 4: Gallop
    { 1.2910225654777354f, 3.439613390784108f, 3.0965725793111334f }, // 5: Gallop_Jump
    { 1.775429153391574f, 2.947061776720794f, 2.4228731546641f }, // 6: Idle_HitReact_Left
    { 1.7695827207263413f, 2.9466288012217343f, 2.4228731546641f }, // 7: Idle_HitReact_Right
    { 1.2910225654777354f, 3.447674552833232f, 3.0610416794328734f }, // 8: Jump_toIdle
    { 1.2921816030582502f, 2.703861785564346f, 2.4228731546641f }, // 9: Walk
    { 1.2680430799413476f, 2.752198271178431f, 2.604516277543431f }, // 10: Idle_Headlow
    { 1.5066569355606574f, 2.810140593769559f, 2.4228731546641f }, // 11: Idle_2
    { 1.4838670122630102f, 2.7793480999183098f, 2.4228731546641f }, // 12: Idle
    { 1.7614055704035563f, 2.869042971523575f, 3.167699603593412f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.268043713636121f, 2.909041724834036f, 3.062599925383791f }, // 14: AnimalArmature|Attack_Kick
    { 2.965936736626231f, 3.027312965011146f, 2.637581658278106f }, // 15: AnimalArmature|Death
    { 1.268045574612547f, 2.698654950463032f, 3.1614989956837825f }, // 16: AnimalArmature|Eating
    { 1.2910805875370208f, 2.7380319580865584f, 2.5870092111658f }, // 17: AnimalArmature|Gallop
    { 1.29102256871505f, 3.4396134073054214f, 3.096572530470975f }, // 18: AnimalArmature|Gallop_Jump
    { 1.483867031646083f, 2.779348120016548f, 2.4228731546641f }, // 19: AnimalArmature|Idle
    { 1.506656933730349f, 2.810140591008592f, 2.4228731546641f }, // 20: AnimalArmature|Idle_2
    { 1.268043079941811f, 2.75219826341509f, 2.6045161950058766f }, // 21: AnimalArmature|Idle_Headlow
    { 1.7754291178289232f, 2.9470617398812506f, 2.4228731546641f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.7695827157686808f, 2.9466287965209292f, 2.4228731546641f }, // 23: AnimalArmature|Idle_HitReact_Right
    { 1.29102256871505f, 3.447674564764377f, 3.061041674370102f }, // 24: AnimalArmature|Jump_toIdle
    { 1.2921816036346816f, 2.7038617897418358f, 2.4228731546641f }, // 25: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> TENT_HITBOXES = {{
    { 7.2902448817349175f, 5.1622221407247455f, 12.434096767019602f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TREE_HITBOXES = {{
    { 154.2047996520996f, 254.54322814941406f, 161.8687973022461f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WOOD_LOG_WITH_MOSS_HITBOXES = {{
    { 0.4483178607188165f, 0.3441618530703323f, 1.3351475825355397f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LAMP1_HITBOXES = {{
    { 0.456733675673604f, 1.6090583201466968f, 1.039665308803693f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LAMP3_HITBOXES = {{
    { 0.456733675673604f, 1.6090583201466968f, 1.039665308803693f }, // 0: static
}};

inline const AnimHitbox& getHitbox(std::string_view model, int animIndex) {
    switch (fnv1a(model)) {
    case 8552389070567146330ULL: // Assets Nature/Rocks/Moss/1 Color/Rock_Arches/Rock_Arch_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Rock_Arches/Rock_Arch_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROCK_ARCHES_ROCK_ARCH_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 5291196837136973461ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_l_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_l_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_L_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 13323386684649918935ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_11_HITBOXES[static_cast<size_t>(animIndex)];
    case 2093399511356210242ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_16_HITBOXES[static_cast<size_t>(animIndex)];
    case 17898453477861611922ULL: // Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 12594900326440405399ULL: // Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_STUMPS_OAK_STUMP_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 457567707408776810ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_M_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 17976362864337821687ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_S_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 11717132625817397306ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 9862192476779011282ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 5820895531416650983ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 17953349909283245883ULL: // Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_ACACIA_TREES_ACACIA_TREE_NOLEAVES_CRK_L_SNOW_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 17953273784453248181ULL: // Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_ACACIA_TREES_ACACIA_TREE_L_SNOW_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 16218247836356357031ULL: // Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_S_SNOW_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 8339861330333085955ULL: // Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_WITH_BOTTOMS_FIR_TREES_FIR_TREE_M_SNOW_BT_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 4820037564474721245ULL: // Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_SNOW_WITH_BOTTOMS_FIR_TREES_FIR_TREE_S_SNOW_BT_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 14544058116184766911ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 5821860060285737342ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 13207337996222417557ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 13522096393538413052ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 15851295154573522491ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 3283390170423513674ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 11531076430493477905ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 2676578662664191768ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 4166859976455239655ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_09.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_09.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_09_HITBOXES[static_cast<size_t>(animIndex)];
    case 13747171814284526181ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_10.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_10.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_10_HITBOXES[static_cast<size_t>(animIndex)];
    case 37305276410548686ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_11.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_11.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_11_HITBOXES[static_cast<size_t>(animIndex)];
    case 10701379775562957146ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 17320238456074668299ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 18166710756325657996ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 2362316318736549157ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 864523141503077518ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 12864002402057892559ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 11404401860734389216ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 18041246786659245993ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 6434367780451559394ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_09.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_09.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_09_HITBOXES[static_cast<size_t>(animIndex)];
    case 6476657454523817701ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 15763907701285192096ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 17223226767631873423ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 2848530780496432154ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 1896280102953570209ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 3834307818403374924ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 3232718747939097547ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 10235273191035772694ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 11702455964545905293ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_09_HITBOXES[static_cast<size_t>(animIndex)];
    case 12998880074295289307ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_10.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_10.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_10_HITBOXES[static_cast<size_t>(animIndex)];
    case 10669962788237001884ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_11.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_11.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_11_HITBOXES[static_cast<size_t>(animIndex)];
    case 2497193990973945905ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_12.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_12.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_12_HITBOXES[static_cast<size_t>(animIndex)];
    case 239295214186315114ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_13.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_13.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_13_HITBOXES[static_cast<size_t>(animIndex)];
    case 11499681684970746335ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_14.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_14.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_14_HITBOXES[static_cast<size_t>(animIndex)];
    case 4091175577497356336ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_15.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_15.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_15_HITBOXES[static_cast<size_t>(animIndex)];
    case 10355204390921006389ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_16.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_16.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_16_HITBOXES[static_cast<size_t>(animIndex)];
    case 8817760224752098136ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 15409070629996595453ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 1321959577754469254ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 17694783949082486563ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 207872785102426148ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 7415739989164475097ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 8114667770836460562ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 2483097359373011967ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 16402234284146647427ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 6822118105900621426ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 12165618211385072313ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 7525210559816259000ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 9015210398630484871ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 6263517675934031846ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 13924559614124968925ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 18370728290690480284ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 2252901503039216091ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_09.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_09.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_09_HITBOXES[static_cast<size_t>(animIndex)];
    case 3490266131006614921ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_10.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_10.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_10_HITBOXES[static_cast<size_t>(animIndex)];
    case 884537951710922359ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 1063703429258061654ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 14988124268172234445ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 8978142219829905140ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 1946821391568760115ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 1622022384247829218ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 13228901390455515817ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 6592056464530659040ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 10942079288083472072ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 2009275260010462445ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 542092486500329846ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 1617453274723637715ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 14637998636313472148ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 250052382293743817ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 7090198924772430850ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 7530046063096430575ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 187959226264539514ULL: // Boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BOAT_HITBOXES[static_cast<size_t>(animIndex)];
    case 1844866235664024225ULL: // Bull.glb
        if (animIndex < 0 || animIndex >= 25)
            throw std::out_of_range("Bull.glb: anim " + std::to_string(animIndex) + " hors [0,25)");
        return BULL_HITBOXES[static_cast<size_t>(animIndex)];
    case 8387734073344821293ULL: // Campfire_1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Campfire_1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return CAMPFIRE_1_HITBOXES[static_cast<size_t>(animIndex)];
    case 15960740074572332928ULL: // Characters/Archer.glb
        if (animIndex < 0 || animIndex >= 7)
            throw std::out_of_range("Characters/Archer.glb: anim " + std::to_string(animIndex) + " hors [0,7)");
        return CHARACTERS_ARCHER_HITBOXES[static_cast<size_t>(animIndex)];
    case 13683767441989082290ULL: // Characters/Healer.glb
        if (animIndex < 0 || animIndex >= 11)
            throw std::out_of_range("Characters/Healer.glb: anim " + std::to_string(animIndex) + " hors [0,11)");
        return CHARACTERS_HEALER_HITBOXES[static_cast<size_t>(animIndex)];
    case 7832564906406683116ULL: // Characters/Support.glb
        if (animIndex < 0 || animIndex >= 9)
            throw std::out_of_range("Characters/Support.glb: anim " + std::to_string(animIndex) + " hors [0,9)");
        return CHARACTERS_SUPPORT_HITBOXES[static_cast<size_t>(animIndex)];
    case 8020184341969453917ULL: // Characters/Viking.glb
        if (animIndex < 0 || animIndex >= 10)
            throw std::out_of_range("Characters/Viking.glb: anim " + std::to_string(animIndex) + " hors [0,10)");
        return CHARACTERS_VIKING_HITBOXES[static_cast<size_t>(animIndex)];
    case 8216839779464237993ULL: // Cow.glb
        if (animIndex < 0 || animIndex >= 25)
            throw std::out_of_range("Cow.glb: anim " + std::to_string(animIndex) + " hors [0,25)");
        return COW_HITBOXES[static_cast<size_t>(animIndex)];
    case 6444916044806432551ULL: // Flower_Group.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Flower_Group.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return FLOWER_GROUP_HITBOXES[static_cast<size_t>(animIndex)];
    case 16312408099592648602ULL: // House.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("House.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HOUSE_HITBOXES[static_cast<size_t>(animIndex)];
    case 6045209746444430026ULL: // Mushroom_1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Mushroom_1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MUSHROOM_1_HITBOXES[static_cast<size_t>(animIndex)];
    case 14844259648179026488ULL: // Rocks.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rocks.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCKS_HITBOXES[static_cast<size_t>(animIndex)];
    case 16252354172546207299ULL: // Sail Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Sail Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SAIL_SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    case 2617917510919641318ULL: // Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    case 11351344699302903423ULL: // Shipping Port.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Shipping Port.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHIPPING_PORT_HITBOXES[static_cast<size_t>(animIndex)];
    case 4699922845773287247ULL: // Stag.glb
        if (animIndex < 0 || animIndex >= 26)
            throw std::out_of_range("Stag.glb: anim " + std::to_string(animIndex) + " hors [0,26)");
        return STAG_HITBOXES[static_cast<size_t>(animIndex)];
    case 7191331878406336633ULL: // Tent.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Tent.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TENT_HITBOXES[static_cast<size_t>(animIndex)];
    case 11263048223207963976ULL: // Tree.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Tree.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TREE_HITBOXES[static_cast<size_t>(animIndex)];
    case 12921946068856857088ULL: // Wood_Log_with_Moss.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Wood_Log_with_Moss.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WOOD_LOG_WITH_MOSS_HITBOXES[static_cast<size_t>(animIndex)];
    case 15733926869291618907ULL: // lamp1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("lamp1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LAMP1_HITBOXES[static_cast<size_t>(animIndex)];
    case 5232240785970275505ULL: // lamp3.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("lamp3.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LAMP3_HITBOXES[static_cast<size_t>(animIndex)];
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

inline int getHitboxAnimCount(std::string_view model) {
    switch (fnv1a(model)) {
    case 8552389070567146330ULL: return 1;
    case 5291196837136973461ULL: return 1;
    case 13323386684649918935ULL: return 1;
    case 2093399511356210242ULL: return 1;
    case 17898453477861611922ULL: return 1;
    case 12594900326440405399ULL: return 1;
    case 457567707408776810ULL: return 1;
    case 17976362864337821687ULL: return 1;
    case 11717132625817397306ULL: return 1;
    case 9862192476779011282ULL: return 1;
    case 5820895531416650983ULL: return 1;
    case 17953349909283245883ULL: return 1;
    case 17953273784453248181ULL: return 1;
    case 16218247836356357031ULL: return 1;
    case 8339861330333085955ULL: return 1;
    case 4820037564474721245ULL: return 1;
    case 14544058116184766911ULL: return 1;
    case 5821860060285737342ULL: return 1;
    case 13207337996222417557ULL: return 1;
    case 13522096393538413052ULL: return 1;
    case 15851295154573522491ULL: return 1;
    case 3283390170423513674ULL: return 1;
    case 11531076430493477905ULL: return 1;
    case 2676578662664191768ULL: return 1;
    case 4166859976455239655ULL: return 1;
    case 13747171814284526181ULL: return 1;
    case 37305276410548686ULL: return 1;
    case 10701379775562957146ULL: return 1;
    case 17320238456074668299ULL: return 1;
    case 18166710756325657996ULL: return 1;
    case 2362316318736549157ULL: return 1;
    case 864523141503077518ULL: return 1;
    case 12864002402057892559ULL: return 1;
    case 11404401860734389216ULL: return 1;
    case 18041246786659245993ULL: return 1;
    case 6434367780451559394ULL: return 1;
    case 6476657454523817701ULL: return 1;
    case 15763907701285192096ULL: return 1;
    case 17223226767631873423ULL: return 1;
    case 2848530780496432154ULL: return 1;
    case 1896280102953570209ULL: return 1;
    case 3834307818403374924ULL: return 1;
    case 3232718747939097547ULL: return 1;
    case 10235273191035772694ULL: return 1;
    case 11702455964545905293ULL: return 1;
    case 12998880074295289307ULL: return 1;
    case 10669962788237001884ULL: return 1;
    case 2497193990973945905ULL: return 1;
    case 239295214186315114ULL: return 1;
    case 11499681684970746335ULL: return 1;
    case 4091175577497356336ULL: return 1;
    case 10355204390921006389ULL: return 1;
    case 8817760224752098136ULL: return 1;
    case 15409070629996595453ULL: return 1;
    case 1321959577754469254ULL: return 1;
    case 17694783949082486563ULL: return 1;
    case 207872785102426148ULL: return 1;
    case 7415739989164475097ULL: return 1;
    case 8114667770836460562ULL: return 1;
    case 2483097359373011967ULL: return 1;
    case 16402234284146647427ULL: return 1;
    case 6822118105900621426ULL: return 1;
    case 12165618211385072313ULL: return 1;
    case 7525210559816259000ULL: return 1;
    case 9015210398630484871ULL: return 1;
    case 6263517675934031846ULL: return 1;
    case 13924559614124968925ULL: return 1;
    case 18370728290690480284ULL: return 1;
    case 2252901503039216091ULL: return 1;
    case 3490266131006614921ULL: return 1;
    case 884537951710922359ULL: return 1;
    case 1063703429258061654ULL: return 1;
    case 14988124268172234445ULL: return 1;
    case 8978142219829905140ULL: return 1;
    case 1946821391568760115ULL: return 1;
    case 1622022384247829218ULL: return 1;
    case 13228901390455515817ULL: return 1;
    case 6592056464530659040ULL: return 1;
    case 10942079288083472072ULL: return 1;
    case 2009275260010462445ULL: return 1;
    case 542092486500329846ULL: return 1;
    case 1617453274723637715ULL: return 1;
    case 14637998636313472148ULL: return 1;
    case 250052382293743817ULL: return 1;
    case 7090198924772430850ULL: return 1;
    case 7530046063096430575ULL: return 1;
    case 187959226264539514ULL: return 1;
    case 1844866235664024225ULL: return 25;
    case 8387734073344821293ULL: return 1;
    case 15960740074572332928ULL: return 7;
    case 13683767441989082290ULL: return 11;
    case 7832564906406683116ULL: return 9;
    case 8020184341969453917ULL: return 10;
    case 8216839779464237993ULL: return 25;
    case 6444916044806432551ULL: return 1;
    case 16312408099592648602ULL: return 1;
    case 6045209746444430026ULL: return 1;
    case 14844259648179026488ULL: return 1;
    case 16252354172546207299ULL: return 1;
    case 2617917510919641318ULL: return 1;
    case 11351344699302903423ULL: return 1;
    case 4699922845773287247ULL: return 26;
    case 7191331878406336633ULL: return 1;
    case 11263048223207963976ULL: return 1;
    case 12921946068856857088ULL: return 1;
    case 15733926869291618907ULL: return 1;
    case 5232240785970275505ULL: return 1;
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

#endif
