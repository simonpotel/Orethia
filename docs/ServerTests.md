# Tests du Serveur

![Google Test](https://img.shields.io/badge/Google%20Test-v1.14.0-green?style=for-the-badge)
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)

## Vue d'ensemble

Suite de tests automatisés pour valider la performance et la stabilité du serveur C++ sous charge. Les tests vérifient le comportement du serveur autoritaire avec plusieurs games simultanées, des centaines d'entités et de multiples connexions joueurs.

## Exécution des Tests

### Compilation

```bash
cd server/build
cmake ..
make
```

### Exécuter tous les tests

```bash
# depuis server/build
ctest --test-dir tests
```

## Description des Tests

| Test | Durée | Charge | Ce qui est testé |
|------|-------|--------|------------------|
| **test_single_game** | ~2s | 1 game, 3 joueurs, ~157 entités | Fonctionnement de base d'une game : création du lobby, ajout/suppression de joueurs, exécution de la game loop, vérification que le thread tourne correctement à 60 FPS |

## Références

- [Google Test Documentation](https://google.github.io/googletest/)
- [AuthoritativeServer.md](./AuthoritativeServer.md) - Architecture du serveur
- [CMake CTest](https://cmake.org/cmake/help/latest/manual/ctest.1.html)
