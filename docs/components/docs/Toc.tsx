"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

export type TocItem = { level: 1 | 2 | 3; id: string; text: string };

const ARTICLE_SELECTOR = "#docs-article";
const TOC_MAX_HEIGHT = "min(70vh, 420px)";
const VIEWPORT_OFFSET_PX = 100;
const PAGE_BOTTOM_OFFSET_PX = 50;
const ANIM_DURATION = 0.2;
const ANIM_EASE = "power2.out";
const ITEM_INDENT = { 1: 0, 2: 12, 3: 24 } as const;
const SCROLL_DEBOUNCE_PX = 2;

function readTocItems(): TocItem[] {
    const el = document.querySelector(ARTICLE_SELECTOR);
    if (!el) return [];
    const headings = el.querySelectorAll("h1[id], h2[id], h3[id]");
    const seen = new Set<string>();
    const items: TocItem[] = [];
    headings.forEach((h) => {
        const id = h.id;
        if (seen.has(id)) return;
        seen.add(id);
        const text = (h.textContent ?? "").trim();
        const level = h.tagName === "H1" ? 1 : h.tagName === "H2" ? 2 : 3;
        if (id && text) items.push({ level, id, text });
    });
    return items;
}

function getActiveIdFromScroll(items: TocItem[]): string | null {
    if (items.length === 0) return null;
    const scrollBottom = window.scrollY + window.innerHeight;
    const pageBottom = document.documentElement.scrollHeight - PAGE_BOTTOM_OFFSET_PX;
    if (scrollBottom >= pageBottom) return items[items.length - 1].id;

    let active = items[0].id;
    for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= VIEWPORT_OFFSET_PX) active = item.id;
    }
    return active;
}

function computeScrollTop(
    linkTop: number,
    linkHeight: number,
    wrapHeight: number,
    maxScroll: number
): number {
    const centerScroll = linkTop + linkHeight / 2 - wrapHeight / 2;
    const scrollMin = linkTop + linkHeight - wrapHeight;
    const scrollMax = linkTop;
    const clamped = Math.max(scrollMin, Math.min(scrollMax, centerScroll));
    return Math.max(0, Math.min(maxScroll, clamped));
}

function useTocItems(pathname: string): TocItem[] {
    const [items, setItems] = useState<TocItem[]>([]);
    useEffect(() => {
        setItems([]);
        const t = setTimeout(() => setItems(readTocItems()), 50);
        return () => clearTimeout(t);
    }, [pathname]);
    return items;
}

function useActiveId(items: TocItem[]): string | null {
    const [activeId, setActiveId] = useState<string | null>(null);
    const rafRef = useRef<number>(0);

    useEffect(() => {
        if (items.length === 0) return;
        const onScroll = () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(() => {
                rafRef.current = 0;
                setActiveId(getActiveIdFromScroll(items));
            });
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", onScroll);
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [items]);

    return activeId;
}

export default function Toc() {
    const pathname = usePathname();
    const items = useTocItems(pathname);
    const activeId = useActiveId(items);

    const indicatorRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const scrollWrapRef = useRef<HTMLDivElement>(null);

    const syncIndicatorAndScroll = useCallback(() => {
        if (!activeId || !listRef.current || !indicatorRef.current || !scrollWrapRef.current) return;
        const activeLink = listRef.current.querySelector<HTMLElement>(`a[href="#${activeId}"]`);
        if (!activeLink) return;

        const wrap = scrollWrapRef.current;
        const { offsetTop, offsetHeight } = activeLink;
        const wrapHeight = wrap.clientHeight;
        const maxScroll = wrap.scrollHeight - wrapHeight;

        gsap.to(indicatorRef.current, {
            y: offsetTop,
            height: offsetHeight,
            duration: ANIM_DURATION,
            ease: ANIM_EASE,
            opacity: 1,
        });

        const targetScroll = computeScrollTop(offsetTop, offsetHeight, wrapHeight, maxScroll);
        if (Math.abs(wrap.scrollTop - targetScroll) > SCROLL_DEBOUNCE_PX) {
            gsap.to(wrap, {
                scrollTop: targetScroll,
                duration: ANIM_DURATION,
                ease: ANIM_EASE,
            });
        }
    }, [activeId]);

    useEffect(() => {
        syncIndicatorAndScroll();
    }, [syncIndicatorAndScroll]);

    const handleLinkClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const target = document.getElementById(id);
        if (target) {
            window.scrollTo({ top: target.offsetTop - 80, behavior: "smooth" });
        }
    }, []);

    if (items.length === 0) return null;

    return (
        <nav
            className="flex flex-col overflow-hidden"
            style={{ maxHeight: TOC_MAX_HEIGHT }}
            aria-label="Page outline"
        >
            <div
                ref={scrollWrapRef}
                className="overflow-y-auto overflow-x-hidden overscroll-contain scroll-smooth pr-2 -mr-2"
                style={{ scrollbarGutter: "stable" }}
            >
                <div className="relative pl-4 border-l border-[var(--border-secondary)] py-4">
                    <div
                        ref={indicatorRef}
                        className="absolute left-[-1px] top-0 w-[2px] bg-[var(--accent)] opacity-0 z-10 rounded-full"
                        style={{ willChange: "transform" }}
                    />
                    <ul ref={listRef} className="space-y-3 text-[13px]">
                        {items.map((item) => (
                            <li key={item.id} style={{ paddingLeft: ITEM_INDENT[item.level] }}>
                                <a
                                    href={`#${item.id}`}
                                    onClick={(e) => handleLinkClick(e, item.id)}
                                    className={`block transition-colors duration-200 line-clamp-2 py-0.5 ${
                                        activeId === item.id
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
            </div>
        </nav>
    );
}
