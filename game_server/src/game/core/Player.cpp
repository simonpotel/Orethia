#include "game/core/Player.hpp"

// constructeur et destructeur seulement (getters/setters sont inline dans le .hpp)
Player::Player(int id, int initialGold, const std::string& pseudo, bool isAI)
    : id(id), gold(initialGold), pseudo(pseudo), ai(isAI) {}

Player::~Player() {}
