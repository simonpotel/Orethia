"use client";

import { usePathname } from "next/navigation";
import Collapsible from "@/components/ui/Collapsible";
import Link from "next/link";
import type { DocChapter, DocSubgroup } from "@/lib/docs";

interface SidebarProps {
    chapters: DocChapter[];
    onNavigate?: () => void;
}

function slugToHref(slug: string): string {
    return `/${slug}`;
}

function LinkList({
    items,
    pathname,
    onNavigate,
}: {
    items: { title: string; slug: string }[];
    pathname: string;
    onNavigate?: () => void;
}) {
    return (
        <ul className="space-y-0.5">
            {items.map((link) => {
                const href = slugToHref(link.slug);
                const isActive = pathname === href;
                return (
                    <li key={link.slug}>
                        <Link
                            href={href}
                            onClick={onNavigate}
                            title={link.title}
                            className={`block rounded-md py-2 px-3 text-sm truncate transition-colors duration-150 ${isActive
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

function SubgroupSection({
    subgroup,
    pathname,
    onNavigate,
}: {
    subgroup: DocSubgroup;
    pathname: string;
    onNavigate?: () => void;
}) {
    const hasActive = subgroup.children.some(
        (c) => pathname === slugToHref(c.slug)
    );

    return (
        <Collapsible title={subgroup.title} defaultOpen={hasActive}>
            <LinkList items={subgroup.children} pathname={pathname} onNavigate={onNavigate} />
        </Collapsible>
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
                const allLinks = [
                    ...chapter.children,
                    ...(chapter.subgroups?.flatMap((sg) => sg.children) ?? []),
                ];
                const hasActive = allLinks.some(
                    (c) => pathname === slugToHref(c.slug)
                );

                const isRootChapter = chapter.title === "Introduction";

                if (isRootChapter) {
                    return (
                        <div key={chapter.title}>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-2 px-3">
                                {chapter.title}
                            </p>
                            <LinkList items={chapter.children} pathname={pathname} onNavigate={onNavigate} />
                        </div>
                    );
                }

                return (
                    <div key={chapter.title}>
                        <Collapsible
                            title={chapter.title}
                            defaultOpen
                        >
                            <LinkList items={chapter.children} pathname={pathname} onNavigate={onNavigate} />
                            {chapter.subgroups?.map((sg) => (
                                <div key={sg.title} className="mt-2">
                                    <SubgroupSection subgroup={sg} pathname={pathname} onNavigate={onNavigate} />
                                </div>
                            ))}
                        </Collapsible>
                    </div>
                );
            })}
        </nav>
    );
}
