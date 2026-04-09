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
