"use client";

import React, { useState, useRef, useCallback, useLayoutEffect } from "react";
import { ChevronRight } from "lucide-react";
import gsap from "gsap";
import Button from "@/components/ui/Button";

interface CollapsibleProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}

export default function Collapsible({ title, children, defaultOpen = true }: CollapsibleProps) {
    const [open, setOpen] = useState(defaultOpen);
    const contentRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const chevronRef = useRef<SVGSVGElement>(null);
    const isFirstRender = useRef(true);

    useLayoutEffect(() => {
        const content = contentRef.current;
        const chevron = chevronRef.current;
        if (!content || !chevron) return;

        if (isFirstRender.current) {
            isFirstRender.current = false;
            gsap.set(chevron, { rotation: open ? 90 : 0 });
            if (open) {
                gsap.set(content, { height: "auto", opacity: 1 });
            } else {
                gsap.set(content, { height: 0, opacity: 0 });
            }
            return;
        }

        if (open) {
            const fullHeight = innerRef.current?.scrollHeight ?? 0;
            gsap.to(chevron, { rotation: 90, duration: 0.3, ease: "power2.out" });
            gsap.to(content, {
                height: fullHeight,
                opacity: 1,
                duration: 0.35,
                ease: "power3.out",
                onComplete: () => {
                    gsap.set(content, { height: "auto" });
                },
            });
        } else {
            const currentHeight = content.scrollHeight;
            gsap.set(content, { height: currentHeight });
            gsap.to(chevron, { rotation: 0, duration: 0.3, ease: "power2.out" });
            gsap.to(content, {
                height: 0,
                opacity: 0,
                duration: 0.3,
                ease: "power3.inOut",
            });
        }
    }, [open]);

    const toggle = useCallback(() => setOpen((v) => !v), []);

    return (
        <div className="w-full">
            <Button
                variant="ghost"
                icon={false}
                onClick={toggle}
                className="justify-start gap-2 w-full py-2 px-2 text-left text-sm font-medium text-[var(--text-primary)] rounded-lg group"
            >
                <span className="flex items-center gap-2 w-full">
                    <ChevronRight
                        ref={chevronRef}
                        className="w-4 h-4 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors"
                    />
                    {title}
                </span>
            </Button>
            <div ref={contentRef} className="overflow-hidden">
                <div ref={innerRef} className="pl-6 pb-1">
                    {children}
                </div>
            </div>
        </div>
    );
}
