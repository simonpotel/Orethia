#ifndef NET_CONFIG_HPP
#define NET_CONFIG_HPP

#include <string>

namespace net {

class Config {
public:
    static constexpr const char* SERVER_HOST = "server.orethia.com";
    static constexpr int SERVER_PORT = 443;
    static constexpr bool SERVER_SECURE = true;
};

} // namespace net

#endif
