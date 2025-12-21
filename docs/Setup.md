# Setup

![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)

## Développement

### 1. Serveur (C++)

Dans le dossier `server` :

```bash
mkdir build
cd build
cmake ..
make
./bin/server
```

> Le serveur démarre sur le port **3041**.

### 2. Client (React)

Dans le dossier `client` :

```bash
npm install
npm run dev
```

> Le client est accessible sur `http://localhost:3040`.

---

## Production (Docker)

À la racine du projet :

```bash
docker-compose down
docker-compose up --build
```

> Cette commande reconstruit les conteneurs et lance l'environnement complet (Client + Serveur).
