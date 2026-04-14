#include <gtest/gtest.h>
#include <memory>
#include "../includes/game/core/Game.hpp"
#include "../includes/game/entities/troops/Viking.hpp"
#include "../includes/game/entities/troops/Archer.hpp"
#include "../includes/game/entities/troops/Healer.hpp"
#include "../includes/game/entities/troops/Support.hpp"
#include "../includes/game/entities/troops/Morter.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"
#include "TestUtils.hpp"

// test 001: vérifie les stats initiales de chaque type de troupe
TEST(TroopTest, InitialStats) {
    // viking
    Viking viking(1, 0.0f, 0.0f, 0.0f);
    EXPECT_EQ(viking.getHp(), Viking::HP);
    EXPECT_EQ(viking.getMaxHp(), Viking::HP);
    EXPECT_EQ(viking.getDamage(), Viking::DAMAGE);
    EXPECT_EQ(viking.getPrice(), Viking::PRICE);
    EXPECT_FLOAT_EQ(viking.getHitSpeed(), Viking::HIT_SPEED);
    EXPECT_FLOAT_EQ(viking.getWalkSpeed(), Viking::WALK_SPEED);
    EXPECT_EQ(viking.getTroopType(), TroopType::VIKING);
    EXPECT_TRUE(viking.isAlive());

    // archer
    Archer archer(2, 0.0f, 0.0f, 0.0f);
    EXPECT_EQ(archer.getHp(), Archer::HP);
    EXPECT_EQ(archer.getDamage(), Archer::DAMAGE);
    EXPECT_EQ(archer.getPrice(), Archer::PRICE);
    EXPECT_EQ(archer.getTroopType(), TroopType::ARCHER);

    // healer
    Healer healer(3, 0.0f, 0.0f, 0.0f);
    EXPECT_EQ(healer.getHp(), Healer::HP);
    EXPECT_EQ(healer.getDamage(), Healer::DAMAGE);
    EXPECT_FLOAT_EQ(healer.getRange(), Healer::RANGE);
    EXPECT_EQ(healer.getTroopType(), TroopType::HEALER);

    // support
    Support support(4, 0.0f, 0.0f, 0.0f);
    EXPECT_EQ(support.getHp(), Support::HP);
    EXPECT_EQ(support.getDamage(), Support::DAMAGE);
    EXPECT_EQ(support.getTroopType(), TroopType::SUPPORT);

    Morter morter(5, 0.0f, 0.0f, 0.0f);
    EXPECT_EQ(morter.getHp(), Morter::HP);
    EXPECT_EQ(morter.getTroopType(), TroopType::MORTER);
}

// test 002: vérifie les setters de stats avec validation
TEST(TroopTest, StatSetters) {
    Viking viking(1, 0.0f, 0.0f, 0.0f);

    // modifie les hp
    viking.setHp(50);
    EXPECT_EQ(viking.getHp(), 50);
    EXPECT_TRUE(viking.isAlive());

    // met les hp à 0 -> la troupe est morte
    viking.setHp(0);
    EXPECT_EQ(viking.getHp(), 0);
    EXPECT_FALSE(viking.isAlive());

    // modifie les dégâts
    viking.setDamage(25);
    EXPECT_EQ(viking.getDamage(), 25);

    // modifie la vitesse de marche
    viking.setWalkSpeed(20.0f);
    EXPECT_FLOAT_EQ(viking.getWalkSpeed(), 20.0f);
}

