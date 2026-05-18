#include <gtest/gtest.h>
#include "../includes/game/core/Game.hpp"
#include "../includes/game/core/Regions.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"

TEST(RegionsTest, SharedOwnerReturnsControllerForUniformRegion) {
    // ceci vérifie le cas nominal d’une région contrôlée
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);
    ASSERT_GE(game->getCampCount(), 3u);

    game->getCamp(0)->setOwnerId(2);
    game->getCamp(1)->setOwnerId(2);
    game->getCamp(2)->setOwnerId(2);

    Region region;
    region.campIds = {
        game->getCamp(0)->getCampId(),
        game->getCamp(1)->getCampId(),
        game->getCamp(2)->getCampId(),
    };

    EXPECT_EQ(game::regions::sharedOwner(region, *game), 2);
}

TEST(RegionsTest, SharedOwnerReturnsZeroForNeutralOrMixedRegion) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);
    ASSERT_GE(game->getCampCount(), 3u);

    game->getCamp(0)->setOwnerId(1);
    game->getCamp(1)->setOwnerId(0);
    game->getCamp(2)->setOwnerId(2);

    Region neutralRegion;
    neutralRegion.campIds = {
        game->getCamp(0)->getCampId(),
        game->getCamp(1)->getCampId(),
    };
    EXPECT_EQ(game::regions::sharedOwner(neutralRegion, *game), 0);

    Region mixedRegion;
    mixedRegion.campIds = {
        game->getCamp(0)->getCampId(),
        game->getCamp(2)->getCampId(),
    };
    EXPECT_EQ(game::regions::sharedOwner(mixedRegion, *game), 0);
}

TEST(RegionsTest, SharedOwnerReturnsZeroWhenCampIsMissing) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    Region region;
    region.campIds = {999999};

    EXPECT_EQ(game::regions::sharedOwner(region, *game), 0);
}
