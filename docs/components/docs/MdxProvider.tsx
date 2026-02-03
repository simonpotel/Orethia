"use client";

import { MDXProvider } from "@mdx-js/react";
import { useMDXComponents } from "./MdxComponents";

interface MdxProviderProps {
    children: React.ReactNode;
}

export default function MdxProvider({ children }: MdxProviderProps) {
    const components = useMDXComponents();
    return <MDXProvider components={components}>{children}</MDXProvider>;
}
