#include "stress/Stresser.hpp"
#include <iostream>
#include <string>

int main(int argc, char* argv[]) {
    // prend la valeur par défault pour le nombre de connexions
    int count = stress::Stresser::DEFAULT_CLIENT_COUNT;
    
    // peut surcharger le nombre de connexion example : ./stresser 1000 
    if (argc > 1) {
        try {
            count = std::stoi(argv[1]);
        } catch (...) {
            std::cerr << "Invalid argument for client count" << std::endl;
            return 1;
        }
    }

    std::cout << "Starting Stresser with " << count << " clients..." << std::endl;
    
    try {
        stress::Stresser stresser(count);
        stresser.run();
    } catch (const std::exception& e) {
        std::cerr << "Fatal error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}
