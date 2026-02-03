"use client";

import { useState, useRef, useEffect } from "react";
import { Languages, Check, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useOutsideClick } from "@/hooks/useOutsideClick";

const languages = [
    { code: "en", name: "English", flag: "🇺🇸" },
    { code: "fr", name: "Français", flag: "🇫🇷" },
    { code: "es", name: "Español", flag: "🇪🇸" },
    { code: "de", name: "Deutsch", flag: "🇩🇪" },
    { code: "it", name: "Italiano", flag: "🇮🇹" },
    { code: "pt", name: "Português", flag: "🇵🇹" },
    { code: "ru", name: "Русский", flag: "🇷🇺" },
    { code: "zh-CN", name: "中文 (简体)", flag: "🇨🇳" },
    { code: "zh-TW", name: "中文 (繁體)", flag: "🇹🇼" },
    { code: "ja", name: "日本語", flag: "🇯🇵" },
    { code: "ko", name: "한국어", flag: "🇰🇷" },
    { code: "ar", name: "العربية", flag: "🇸🇦" },
    { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
    { code: "tr", name: "Türkçe", flag: "🇹🇷" },
    { code: "nl", name: "Nederlands", flag: "🇳🇱" },
    { code: "pl", name: "Polski", flag: "🇵🇱" },
    { code: "vi", name: "Tiếng Việt", flag: "🇻🇳" },
    { code: "th", name: "ไทย", flag: "🇹🇭" },
    { code: "id", name: "Bahasa Indonesia", flag: "🇮🇩" },
    { code: "sv", name: "Svenska", flag: "🇸🇪" },
    { code: "no", name: "Norsk", flag: "🇳🇴" },
    { code: "da", name: "Dansk", flag: "🇩🇰" },
    { code: "fi", name: "Suomi", flag: "🇫🇮" },
    { code: "cs", name: "Čeština", flag: "🇨🇿" },
    { code: "el", name: "Ελληνικά", flag: "🇬🇷" },
    { code: "hu", name: "Magyar", flag: "🇭🇺" },
    { code: "ro", name: "Română", flag: "🇷🇴" },
    { code: "uk", name: "Українська", flag: "🇺🇦" },
    { code: "he", name: "עברית", flag: "🇮🇱" },
    { code: "fa", name: "فارسی", flag: "🇮🇷" },
    { code: "bn", name: "বাংলা", flag: "🇧🇩" },
    { code: "ta", name: "தமிழ்", flag: "🇮🇳" },
    { code: "te", name: "తెలుగు", flag: "🇮🇳" },
];

export function LanguagePicker() {
    const [isOpen, setIsOpen] = useState(false);
    const [currentLang, setCurrentLang] = useState("en");
    const containerRef = useRef<HTMLDivElement>(null);

    useOutsideClick(containerRef, () => setIsOpen(false));

    useEffect(() => {
        const cookies = document.cookie.split("; ");
        const googtrans = cookies.find((c) => c.startsWith("googtrans="));
        if (googtrans) {
            const lang = googtrans.split("/").pop();
            if (lang) setCurrentLang(lang);
        }
    }, []);

    const handleLanguageChange = (langCode: string) => {
        // Google Translate uses a cookie to store the selection
        // Format: /en/fr (from English to French)
        const domain = window.location.hostname === "localhost" ? "" : `.${window.location.hostname.split(".").slice(-2).join(".")}`;

        // Helper to set cookie for different domains
        const setCookie = (name: string, value: string, days: number) => {
            const date = new Date();
            date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
            const expires = "; expires=" + date.toUTCString();
            document.cookie = name + "=" + value + expires + "; path=/";
            if (domain) {
                document.cookie = name + "=" + value + expires + "; path=/; domain=" + domain;
            }
        };

        if (langCode === "en") {
            setCookie("googtrans", "", -1);
        } else {
            setCookie("googtrans", `/en/${langCode}`, 1);
        }

        setCurrentLang(langCode);
        setIsOpen(false);
        window.location.reload();
    };

    const selectedLang = languages.find(l => l.code === currentLang) || languages[0];

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 h-9 px-3 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-all focus-visible:outline-none border border-transparent hover:border-[var(--border-secondary)]"
            >
                <Languages className="w-4 h-4" />
                <span className="text-[13px] font-medium hidden sm:inline-block">
                    {selectedLang.flag}
                </span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute right-0 top-full mt-2 w-48 py-1.5 bg-[var(--bg-primary)] border border-[var(--border-secondary)] rounded-xl shadow-xl z-50 overflow-hidden"
                    >
                        <div className="px-3 py-2 text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                            Select Language
                        </div>
                        <div className="max-h-[320px] overflow-y-auto">
                            {languages.map((lang) => (
                                <button
                                    key={lang.code}
                                    onClick={() => handleLanguageChange(lang.code)}
                                    className={`w-full flex items-center justify-between px-3 py-2 text-sm transition-colors ${currentLang === lang.code
                                        ? "text-[var(--text-primary)] bg-[var(--bg-muted)] font-medium"
                                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-base">{lang.flag}</span>
                                        <span>{lang.name}</span>
                                    </div>
                                    {currentLang === lang.code && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
