"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Sun, Moon } from "lucide-react";
import MenuItem from "@/components/ui/MenuItem";
import type { DocLink } from "@/lib/docs";
import { useOutsideClick } from "@/hooks/useOutsideClick";
import { useTheme } from "@/contexts/ThemeContext";
import { LanguagePicker } from "./LanguagePicker";
import Link from "next/link";

const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPod|iPhone|iPad/.test(navigator.platform);
const shortcutLabel = isMac ? "⌘K" : "Ctrl+K";

const SNIPPET_RADIUS = 50;

function getSnippet(content: string | undefined, q: string): string | null {
    if (!content || !q) return null;
    const i = content.toLowerCase().indexOf(q.toLowerCase());
    if (i === -1) return null;
    const start = Math.max(0, i - SNIPPET_RADIUS);
    const end = Math.min(content.length, i + q.length + SNIPPET_RADIUS);
    let slice = content.slice(start, end).trim();
    if (start > 0) slice = "… " + slice;
    if (end < content.length) slice = slice + " …";
    return slice.replace(/\s+/g, " ");
}

interface NavbarProps {
    searchIndex: DocLink[];
    menuButton?: React.ReactNode;
}

export default function Navbar({ searchIndex, menuButton }: NavbarProps) {
    const [query, setQuery] = useState("");
    const [showResults, setShowResults] = useState(false);
    const router = useRouter();
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const { theme, toggle } = useTheme();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                inputRef.current?.focus();
                setShowResults(true);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return [];
        return searchIndex.filter(
            (item) =>
                item.title.toLowerCase().includes(q) ||
                item.slug.toLowerCase().includes(q) ||
                (item.content && item.content.includes(q))
        );
    }, [query, searchIndex]);

    useOutsideClick(containerRef, () => setShowResults(false));

    const handleSelect = (slug: string) => {
        router.push(`/${slug}`);
        setQuery("");
        setShowResults(false);
    };

    return (
        <header className="sticky top-0 z-50 h-14 border-b border-[var(--border-muted)] bg-[var(--bg-primary)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--bg-primary)]/60">
            <div className="flex h-full items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 max-w-screen-2xl mx-auto min-w-0">
                <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
                    {menuButton}
                    <Link href="/" className="flex items-center gap-1.5 sm:gap-2 hover:opacity-70 transition-opacity shrink-0">
                        <img
                            src="/Logo_title_orethia.svg"
                            alt="Orethia"
                            className="h-5 sm:h-6 w-auto"
                        />
                        <span className="hidden sm:inline-flex px-1.5 py-0.5 text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] border border-[var(--border-secondary)] rounded shrink-0">
                            dev
                        </span>
                    </Link>
                </div>

                <div ref={containerRef} className="flex-1 min-w-0 max-w-[180px] sm:max-w-xs mx-auto relative">
                    <div className="flex items-center gap-1.5 sm:gap-2 w-full h-8 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-primary)] px-2 sm:px-3 hover:border-[var(--border-primary)] focus-within:ring-1 focus-within:ring-[var(--ring)] transition-all">
                        <Search className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                        <input
                            ref={inputRef}
                            type="search"
                            placeholder="Search..."
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setShowResults(true);
                            }}
                            onFocus={() => query.trim() && setShowResults(true)}
                            className="flex-1 min-w-0 bg-transparent border-none py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                        />
                        <kbd className="hidden sm:inline-flex items-center justify-center h-4 px-1 rounded text-[10px] font-medium text-[var(--text-muted)] border border-[var(--border-secondary)] shrink-0">
                            {shortcutLabel}
                        </kbd>
                    </div>
                    {showResults && (
                        <div className="absolute top-full left-0 right-0 mt-2 py-1 bg-[var(--bg-primary)] border border-[var(--border-secondary)] rounded-md shadow-lg max-h-[400px] overflow-y-auto">
                            {results.length === 0 ? (
                                <p className="px-3 py-6 text-sm text-center text-[var(--text-muted)]">
                                    No results found
                                </p>
                            ) : (
                                <ul>
                                    {results.map((item) => (
                                        <li key={item.slug}>
                                            <MenuItem
                                                onClick={() => handleSelect(item.slug)}
                                                title={item.title}
                                                description={getSnippet(item.content, query.trim()) ?? undefined}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>

                <LanguagePicker />

                <button
                    type="button"
                    onClick={toggle}
                    className="flex shrink-0 items-center justify-center w-9 h-9 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)]"
                    aria-label="Toggle theme"
                >
                    {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </button>
            </div>
        </header>
    );
}
