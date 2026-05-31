import React from "react";
import type { MDXComponents } from "mdx/types";
import { Table } from "./Table";
import { CodeBlock } from "./CodeBlock";
import { Reference, References } from "./Reference";
import { ImagePreview } from "./ImagePreview";
import { Mermaid } from "./Mermaid";

function slugify(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\p{L}\p{N}-]/gu, "");
}

function nodeToText(node: React.ReactNode): string {
    if (typeof node === "string") return node;
    if (typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(nodeToText).join("");
    if (React.isValidElement(node) && node.props && typeof node.props === "object" && "children" in node.props)
        return nodeToText((node.props as { children?: React.ReactNode }).children);
    return "";
}

function getCodeFromPre(children: React.ReactNode): { lang: string; code: string } | null {
    const first = React.Children.toArray(children)[0];
    if (!React.isValidElement(first)) return null;
    const { className, children: preChildren } = (first.props || {}) as {
        className?: string;
        children?: React.ReactNode;
    };
    if (typeof className !== "string" || !className.includes("language-")) return null;
    const lang = className.match(/language-(\S+)/)?.[1] ?? "python";
    return { lang, code: nodeToText(preChildren).trim() };
}

const heading =
    (Tag: "h1" | "h2" | "h3", className: string) =>
        (props: React.ComponentProps<"h1">) => {
            const id = slugify(nodeToText(props.children)) || undefined;
            return <Tag id={id} className={className} {...props} />;
        };

function ManualHero({
    title,
    subtitle,
    image = "/player-guide/Background.webp",
}: {
    title: string;
    subtitle: string;
    image?: string;
}) {
    return (
        <section className="relative mb-10 overflow-hidden rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)]">
            <div className="absolute inset-0">
                <img src={image} alt="" className="h-full w-full object-cover opacity-45" />
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/88 to-[var(--bg-primary)]/34" />
            </div>
            <div className="relative grid min-h-[320px] gap-6 p-6 sm:p-8 md:grid-cols-[1fr_220px] md:items-end">
                <div className="max-w-xl">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--text-muted)]">Manuel du joueur</p>
                    <h1 className="mb-4 text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">{title}</h1>
                    <p className="text-base leading-7 text-[var(--text-secondary)]">{subtitle}</p>
                </div>
                <img
                    src="/player-guide/speaking.webp"
                    alt=""
                    className="hidden max-h-[300px] justify-self-end object-contain drop-shadow-2xl md:block"
                />
            </div>
        </section>
    );
}

function ManualGrid({ children }: { children: React.ReactNode }) {
    return <div className="my-6 grid gap-4 sm:grid-cols-2">{children}</div>;
}

function ManualCard({
    title,
    icon,
    children,
}: {
    title: string;
    icon?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4">
            <div className="mb-3 flex items-center gap-3">
                {icon && <img src={icon} alt="" className="h-9 w-9 rounded-md object-contain" />}
                <h3 className="m-0 text-base font-semibold text-[var(--text-primary)]">{title}</h3>
            </div>
            <div className="text-sm leading-6 text-[var(--text-secondary)]">{children}</div>
        </div>
    );
}

function CharacterNote({
    image = "/player-guide/explanation.webp",
    children,
}: {
    image?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="my-8 grid overflow-hidden rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)] sm:grid-cols-[140px_1fr]">
            <div className="relative hidden min-h-40 bg-[var(--bg-hover)] sm:block">
                <img src={image} alt="" className="absolute bottom-[-28px] left-2 h-52 w-auto object-contain" />
            </div>
            <div className="p-5 text-[var(--text-primary)]">{children}</div>
        </div>
    );
}

