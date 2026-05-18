#include <gtest/gtest.h>
#include <vector>
#include "../includes/game/entities/vehicles/SailShip.hpp"
#include "../includes/game/entities/troops/Viking.hpp"

TEST(SailShipTest, InitializesNavalCombatStatsFromBoatType) {
    // ceci vérifie les trois profils de bateaux
    SailShip destroyer(1, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "destroyer_boat.glb");
    destroyer.setBoatType(0);
    destroyer.initNavalCombatStats();
    EXPECT_EQ(destroyer.getHp(), 300);
    EXPECT_EQ(destroyer.getDamage(), 20);
    EXPECT_FLOAT_EQ(destroyer.getRange(), 15.0f);
    EXPECT_TRUE(destroyer.isNavalCombatUnit());

    SailShip frigate(2, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "frigates_boat.glb");
    frigate.setBoatType(1);
    frigate.initNavalCombatStats();
    EXPECT_EQ(frigate.getHp(), 150);
    EXPECT_EQ(frigate.getDamage(), 12);
    EXPECT_FLOAT_EQ(frigate.getRange(), 28.0f);
    EXPECT_TRUE(frigate.isNavalCombatUnit());

    SailShip transport(3, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "transports_boat.glb");
    transport.setBoatType(2);
    transport.initNavalCombatStats();
    EXPECT_EQ(transport.getHp(), 100);
    EXPECT_EQ(transport.getDamage(), 0);
    EXPECT_FLOAT_EQ(transport.getRange(), 0.0f);
    EXPECT_FALSE(transport.isNavalCombatUnit());
}

TEST(SailShipTest, MarksTransportAsArrivedAtRouteEnd) {
    // ceci vérifie l’état d’arrivée d’un transport
    SailShip ship(4, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "transports_boat.glb");
    Viking passenger(5, 0.0f, 0.0f, 0.0f);
    ship.setTransportPassengers(std::vector<Troop*>{&passenger}, 42, 7);
    ship.setRoute({{0.0f, 0.0f}, {1.0f, 0.0f}}, false);

    EXPECT_FALSE(ship.hasTransportArrived());

    ship.onTick(1.0f);
    EXPECT_TRUE(ship.hasTransportArrived());

    ship.clearTransportArrived();
    EXPECT_FALSE(ship.hasTransportArrived());
}
