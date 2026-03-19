import { getDocsManifest, getSearchIndex } from "@/lib/docs";
import LayoutClient from "./LayoutClient";

export const dynamic = "force-static";

export default function DocsLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    const chapters = getDocsManifest();
    const searchIndex = getSearchIndex();

    return (
        <LayoutClient chapters={chapters} searchIndex={searchIndex}>
            {children}
        </LayoutClient>
    );
}
