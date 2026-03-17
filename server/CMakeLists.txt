cmake_minimum_required(VERSION 3.15)
project(Server VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_BINARY_DIR}/bin)

include_directories(${PROJECT_SOURCE_DIR}/includes)

file(GLOB_RECURSE SOURCES 
    ${PROJECT_SOURCE_DIR}/src/*.cpp
)

add_executable(server 
    server.cpp
    ${SOURCES}
)

target_include_directories(server PRIVATE 
    ${PROJECT_SOURCE_DIR}/includes
)

# threads requis
find_package(Threads REQUIRED)
target_link_libraries(server PRIVATE Threads::Threads)

# openssl pour websocket
find_package(OpenSSL REQUIRED)
target_link_libraries(server PRIVATE OpenSSL::SSL OpenSSL::Crypto)

# activation des tests (optionnel, activé avec -DBUILD_TESTS=ON)
option(BUILD_TESTS "Build tests" ON)
if(BUILD_TESTS)
    add_subdirectory(tests)
    add_executable(test_collisions tests/test_collisions.cpp ${SOURCES})
    target_link_libraries(test_collisions PRIVATE Threads::Threads OpenSSL::SSL OpenSSL::Crypto)
endif()
