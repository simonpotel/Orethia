# Modèles 3D & Animations

![Blender](https://img.shields.io/badge/blender-%23F5792A.svg?style=for-the-badge&logo=blender&logoColor=white)
![GLTF](https://img.shields.io/badge/GLTF-FF3100.svg?style=for-the-badge&logo=khronosgroup&logoColor=white)
![Threejs](https://img.shields.io/badge/threejs-black?style=for-the-badge&logo=three.js&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)

Ce document détaille l'utilisation des modèles 3D dans Climatic, de l'export Blender à l'intégration dynamique dans le moteur de rendu.

<img src="./.Assets/ModelsSample.png" alt="Models Sample" />

## Pourquoi le format GLTF/GLB ?

Nous utilisons exclusivement le format **.glb** (GLTF binaire) pour plusieurs raisons critiques :

1.  **Standard Web** : C'est le format recommandé pour la 3D temps réel sur le web.
2.  **Autonomie** : Un fichier `.glb` contient tout : géométrie, textures, matériaux et animations.
3.  **Performance** : Le format binaire est plus rapide à parser et plus léger à transférer qu'un format texte comme l'OBJ.
4.  **Support PBR** : Gestion native des matériaux Physically Based Rendering pour un rendu moderne.

---

## Logique TypeScript (Rendu)

Le client ne possède aucune "base de données" de modèles codée en dur. Tout repose sur une convention de nommage et une gestion dynamique par le composant `ModelGroup`.

### Chargement Dynamique
Le serveur envoie simplement une `modelPath` (ex: `"Horse.glb"`). Le client charge alors le modèle à la volée :
```typescript
const { scene, animations } = useGLTF(`/models/${modelPath}`);
```

### Optimisation du Rendu
Pour maintenir des performances élevées, le client sépare les entités en deux catégories de rendu :

1.  **InstancedMesh (Statique)** : Les entités sans animation (Arbres, Rochers) sont regroupées dans un seul appel de rendu (Draw Call) via `InstancedMesh`. Cela permet d'afficher des milliers d'objets sans chute d'images par seconde.
2.  **SkinnedMesh (Animé)** : Les entités avec animations (Chevaux, Personnages) sont instanciées individuellement et clonées avec `SkeletonUtils.clone` pour garantir que chaque entité peut jouer une animation différente indépendamment des autres.

---

## Gestion des Animations

Les animations sont indexées par ID. Le serveur décide de l'animation à jouer, et le client l'exécute localement.

<img src="./.Assets/ModelsAnims.png" alt="Models Animations" />

### Workflow Technique
-   **Hook `useAnimations`** : Extrait et gère les clips d'animation du modèle GLTF.
-   **Transitions fluides** : Utilisation de `fadeIn(0.2)` et `fadeOut(0.2)` pour éviter les coupures brutales entre deux états (ex: passage de Marche à Idle).
-   **Prédictions locales** : Le client peut changer l'animation localement lors de l'arrivée à destination pour supprimer toute sensation de latence réseau.



