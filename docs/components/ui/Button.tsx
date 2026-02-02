import React from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

interface ButtonProps {
    children: React.ReactNode;
    variant?: "primary" | "outline" | "ghost" | "minimal" | "icon" | "link";
    className?: string;
    icon?: boolean;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
}

export default function Button({
    children,
    variant = "primary",
    className = "",
    icon = true,
    onClick,
    href,
    disabled,
}: ButtonProps) {
    const isMinimal = variant === "minimal" || variant === "icon" || variant === "link" || variant === "ghost";

    const baseStyle = isMinimal
        ? "inline-flex items-center justify-center font-medium text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        : "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md font-medium text-sm transition-colors duration-200 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

    const variants: Record<string, string> = {
        primary: "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)]/90 border-transparent",
        outline: "bg-transparent text-[var(--text-primary)] border-[var(--border-secondary)] hover:bg-[var(--bg-muted)] hover:border-[var(--border-primary)]",
        ghost: "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] border-transparent",
        minimal: "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
        icon: "h-9 w-9 rounded-md bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]",
        link: "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline underline-offset-4",
    };

    const content = (
        <>
            {children}
            {icon && !isMinimal && <ArrowUpRight className="h-4 w-4" />}
        </>
    );

    if (href && !disabled) {
        return (
            <Link
                href={href}
                onClick={onClick}
                className={`${baseStyle} ${variants[variant]} ${className}`}
            >
                {content}
            </Link>
        );
    }

    return (
        <button
            className={`${baseStyle} ${variants[variant]} ${className}`}
            onClick={onClick}
            disabled={disabled}
        >
            {content}
        </button>
    );
}
