#include <gtest/gtest.h>
#include "../includes/game/utils/ModelUtils.hpp"

namespace model_utils = game::model;

TEST(ModelUtilsTest, DetectsTerrainAndWaterFamilies) {
    // ceci vérifie des helpers purement déterministes
    EXPECT_TRUE(model_utils::isTerrainTileModel("assets/tiles/hex_grass.glb"));
    EXPECT_TRUE(model_utils::modelIsWaterLike("hex_coast_A"));
    EXPECT_TRUE(model_utils::modelIsWaterLike("deep_water_tile"));
    EXPECT_TRUE(model_utils::modelIsSlopeLike("terrain_sloped_grass"));
    EXPECT_FALSE(model_utils::isTerrainTileModel("assets/buildings/tower.glb"));
}

TEST(ModelUtilsTest, ReturnsApproximateBoundsForKnownStaticFamilies) {
    float halfX = 0.0f;
    float halfY = 0.0f;
    float halfZ = 0.0f;

    EXPECT_TRUE(model_utils::getApproxStaticCollisionBounds("scene/buildings/keep.glb", 2.0f, halfX, halfY, halfZ));
    EXPECT_FLOAT_EQ(halfX, 1.16f);
    EXPECT_FLOAT_EQ(halfY, 1.5f);
    EXPECT_FLOAT_EQ(halfZ, 1.16f);

    EXPECT_TRUE(model_utils::getApproxStaticCollisionBounds("scene/decoration/nature/tree_oak.glb", 1.0f, halfX, halfY, halfZ));
    EXPECT_FLOAT_EQ(halfX, 0.28f);
    EXPECT_FLOAT_EQ(halfY, 1.0f);
    EXPECT_FLOAT_EQ(halfZ, 0.28f);

    EXPECT_TRUE(model_utils::getApproxStaticCollisionBounds("scene/decoration/props/barrel.glb", 1.0f, halfX, halfY, halfZ));
    EXPECT_FLOAT_EQ(halfX, 0.35f);
    EXPECT_FLOAT_EQ(halfY, 0.45f);
    EXPECT_FLOAT_EQ(halfZ, 0.35f);
}

TEST(ModelUtilsTest, ReturnsFalseForUnknownStaticFamily) {
    float halfX = 0.0f;
    float halfY = 0.0f;
    float halfZ = 0.0f;

    EXPECT_FALSE(model_utils::getApproxStaticCollisionBounds("scene/misc/unknown.glb", 1.0f, halfX, halfY, halfZ));
}

TEST(ModelUtilsTest, MapsBoatTypesToModels) {
    // ceci vérifie la table de correspondance réseau
    EXPECT_STREQ(model_utils::boatModelForType(0), "destroyer_boat.glb");
    EXPECT_STREQ(model_utils::boatModelForType(1), "frigates_boat.glb");
    EXPECT_STREQ(model_utils::boatModelForType(2), "transports_boat.glb");
    EXPECT_EQ(model_utils::boatModelForType(3), nullptr);
}
