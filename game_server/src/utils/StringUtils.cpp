#include "utils/StringUtils.hpp"
#include <algorithm>
#include <cctype>

static std::string toLower(const std::string& str) {
    std::string result = str;
    std::transform(result.begin(), result.end(), result.begin(),
        [](unsigned char c) { return std::tolower(c); });
    return result;
}

static std::string trim(const std::string& value) {
    size_t start = 0;
    while (start < value.size() && std::isspace(static_cast<unsigned char>(value[start]))) {
        start++;
    }

    size_t end = value.size();
    while (end > start && std::isspace(static_cast<unsigned char>(value[end - 1]))) {
        end--;
    }

    return value.substr(start, end - start);
}

std::string StringUtils::extractValue(const std::string& text, const std::string& key) {
    std::string normalizedKey = key;
    size_t colon = normalizedKey.find(':');
    if (colon != std::string::npos) {
        normalizedKey = normalizedKey.substr(0, colon);
    }
    normalizedKey = toLower(trim(normalizedKey));

    size_t lineStart = 0;
    while (lineStart < text.size()) {
        size_t lineEnd = text.find("\r\n", lineStart);
        if (lineEnd == std::string::npos) {
            lineEnd = text.size();
        }

        std::string line = text.substr(lineStart, lineEnd - lineStart);
        size_t headerColon = line.find(':');
        if (headerColon != std::string::npos) {
            std::string lineKey = toLower(trim(line.substr(0, headerColon)));
            if (lineKey == normalizedKey) {
                return trim(line.substr(headerColon + 1));
            }
        }

        if (lineEnd == text.size()) break;
        lineStart = lineEnd + 2;
    }

    return "";
}
