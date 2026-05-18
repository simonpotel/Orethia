#include <gtest/gtest.h>

TEST(GameSpecGapTest, SinglePlayerVersusAiModeIsMissing) {
    // ceci matérialise un écart du cahier des charges
    FAIL() << "écart cahier des charges: aucun mode stable 1 joueur + ia n'est validé dans game_server.";
}

TEST(GameSpecGapTest, MultipleAiLevelsAreMissing) {
    FAIL() << "écart cahier des charges: les trois niveaux d'ia ne sont pas implémentés comme comportement testable.";
}

TEST(GameSpecGapTest, ThreeDistinctMapsAreMissing) {
    FAIL() << "écart cahier des charges: trois cartes distinctes et vérifiables ne sont pas encore garanties.";
}

TEST(GameSpecGapTest, MountainCoverageIsMissing) {
    FAIL() << "écart cahier des charges: la présence de montagnes n'est pas validée par le moteur de jeu.";
}

TEST(GameSpecGapTest, AdvancedNeutralCampRulesAreMissing) {
    FAIL() << "écart cahier des charges: les camps neutres avancés et leur difficulté spécifique ne sont pas couverts.";
}

TEST(GameSpecGapTest, MutualDeathNeutralCampRuleIsMissing) {
    FAIL() << "écart cahier des charges: la règle de camp redevenant neutre en cas de mort mutuelle manque.";
}

TEST(GameSpecGapTest, DisconnectNeutralizationRulesAreMissing) {
    FAIL() << "écart cahier des charges: la neutralisation complète des camps et unités d'un joueur déconnecté manque.";
}

TEST(GameSpecGapTest, NonNeutralVictoryConditionIsMissing) {
    FAIL() << "écart cahier des charges: la fin de partie sur tous les camps non neutres n'est pas validée.";
}

TEST(GameSpecGapTest, ProductionQueueAndBuildTimesAreMissing) {
    FAIL() << "écart cahier des charges: la file de production et les temps de construction ne sont pas pris en charge.";
}

TEST(GameSpecGapTest, SupportAndHealerActiveAbilitiesAreMissing) {
    FAIL() << "écart cahier des charges: les activables de support et healer avec cooldown ne sont pas présents.";
}

TEST(GameSpecGapTest, MortarDistanceFalloffIsMissing) {
    FAIL() << "écart cahier des charges: la décroissance des dégâts du mortar selon la distance manque.";
}

TEST(GameSpecGapTest, TransportCapacityLimitIsMissing) {
    FAIL() << "écart cahier des charges: la limite de capacité du transport n'est pas validée.";
}
