# Setup

![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)

## Développement

### 1. Serveur (Docker + Watch)

Le serveur tourne dans un conteneur Docker avec un système de **hot-reload**. À chaque modification d'un fichier `.cpp` ou `.hpp`, il se recompile automatiquement.

```bash
docker compose up server -d
```

> Le serveur écoute sur le port **3041**.

### 2. Client (Local)

Pour développer le frontend rapidement avec le HMR (Hot Module Replacement) :

```bash
cd client
npm install
npm run dev
```

> Le client est accessible sur `http://localhost:3040`.

---

## Production (Docker)

Pour lancer l'environnement complet optimisé (Serveur + Client buildé servi par Nginx) :

```bash
docker compose up -d --build
```

> Le client de production est accessible sur `http://localhost:3040`.
