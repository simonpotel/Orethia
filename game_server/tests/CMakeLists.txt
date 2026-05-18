cmake_minimum_required(VERSION 3.15)

include(FetchContent)
FetchContent_Declare(
  googletest
  URL https://github.com/google/googletest/archive/refs/tags/v1.14.0.zip
)

set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(googletest)

include(GoogleTest)

file(GLOB_RECURSE SERVER_SOURCES 
    ${PROJECT_SOURCE_DIR}/src/*.cpp
)

function(add_server_test TEST_NAME TEST_FILE)
    add_executable(${TEST_NAME}
        ${TEST_FILE}
        ${SERVER_SOURCES}
    )
    
    target_include_directories(${TEST_NAME} PRIVATE 
        ${PROJECT_SOURCE_DIR}/includes
    )
    
    target_link_libraries(${TEST_NAME} PRIVATE
        GTest::gtest_main
        GTest::gtest
        Threads::Threads
        OpenSSL::SSL
        OpenSSL::Crypto
        CURL::libcurl
    )
    
    gtest_discover_tests(${TEST_NAME})
endfunction()

add_server_test(test_single_game test_single_game.cpp)
add_server_test(001_hitbox 001_hitbox.cpp)
add_server_test(002_weather 002_weather.cpp)
add_server_test(003_time 003_time.cpp)
add_server_test(004_chat 004_chat.cpp)
add_server_test(005_entity 005_entity.cpp)
add_server_test(006_troop 006_troop.cpp)
add_server_test(007_network 007_network.cpp)
add_server_test(008_terrain 008_terrain.cpp)
add_server_test(009_troop_navigation_bench 009_troop_navigation_bench.cpp)
add_server_test(010_model_utils 010_model_utils.cpp)
add_server_test(011_sailship 011_sailship.cpp)
add_server_test(012_regions 012_regions.cpp)
add_server_test(099_spec_gap 099_spec_gap.cpp)

message(STATUS "Load tests configured: 14 test suites")
