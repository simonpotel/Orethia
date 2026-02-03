"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

export type TocItem = { level: 1 | 2 | 3; id: string; text: string };

const ARTICLE_SELECTOR = "#docs-article";

export default function Toc() {
    const pathname = usePathname();
    const [items, setItems] = useState<TocItem[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const indicatorRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLUListElement>(null);

    // Read headings from the article (only the first matching article, dedupe by id)
    useEffect(() => {
        setItems([]); // Clear immediately on route change to avoid showing stale/duplicate entries
        const read = () => {
            const el = document.querySelector(ARTICLE_SELECTOR);
            if (!el) {
                setItems([]);
                return;
            }
            const headings = el.querySelectorAll("h1[id], h2[id], h3[id]");
            const seen = new Set<string>();
            const next: TocItem[] = [];
            headings.forEach((h) => {
                const id = h.id;
                if (seen.has(id)) return;
                seen.add(id);
                const text = (h.textContent ?? "").trim();
                const tag = h.tagName.toLowerCase();
                const level = tag === "h1" ? 1 : tag === "h2" ? 2 : 3;
                if (id && text) next.push({ level, id, text });
            });
            setItems(next);
        };
        const t = setTimeout(read, 100); // Small delay to wait for MDX render
        return () => clearTimeout(t);
    }, [pathname]);

    // Active Section Observer
    useEffect(() => {
        if (items.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.find((e) => e.isIntersecting);
                if (visible) {
                    setActiveId(visible.target.id);
                }
            },
            {
                rootMargin: "-80px 0% -80% 0%", // Focus on top portion of viewport
                threshold: 0,
            }
        );

        items.forEach((item) => {
            const h = document.getElementById(item.id);
            if (h) observer.observe(h);
        });

        const handleScroll = () => {
            const scrollPosition = window.innerHeight + window.scrollY;
            const threshold = document.documentElement.scrollHeight - 50;
            if (scrollPosition >= threshold) {
                setActiveId(items[items.length - 1].id);
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", handleScroll);
        };
    }, [items]);

    // GSAP Animation for the indicator
    useEffect(() => {
        if (!activeId || !containerRef.current || !indicatorRef.current) return;

        const activeLink = containerRef.current.querySelector(
            `a[href="#${activeId}"]`
        ) as HTMLElement;

        if (activeLink) {
            const { offsetTop, offsetHeight } = activeLink;

            gsap.to(indicatorRef.current, {
                y: offsetTop,
                height: offsetHeight,
                duration: 0.4,
                ease: "power2.out",
                opacity: 1,
            });
        }
    }, [activeId]);

    if (items.length === 0) return null;

    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const target = document.getElementById(id);
        if (target) {
            window.scrollTo({
                top: target.offsetTop - 80,
                behavior: "smooth",
            });
        }
    };

    return (
        <nav
            className="max-h-[calc(100vh-5rem)] overflow-y-visible"
            aria-label="Page outline"
        >
            <div className="relative pl-4 border-l border-[var(--border-secondary)]">
                {/* Moving indicator */}
                <div
                    ref={indicatorRef}
                    className="absolute left-[-1px] top-0 w-[2px] bg-[var(--accent)] opacity-0 z-10"
                    style={{ transition: "opacity 0.2s" }}
                />

                <ul ref={containerRef} className="space-y-3 text-[13px]">
                    {items.map((item) => (
                        <li
                            key={item.id}
                            style={{
                                paddingLeft: item.level === 1 ? 0 : item.level === 2 ? 12 : 24,
                            }}
                        >
                            <a
                                href={`#${item.id}`}
                                onClick={(e) => handleClick(e, item.id)}
                                className={`block transition-colors line-clamp-2 ${activeId === item.id
                                    ? "text-[var(--text-primary)] font-medium"
                                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                    }`}
                            >
                                {item.text}
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    );
}
