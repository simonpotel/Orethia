#ifndef STRESS_STRESSER_HPP
#define STRESS_STRESSER_HPP

#include "net/Client.hpp"
#include <vector>
#include <memory>
#include <atomic>
#include <chrono>
#include <mutex>

namespace stress {

// structure pour suivre l'état d'un client individuel
struct ClientStats {
    int id;
    std::atomic<bool> connected{false};
    std::atomic<bool> joinedLobby{false};
    // timestamp du dernier message reçu
    std::chrono::steady_clock::time_point lastMessageTime;
    std::mutex timeMutex;
    std::atomic<int> messageCount{0};
};

class Stresser {
public:
    static constexpr int DEFAULT_CLIENT_COUNT = 15000;
    static constexpr int TARGET_LOBBY_ID = 0;

    Stresser(int count = DEFAULT_CLIENT_COUNT);
    ~Stresser();

    // lance les clients et le monitoring
    void run();

private:
    int clientCount;
    std::atomic<bool> running{false};

    // liste des clients et leurs stats associées
    std::vector<std::unique_ptr<net::Client>> clients;
    std::vector<std::shared_ptr<ClientStats>> stats;

    // boucle de monitoring qui check les timeouts
    void monitorLoop();
};

} // namespace stress

#endif
