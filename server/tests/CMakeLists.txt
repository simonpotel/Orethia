cmake_minimum_required(VERSION 3.15)

include(FetchContent)
FetchContent_Declare(
  googletest
  URL https://github.com/google/googletest/archive/refs/tags/v1.14.0.zip
)

set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(googletest)

enable_testing()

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
    )
    
    add_test(NAME ${TEST_NAME} COMMAND ${TEST_NAME})
endfunction()

add_server_test(test_single_game test_single_game.cpp)

message(STATUS "Load tests configured: 4 test suites")

