cmake_minimum_required(VERSION 3.14)
project(daemon)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Includes
include_directories(includes)
include_directories(../server/includes)

# Source files
file(GLOB_RECURSE SOURCES "src/*.cpp")
set(SERVER_SOURCES
    ../server/src/net/Message.cpp
    ../server/src/net/MessageHandler.cpp
    ../server/src/net/WebSocket.cpp
    ../server/src/utils/CryptoUtils.cpp
    ../server/src/utils/StringUtils.cpp
)

# OpenSSL
find_package(OpenSSL REQUIRED)

# Executable
add_executable(daemon main.cpp ${SOURCES} ${SERVER_SOURCES})
target_link_libraries(daemon OpenSSL::Crypto)

# Threads
find_package(Threads REQUIRED)
target_link_libraries(daemon Threads::Threads)
