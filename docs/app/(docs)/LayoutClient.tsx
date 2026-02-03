"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { LenisProvider } from "@/contexts/LenisContext";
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

    return (
        <LenisProvider>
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

                <div
                    className={`fixed inset-0 z-30 bg-black/20 lg:hidden ${sidebarOpen ? "block" : "hidden"}`}
                    aria-hidden
                    onClick={() => setSidebarOpen(false)}
                />

                <aside
                    className={`fixed top-14 left-0 bottom-0 z-40 w-60 flex flex-col bg-[var(--bg-primary)] border-r border-[var(--border-muted)] transition-transform duration-200 ease-out lg:block ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
                        }`}
                >
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        <Sidebar chapters={chapters} onNavigate={() => setSidebarOpen(false)} />
                    </div>
                    <div
                        className="pointer-events-none absolute bottom-0 left-0 right-0 h-12 shrink-0 bg-gradient-to-t from-[var(--bg-primary)] to-transparent"
                        aria-hidden
                    />
                </aside>

                <aside className="fixed top-14 right-0 bottom-0 z-30 hidden w-52 xl:flex xl:items-start xl:pt-8 xl:pr-6">
                    <Toc />
                </aside>

                <main className="pt-14 lg:ml-60 min-h-[calc(100vh-3.5rem)] xl:mr-52">
                    <div key={pathname} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-16">
                        {children}
                    </div>
                </main>
            </div>
        </LenisProvider>
    );
}
