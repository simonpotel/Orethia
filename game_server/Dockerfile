# serveur c++ websocket
FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    libssl-dev \
    libcurl4-openssl-dev \
    pkg-config \
    inotify-tools \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY . .
RUN chmod +x watch.sh

# compile le serveur
RUN mkdir -p build && cd build && \
    cmake -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTS=OFF .. && \
    make -j$(nproc)

EXPOSE 3041

# par défaut lance le serveur compilé (prod)
# en dev, on override avec ./watch.sh via docker-compose
CMD ["./build/bin/server"]
