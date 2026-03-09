"use client";

import { usePathname } from "next/navigation";
import Collapsible from "@/components/ui/Collapsible";
import Link from "next/link";
import type { DocChapter } from "@/lib/docs";

const COLLAPSE_WHEN_MORE_THAN = 6;

interface SidebarProps {
    chapters: DocChapter[];
    onNavigate?: () => void;
}

function slugToHref(slug: string): string {
    return `/${slug}`;
}

function ChapterList({
    chapter,
    pathname,
    onNavigate,
}: {
    chapter: DocChapter;
    pathname: string;
    onNavigate?: () => void;
}) {
    return (
        <ul className="space-y-0.5">
            {chapter.children.map((link) => {
                const href = slugToHref(link.slug);
                const isActive = pathname === href;
                return (
                    <li key={link.slug}>
                        <Link
                            href={href}
                            onClick={onNavigate}
                            className={`block rounded-md py-2 px-3 text-sm transition-colors ${isActive
                                ? "font-medium text-[var(--text-primary)] bg-[var(--bg-muted)]"
                                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                                }`}
                        >
                            {link.title}
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

export default function Sidebar({ chapters, onNavigate }: SidebarProps) {
    const pathname = usePathname();

    return (
        <nav
            className="p-4 space-y-6 h-full overflow-y-auto"
            aria-label="Documentation"
        >
            {chapters.map((chapter) => {
                const useCollapse = chapter.children.length > COLLAPSE_WHEN_MORE_THAN;
                const hasActive = chapter.children.some(
                    (c) => pathname === slugToHref(c.slug)
                );

                if (useCollapse) {
                    return (
                        <Collapsible
                            key={chapter.title}
                            title={chapter.title}
                            defaultOpen={hasActive}
                        >
                            <ChapterList chapter={chapter} pathname={pathname} onNavigate={onNavigate} />
                        </Collapsible>
                    );
                }

                return (
                    <div key={chapter.title}>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-2 px-3">
                            {chapter.title}
                        </p>
                        <ChapterList chapter={chapter} pathname={pathname} onNavigate={onNavigate} />
                    </div>
                );
            })}
        </nav>
    );
}
