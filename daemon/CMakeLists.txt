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
find_package(Threads REQUIRED)

# Executable daemon
add_executable(daemon main.cpp ${SOURCES} ${SERVER_SOURCES})
target_link_libraries(daemon OpenSSL::SSL OpenSSL::Crypto Threads::Threads)

# Executable stresser
add_executable(stresser stresser.cpp ${SOURCES} ${SERVER_SOURCES})
target_link_libraries(stresser OpenSSL::SSL OpenSSL::Crypto Threads::Threads)
