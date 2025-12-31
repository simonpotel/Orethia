# Ajouter une Entité & Comportement

![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![Threejs](https://img.shields.io/badge/threejs-black?style=for-the-badge&logo=three.js&logoColor=white)

Ce guide explique comment ajouter un nouveau modèle 3D, créer sa classe et lui donner un comportement autonome.

## 1. Définir le Type (Shared)

Ajouter l'identifiant dans `EntityType`.

**Serveur** : `server/includes/net/Message.hpp`
```cpp
enum class EntityType {
    MON_ENTITE = 10 // nouvel id unique
};
```

**Client** : `client/src/network/client/messageTypes.ts`
```typescript
export enum EntityType {
    MON_ENTITE = 10 // même id que le serveur
}
```

## 2. Ajouter le Modèle (Client)

Placer le fichier `.glb` dans `client/public/models/MonModele.glb`. Aucun code n'est requis pour le chargement, le serveur transmet le nom du fichier.

## 3. Créer la Classe & Comportement (Serveur)

Créer `MaClasse.hpp` dans `server/includes/entities/`. On utilise `onTick` pour la logique métier.

```cpp
class MyEntity : public Entity {
private:
    float cooldown = 0.0f; // temps d'attente avant le prochain saut

public:
    MyEntity(int id, float x, float y, float z) 
        : Entity(id, EntityType::MON_ENTITE, x, y, z, 0, 0, 0, 1.0f, 0, "MonModele.glb") {}

    // tick appelé 60 fois par seconde par le serveur
    void onTick(float dt) override {
        if (state.velX == 0 && state.velZ == 0) { // si l'entité ne bouge pas
            cooldown -= dt; // décompte du temps
            if (cooldown <= 0) {
                jumpToRandomPosition(); // effectue une action
                cooldown = 2.0f + (rand() % 3); // attend 2 à 5 secondes
            }
        }

        // important : appelle la logique de base pour avancer selon la vélocité
        Entity::onTick(dt); 
    }

    void jumpToRandomPosition() {
        // définit une destination aléatoire dans un rayon de 5m
        float dx = state.x + (rand() % 10 - 5);
        float dz = state.z + (rand() % 10 - 5);
        
        // orienter l'entité vers sa cible
        setRotation(0.0f, atan2(dx - state.x, dz - state.z), 0.0f);
        
        // déclenche le mouvement vers la cible
        // paramètres : destX/Y/Z, velX/Y/Z, moveAnimId, finalAnimId
        setMove(dx, 0.0f, dz, 4.0f, 0, 4.0f, 9, 0); 
    }
};
```

## 4. Concepts d'Implémentation

### Mouvement & Animations
La méthode `setMove` est la plus importante. Elle permet d'envoyer en **un seul packet** tout ce dont le client a besoin pour animer l'entité :
-   La destination finale (`destX/Y/Z`).
-   La vitesse de déplacement (`velX/Y/Z`).
-   L'animation de mouvement (`moveAnimId`, ex: courir).
-   L'animation d'arrivée (`finalAnimId`, ex: s'arrêter).

### Gestion de l'Arrêt
Dans `onTick`, vous pouvez détecter si l'entité est arrivée pour changer son état interne :
```cpp
void onTick(float dt) {
    float dx = state.destX - state.x;
    float dz = state.destZ - state.z;

    if (dx*dx + dz*dz < 0.1f) { // seuil d'arrivée
        state.velX = state.velZ = 0; // stop physique sur le serveur
        state.animId = 0; // passe en animation statique
    }
}
```

## 5. Instancier l'Entité

Selon le type d'entité, vous devez l'ajouter dans le bon conteneur :

### Entité Statique (Décor)
Si l'entité ne bouge jamais (maison, île, fleur), ajoutez-là dans `server/src/game/Terrain.cpp` :
```cpp
void Terrain::initialize() {
    addEntity<MyEntity>(x, y, z);
}
```

### Entité Animée (NPC)
Si l'entité doit se déplacer (monstre, animal), ajoutez-là dans `server/src/game/NPCs.cpp` :
```cpp
void NPCs::initialize() {
    addEntity<MyEntity>(x, y, z);
}
```
*Note : les entités dans NPCs ont automatiquement le broadcast réseau activé pour leurs mouvements.*

## 6. Include Final
N'oubliez pas d'ajouter votre include dans `server/includes/entities/Entities.hpp` pour que le serveur connaisse votre classe.
```cpp
#include "MaClasse.hpp"
```

