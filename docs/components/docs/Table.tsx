import type { ReactNode } from "react";

type TableProps = {
    title?: string;
    children: ReactNode;
};

export function Table({ title, children }: TableProps) {
    return (
        <div className="my-6">
            {title && (
                <p className="mb-3 font-semibold text-[var(--text-primary)]">{title}</p>
            )}
            <div className="overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_table]:text-[0.9375rem] [&_thead_th]:border-b [&_thead_th]:border-[var(--border-muted)] [&_thead_th]:p-3 [&_thead_th]:text-left [&_thead_th]:font-semibold [&_thead_th]:text-[var(--text-primary)] [&_tbody_td]:border-b [&_tbody_td]:border-[var(--border-muted)] [&_tbody_td]:p-3 [&_tbody_td]:text-[var(--text-primary)] [&_tbody_td]:align-top [&_tbody_tr:last-child_td]:border-b-0 [&_a]:text-[var(--border-primary)] [&_a]:underline [&_a:hover]:opacity-60">
                {children}
            </div>
        </div>
    );
}
