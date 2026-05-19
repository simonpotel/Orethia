#!/bin/bash
# start.sh - simple launcher for Mac

# Go to project root to find .env
cd "$(dirname "$0")/.."

if [ -f .env ]; then
    echo "[INFO] Loading .env from root..."
    export $(grep -v '^#' .env | xargs)
else
    echo "[WARN] .env not found at root"
fi

# Go back to build dir
cd game_server/build

if [ ! -f bin/server ]; then
    echo "[INFO] Building server..."
    cmake .. > /dev/null
    make -j2
fi

echo "[INFO] Starting server..."
./bin/server
