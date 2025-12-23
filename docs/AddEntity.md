# Ajouter une Entité

![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![Threejs](https://img.shields.io/badge/threejs-black?style=for-the-badge&logo=three.js&logoColor=white)

Ce guide explique comment ajouter un nouveau modèle 3D et son entité associée dans le jeu.

<img src="./.Assets/AddEntity.png" alt="AddEntity" />

## 1. Définir le Type (Shared)

Ajouter un nouvel identifiant dans l'énumération `EntityType` côté serveur et client. Assurez-vous d'utiliser le même ID.

**Serveur** : `server/includes/net/Message.hpp`
```cpp
enum class EntityType {
    // ...
    MON_ENTITE = 6
};
```

**Client** : `client/src/network/client/message.types.ts`
```typescript
export enum EntityType {
    // ...
    MON_ENTITE = 6
}
```

## 2. Ajouter le Modèle (Client)

Placer le fichier du modèle 3D (format `.glb`) dans le dossier public du client.

*   **Chemin** : `client/public/models/MonModele.glb`

> **Note** : Aucun code TypeScript n'est nécessaire côté client. Le modèle sera chargé dynamiquement grâce au nom de fichier transmis par le serveur.

## 3. Créer la Classe (Serveur)

Créer une classe C++ héritant de `Entity` pour configurer l'entité (échelle, nom du fichier modèle).

**Exemple `.hpp`** :
```cpp
class MonEntity : public Entity {
public:
    MonEntity(int id, float x, float y, float z, float rotY, int animId);
};
```

**Exemple `.cpp`** :
```cpp
MonEntity::MonEntity(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::MON_ENTITE, x, y, z, rotY, 1.0f, animId, "MonModele.glb") {
    //                                                  ^ Scale        ^ Fichier .glb
}
```

N'oubliez pas d'ajouter la construction de cette entité dans la méthode factory `Entity::create` (`server/src/entities/Entity.cpp`).

## 4. Instancier dans le Jeu (Serveur)

Ajouter l'entité dans la classe `Game` (fichier `server/src/game/Game.cpp`), généralement dans le constructeur ou une méthode d'initialisation.

```cpp
// Exemple d'ajout
entities[id] = std::make_unique<MonEntity>(id, x, y, z, rotY, animId);
```

Le moteur du jeu détectera automatiquement la nouvelle entité et enverra les paquets `Création` (Create), `Mise à jour` (Update) ou `Suppression` (Delete) aux clients.
