#!/bin/bash

cleanup() {
    if [ -n "$SERVER_PID" ]; then
        kill $SERVER_PID
    fi
    exit 0
}

trap cleanup SIGINT SIGTERM

echo "[WATCH] Starting watch mode..."

while true; do
    echo "[WATCH] Compiling..."
    
    mkdir -p build
    cd build
    
    cmake .. > /dev/null
    make -j$(nproc)
    
    if [ $? -eq 0 ]; then
        echo "[WATCH] Success! Starting server..."
        ./bin/server &
        SERVER_PID=$!
    else
        echo "[WATCH] Compilation failed."
    fi
    
    cd ..
    
    echo "[WATCH] Waiting for changes..."
    inotifywait -e modify -e create -e delete -r . --exclude '(^|/)(build|bin|\.git)/' 2> /dev/null
    
    sleep 1
    
    if [ -n "$SERVER_PID" ]; then
        echo "[WATCH] Stopping server..."
        kill $SERVER_PID
        wait $SERVER_PID 2>/dev/null
    fi
done
