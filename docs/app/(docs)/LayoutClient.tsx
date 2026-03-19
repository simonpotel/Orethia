"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import Navbar from "@/components/docs/Navbar";
import Sidebar from "@/components/docs/Sidebar";
import Toc from "@/components/docs/Toc";
import { Menu, X } from "lucide-react";
import type { DocChapter, DocLink } from "@/lib/docs";

interface LayoutClientProps {
    chapters: DocChapter[];
    searchIndex: DocLink[];
    children: React.ReactNode;
}

export default function LayoutClient({
    chapters,
    searchIndex,
    children,
}: LayoutClientProps) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const overlayRef = useRef<HTMLDivElement>(null);
    const mobileSidebarRef = useRef<HTMLElement>(null);

    // Mobile sidebar + overlay animation
    useEffect(() => {
        const sidebar = mobileSidebarRef.current;
        const overlay = overlayRef.current;
        if (!sidebar || !overlay) return;

        if (sidebarOpen) {
            gsap.set(overlay, { display: "block" });
            gsap.to(overlay, { opacity: 1, duration: 0.25, ease: "power2.out" });
            gsap.to(sidebar, { x: 0, duration: 0.35, ease: "power3.out" });
        } else {
            gsap.to(overlay, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.in",
                onComplete: () => {
                    gsap.set(overlay, { display: "none" });
                },
            });
            gsap.to(sidebar, { x: "-100%", duration: 0.3, ease: "power3.inOut" });
        }
    }, [sidebarOpen]);

    const closeSidebar = useCallback(() => setSidebarOpen(false), []);

    return (
        <div className="min-h-screen bg-[var(--background)]">
            <header className="fixed top-0 left-0 right-0 z-50">
                <Navbar
                    searchIndex={searchIndex}
                    menuButton={
                        <button
                            type="button"
                            onClick={() => setSidebarOpen((o) => !o)}
                            className="flex lg:hidden items-center justify-center w-9 h-9 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
                            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
                        >
                            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                        </button>
                    }
                />
            </header>

            {/* Mobile overlay */}
            <div
                ref={overlayRef}
                className="fixed inset-0 z-30 bg-black/20 lg:hidden"
                style={{ display: "none", opacity: 0 }}
                aria-hidden
                onClick={closeSidebar}
            />

            {/* Mobile sidebar */}
            <aside
                ref={mobileSidebarRef}
                className="fixed top-14 left-0 bottom-0 z-40 w-60 flex flex-col bg-[var(--bg-primary)] border-r border-[var(--border-muted)] overflow-y-auto lg:hidden"
                style={{ transform: "translateX(-100%)" }}
            >
                <div className="min-h-0 flex-1">
                    <Sidebar chapters={chapters} onNavigate={closeSidebar} />
                </div>
            </aside>

            {/* Desktop sidebar */}
            <aside className="fixed top-14 left-0 bottom-0 z-40 w-60 hidden lg:flex flex-col bg-[var(--bg-primary)] border-r border-[var(--border-muted)] overflow-y-auto">
                <div className="min-h-0 flex-1">
                    <Sidebar chapters={chapters} onNavigate={closeSidebar} />
                </div>
            </aside>

            <aside className="fixed top-14 right-0 bottom-0 z-30 hidden w-52 xl:flex xl:items-center xl:justify-end xl:pr-6">
                <Toc />
            </aside>

            <main className="pt-14 lg:ml-60 min-h-[calc(100vh-3.5rem)] xl:mr-52">
                <div key={pathname} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-16">
                    {children}
                </div>
            </main>
        </div>
    );
}