function IconRow({
    items,
}: {
    items: Array<{ icon: string; label: string; text: string }>;
}) {
    return (
        <div className="my-6 grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
                <div key={item.label} className="flex gap-3 rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-3">
                    <img src={item.icon} alt="" className="h-10 w-10 shrink-0 object-contain" />
                    <div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</div>
                        <div className="text-sm leading-6 text-[var(--text-secondary)]">{item.text}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function ManualStep({
    number,
    title,
    children,
}: {
    number: string;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="my-4 flex gap-4 rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--bg-accent)] text-sm font-bold text-[var(--accent-foreground)]">
                {number}
            </div>
            <div>
                <h3 className="m-0 mb-1 text-base font-semibold text-[var(--text-primary)]">{title}</h3>
                <div className="text-sm leading-6 text-[var(--text-secondary)]">{children}</div>
            </div>
        </div>
    );
}

export function useMDXComponents(components: MDXComponents = {}): MDXComponents {
    return {
        h1: heading("h1", "text-3xl font-bold tracking-tight text-[var(--text-primary)] mt-8 mb-6 scroll-mt-24"),
        h2: heading("h2", "text-xl font-semibold text-[var(--text-primary)] mt-12 mb-4 scroll-mt-24"),
        h3: heading("h3", "text-lg font-medium text-[var(--text-primary)] mt-8 mb-3 scroll-mt-24"),
        p: (props) => (
            <p className="text-[var(--text-primary)] leading-relaxed mb-5" {...props} />
        ),
        ul: (props) => (
            <ul className="list-disc pl-6 mb-5 space-y-2 text-[var(--text-primary)]" {...props} />
        ),
        ol: (props) => (
            <ol className="list-decimal pl-6 mb-5 space-y-2 text-[var(--text-primary)]" {...props} />
        ),
        li: (props) => <li className="leading-relaxed" {...props} />,
        strong: (props) => <strong className="font-semibold text-[var(--text-primary)]" {...props} />,
        hr: () => <hr className="my-12 border-t border-[var(--border-secondary)]" />,
        blockquote: (props) => (
            <blockquote className="border-l-2 border-[var(--border-secondary)] pl-4 my-6 text-[var(--text-secondary)] italic" {...props} />
        ),
        code: (props) => (
            <code
                className="notranslate px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-sm font-[var(--font-geist-mono)] text-[var(--text-primary)]"
                {...props}
            />
        ),
        pre: (props: React.ComponentProps<"pre">) => {
            const parsed = getCodeFromPre(props.children);
            if (parsed) {
                if (parsed.lang === "mermaid") {
                    return <Mermaid chart={parsed.code} />;
                }
                return <CodeBlock language={parsed.lang}>{parsed.code}</CodeBlock>;
            }
            return (
                <pre
                    className="notranslate p-4 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-muted)] overflow-x-auto mb-5 text-sm font-[var(--font-mono)] text-[var(--text-primary)]"
                    {...props}
                />
            );
        },
        table: (props) => (
            <div className="my-6 overflow-x-auto">
                <table className="w-full text-sm border-collapse" {...props} />
            </div>
        ),
        thead: (props) => <thead className="border-b border-[var(--border-secondary)]" {...props} />,
        th: (props) => <th className="text-left py-2.5 px-3 font-semibold text-[var(--text-primary)]" {...props} />,
        td: (props) => <td className="py-2.5 px-3 border-b border-[var(--border-muted)] text-[var(--text-primary)]" {...props} />,
        Table,
        CodeBlock,
        Reference,
        References,
        ImagePreview,
        ManualHero,
        ManualGrid,
        ManualCard,
        CharacterNote,
        IconRow,
        ManualStep,
        Important: ({ children, color = "#3b82f6" }: { children: React.ReactNode; color?: string }) => (
            <div 
                style={{ borderLeftColor: color, backgroundColor: `${color}1A` }} 
                className="p-4 rounded-r-lg border-l-4 my-6 text-[var(--text-primary)] font-medium"
            >
                {children}
            </div>
        ),
        a: (props) => {
            const { href, ...rest } = props;
            const safeHref =
                typeof href === "string" && /^\s*javascript:/i.test(href)
                    ? "#"
                    : href;
            return (
                <a
                    className="text-[var(--border-primary)] hover:opacity-[var(--hover-opacity)] underline transition-opacity"
                    href={safeHref}
                    rel={typeof safeHref === "string" && safeHref.startsWith("http") ? "noopener noreferrer" : undefined}
                    {...rest}
                />
            );
        },
        ...components,
    };
}
