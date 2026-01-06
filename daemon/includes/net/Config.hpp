#ifndef NET_CONFIG_HPP
#define NET_CONFIG_HPP

#include <string>

namespace net {

class Config {
public:
    static constexpr const char* SERVER_HOST = "localhost";
    static constexpr int SERVER_PORT = 3041;
};

} // namespace net

#endif