// test 003: vérifie le système de buff (application et expiration)
TEST(TroopTest, BuffSystem) {
    Viking viking(1, 0.0f, 0.0f, 0.0f);

    // vérifie les multiplicateurs par défaut
    EXPECT_FLOAT_EQ(viking.getDamageMultiplier(), 1.0f);
    EXPECT_FLOAT_EQ(viking.getHitSpeedMultiplier(), 1.0f);

    // applique un buff: x2 dégâts, x1.5 vitesse d'attaque, pendant 5 secondes
    viking.applyBuff(2.0f, 1.5f, 5.0f);
    EXPECT_FLOAT_EQ(viking.getDamageMultiplier(), 2.0f);
    EXPECT_FLOAT_EQ(viking.getHitSpeedMultiplier(), 1.5f);

    // simule 3 secondes -> le buff est toujours actif
    viking.tickBuff(3.0f);
    EXPECT_FLOAT_EQ(viking.getDamageMultiplier(), 2.0f);
    EXPECT_FLOAT_EQ(viking.getHitSpeedMultiplier(), 1.5f);

    // simule 3 secondes de plus -> le buff expire
    viking.tickBuff(3.0f);
    EXPECT_FLOAT_EQ(viking.getDamageMultiplier(), 1.0f);
    EXPECT_FLOAT_EQ(viking.getHitSpeedMultiplier(), 1.0f);
}

// test 004: vérifie le cooldown d'attaque
TEST(TroopTest, AttackCooldown) {
    Archer archer(1, 0.0f, 0.0f, 0.0f);

    EXPECT_FLOAT_EQ(archer.getAttackCooldown(), 0.0f);

    archer.setAttackCooldown(1.2f);
    EXPECT_FLOAT_EQ(archer.getAttackCooldown(), 1.2f);
}

// test 005: vérifie les animations par défaut de chaque type
TEST(TroopTest, DefaultAnimations) {
    Viking viking(1, 0, 0, 0);
    EXPECT_EQ(viking.getAnimIdle(), Viking::ANIM_IDLE_VIKING);
    EXPECT_EQ(viking.getAnimWalk(), Viking::ANIM_WALK_ONPLACE);
    EXPECT_EQ(viking.getAnimRun(), Viking::ANIM_RUN_ONPLACE);

    Archer archer(2, 0, 0, 0);
    EXPECT_EQ(archer.getAnimIdle(), Archer::ANIM_IDLE);
    EXPECT_EQ(archer.getAnimWalk(), Archer::ANIM_WALK_ONPLACE);
    EXPECT_EQ(archer.getAnimRun(), Archer::ANIM_RUN_ONPLACE);

    Healer healer(3, 0, 0, 0);
    EXPECT_EQ(healer.getAnimIdle(), Healer::ANIM_IDLE_001);
    EXPECT_EQ(healer.getAnimWalk(), Healer::ANIM_WALK_ONPLACE);
    EXPECT_EQ(healer.getAnimRun(), Healer::ANIM_RUN_ONPLACE);

    Support support(4, 0, 0, 0);
    EXPECT_EQ(support.getAnimIdle(), Support::ANIM_IDLE);
    EXPECT_EQ(support.getAnimWalk(), Support::ANIM_WALK_ONPLACE);
    EXPECT_EQ(support.getAnimRun(), Support::ANIM_RUN_ONPLACE);

    Morter morter(5, 0, 0, 0);
    EXPECT_EQ(morter.getAnimIdle(), Morter::ANIM_IDLE);
    EXPECT_EQ(morter.getAnimWalk(), Morter::ANIM_WALK);
    EXPECT_EQ(morter.getAnimRun(), Morter::ANIM_RUN);
}

// test 006: vérifie l'assignation aux camps et propriétaires
TEST(TroopTest, CampAndOwnerAssignment) {
    Viking viking(1, 0, 0, 0);

    // par défaut: pas de camp, pas de propriétaire
    EXPECT_EQ(viking.getCampId(), -1);
    EXPECT_EQ(viking.getOwnerId(), 0);
    EXPECT_EQ(viking.getGroupId(), -1);

    // assigne un camp et un propriétaire
    viking.setCampId(3);
    viking.setOwnerId(42);
    viking.setGroupId(7);

    EXPECT_EQ(viking.getCampId(), 3);
    EXPECT_EQ(viking.getOwnerId(), 42);
    EXPECT_EQ(viking.getGroupId(), 7);
}
