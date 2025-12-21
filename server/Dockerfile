FROM ubuntu:22.04

# dépendances
RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# dossier de travail
WORKDIR /app

# copie des sources
COPY . .

# build
RUN mkdir -p build && cd build && \
    cmake .. && \
    make

# expose le port
EXPOSE 8080

# lance le serveur
CMD ["./build/bin/server"]
