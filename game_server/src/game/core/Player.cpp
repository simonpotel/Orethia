#include "game/core/Player.hpp"

// constructeur et destructeur seulement (getters/setters sont inline dans le .hpp)
Player::Player(int id, int initialGold) : id(id), gold(initialGold) {}

Player::~Player() {}

