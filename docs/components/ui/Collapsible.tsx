"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";

interface CollapsibleProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}

export default function Collapsible({ title, children, defaultOpen = false }: CollapsibleProps) {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className="w-full">
            <Button
                variant="ghost"
                icon={false}
                onClick={() => setOpen((v) => !v)}
                className="justify-start gap-2 w-full py-2 px-2 text-left text-sm font-medium text-[var(--text-primary)] rounded-lg"
            >
                <span className="flex items-center gap-2 w-full">
                    {open ? (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
                    ) : (
                        <ChevronRight className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
                    )}
                    {title}
                </span>
            </Button>
            {open && <div className="pl-6 pb-1">{children}</div>}
        </div>
    );
}
