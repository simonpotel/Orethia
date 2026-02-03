"use client";

import React, { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight, oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { Copy, Check } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

function codeChildrenToString(node: React.ReactNode): string {
    if (node == null) return "";
    if (typeof node === "string") return node;
    if (typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(codeChildrenToString).join("");
    if (React.isValidElement(node) && node.props && typeof node.props === "object" && "children" in node.props)
        return codeChildrenToString((node.props as { children?: React.ReactNode }).children);
    return String(node);
}

type CodeBlockProps = {
    children?: React.ReactNode;
    language?: string;
};

export function CodeBlock({
    children,
    language = "python",
}: CodeBlockProps) {
    const [copied, setCopied] = useState(false);
    const { theme } = useTheme();
    const codeString = codeChildrenToString(children);

    const handleCopy = () => {
        void navigator.clipboard.writeText(codeString.trim());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="notranslate my-8 overflow-hidden rounded-md border border-[var(--border-secondary)] bg-[var(--bg-muted)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-secondary)] px-4 py-2.5">
                <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide">
                    {language}
                </span>
                <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                    aria-label="Copy code"
                >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                </button>
            </div>
            <SyntaxHighlighter
                language={language}
                style={theme === "dark" ? oneDark : oneLight}
                customStyle={{
                    margin: 0,
                    padding: "1rem 1rem",
                    fontSize: "14px",
                    lineHeight: 1.6,
                    background: "transparent",
                }}
                codeTagProps={{ style: { fontFamily: "var(--font-mono)" } }}
                showLineNumbers={false}
                PreTag="div"
            >
                {codeString.trim() || " "}
            </SyntaxHighlighter>
        </div>
    );
}
