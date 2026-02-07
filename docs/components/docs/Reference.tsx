"use client";

import React, { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    SiCplusplus,
    SiTypescript,
    SiDocker,
    SiJenkins,
    SiDotenv,
    SiReact,
    SiNestjs,
} from "react-icons/si";
import { FiFile, FiFolder } from "react-icons/fi";

function JsonIcon({
    className,
    style,
}: {
    className?: string;
    style?: React.CSSProperties;
}) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            style={style}
            aria-hidden
        >
            <path d="M6 4c4 0 6 2 6 8s-2 8-6 8" />
            <path d="M18 4c-4 0-6 2-6 8s2 8 6 8" />
        </svg>
    );
}

const iconMap = {
    cpp: SiCplusplus,
    typescript: SiTypescript,
    tsx: SiReact,
    docker: SiDocker,
    jenkins: SiJenkins,
    json: JsonIcon,
    env: SiDotenv,
    file: FiFile,
    directory: FiFolder,
    nest: SiNestjs,
} as const;

export type ReferenceType = keyof typeof iconMap;

const iconColors: Record<ReferenceType, string> = {
    cpp: "#00599C",
    typescript: "#3178C6",
    tsx: "#61DAFB",
    docker: "#2496ED",
    jenkins: "#D24939",
    json: "var(--text-primary)",
    env: "#ECD53F",
    file: "var(--text-secondary)",
    directory: "#F5BA0F",
    nest: "#E0234E",
};

export interface ReferenceProps {
    path: string;
    type?: ReferenceType;
    label?: string;
    className?: string;
}

export function Reference({
    path,
    type = "file",
    label,
    className = "",
}: ReferenceProps) {
    const [copied, setCopied] = useState(false);
    const Icon = iconMap[type] || iconMap.file;
    const color = iconColors[type] || iconColors.file;

    const copyPath = useCallback(() => {
        void navigator.clipboard.writeText(path).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    }, [path]);

    return (
        <span
            className={
                "inline-flex items-center gap-1.5 rounded border border-[var(--border-secondary)] bg-[var(--bg-hover)] px-2 py-1 text-xs font-[var(--font-geist-mono)] text-[var(--text-primary)] " +
                "cursor-pointer select-none transition-colors hover:border-[var(--border-primary)] hover:bg-[var(--border-muted)] " +
                className
            }
            onClick={copyPath}
            onKeyDown={(e) =>
                (e.key === "Enter" || e.key === " ") &&
                (e.preventDefault(), copyPath())
            }
            role="button"
            tabIndex={0}
            title={copied ? "Copied!" : `Copy: ${path}`}
            aria-label={label ? `${label}: ${path}` : `Copy path: ${path}`}
        >
            <Icon
                className="size-3.5 shrink-0"
                style={{ color }}
                aria-hidden
            />
            <span className="truncate max-w-[280px] sm:max-w-[360px]">
                {path}
            </span>
            {copied && (
                <span
                    className="shrink-0 text-[var(--border-primary)] text-[10px] font-sans font-medium"
                    aria-live="polite"
                >
                    Copied
                </span>
            )}
        </span>
    );
}

export interface ReferencesProps {
    children: React.ReactNode;
    className?: string;
}

export function References({ children, className = "" }: ReferencesProps) {
    const [expanded, setExpanded] = useState(false);

    const items = React.Children.toArray(children)
        .filter(
            (
                child
            ): child is React.ReactElement<ReferenceProps> =>
                React.isValidElement(child) &&
                typeof (child.props as ReferenceProps).path === "string"
        )
        .map((child) => ({
            path: (child.props as ReferenceProps).path,
            type: ((child.props as ReferenceProps).type ?? "file") as ReferenceType,
        }));

    const grouped = useMemo(() => {
        const counts = new Map<ReferenceType, number>();
        items.forEach((item) =>
            counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
        );
        return Array.from(counts.entries()).map(([type, count]) => ({
            type,
            count,
        }));
    }, [items]);

    const copyPath = useCallback((path: string) => {
        void navigator.clipboard.writeText(path);
    }, []);

    if (items.length === 0) return null;

    return (
        <div
            className={
                "mb-6 mt-1 w-max max-w-full rounded-md border border-[var(--border-muted)] bg-[var(--bg-hover)]/50 " +
                className
            }
        >
            <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="flex items-center gap-3 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--border-muted)]/50 rounded-md"
                aria-expanded={expanded}
                aria-label={
                    expanded ? "Collapse references" : "Show all references"
                }
            >
                <span className="flex items-center gap-2 flex-wrap">
                    {grouped.map(({ type, count }, i) => {
                        const Icon = iconMap[type] || iconMap.file;
                        const color = iconColors[type] || iconColors.file;
                        return (
                            <span
                                key={i}
                                className="flex items-center gap-1"
                                title={type}
                            >
                                <Icon
                                    className="size-4 shrink-0"
                                    style={{ color }}
                                    aria-hidden
                                />
                                {count > 1 && (
                                    <span className="text-[10px] font-medium text-[var(--text-secondary)] tabular-nums">
                                        {count}
                                    </span>
                                )}
                            </span>
                        );
                    })}
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
                    References
                </span>
                {expanded ? (
                    <svg
                        className="size-3.5 shrink-0 text-[var(--text-secondary)]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 15l7-7 7 7"
                        />
                    </svg>
                ) : (
                    <svg
                        className="size-3.5 shrink-0 text-[var(--text-secondary)]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 9l-7 7-7-7"
                        />
                    </svg>
                )}
            </button>
            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden border-t border-[var(--border-muted)]"
                    >
                        <ul className="flex flex-col gap-0.5 p-2 w-max">
                            {items.map((item, i) => {
                                const Icon = iconMap[item.type] || iconMap.file;
                                const color = iconColors[item.type] || iconColors.file;
                                return (
                                    <motion.li
                                        key={i}
                                        initial={{ opacity: 0, x: -4 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{
                                            delay: i * 0.03,
                                            duration: 0.12,
                                        }}
                                        className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-[var(--border-muted)]/50 w-max"
                                    >
                                        <Icon
                                            className="size-3.5 shrink-0"
                                            style={{ color }}
                                            aria-hidden
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                copyPath(item.path)
                                            }
                                            className="whitespace-nowrap text-left text-xs font-[var(--font-geist-mono)] text-[var(--text-primary)] hover:underline"
                                            title={`Copy: ${item.path}`}
                                        >
                                            {item.path}
                                        </button>
                                    </motion.li>
                                );
                            })}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
