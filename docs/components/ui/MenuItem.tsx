import React from "react";

interface MenuItemProps {
    onClick: () => void;
    title: string;
    description?: string | null;
    className?: string;
}

export default function MenuItem({
    onClick,
    title,
    description,
    className = "",
}: MenuItemProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] transition-colors focus:outline-none focus-visible:bg-[var(--bg-muted)] rounded-sm ${className}`}
        >
            <span className="block text-sm font-medium text-[var(--text-primary)] truncate">
                {title}
            </span>
            {description && (
                <span className="block text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                    {description}
                </span>
            )}
        </button>
    );
}
