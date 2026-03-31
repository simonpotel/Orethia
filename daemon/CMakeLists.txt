cmake_minimum_required(VERSION 3.14)
project(daemon)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Includes
include_directories(includes)
include_directories(../game_server/includes)

# Source files
file(GLOB_RECURSE SOURCES "src/*.cpp")
set(SERVER_SOURCES
    ../game_server/src/net/Message.cpp
    ../game_server/src/net/MessageHandler.cpp
    ../game_server/src/net/WebSocket.cpp
    ../game_server/src/utils/CryptoUtils.cpp
    ../game_server/src/utils/StringUtils.cpp
)

# OpenSSL
find_package(OpenSSL REQUIRED)
find_package(Threads REQUIRED)

# Executable daemon
add_executable(daemon main.cpp ${SOURCES} ${SERVER_SOURCES})
target_link_libraries(daemon OpenSSL::SSL OpenSSL::Crypto Threads::Threads)

# Executable stresser
add_executable(stresser stresser.cpp ${SOURCES} ${SERVER_SOURCES})
target_link_libraries(stresser OpenSSL::SSL OpenSSL::Crypto Threads::Threads)
