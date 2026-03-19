import { redirect } from "next/navigation";
import { getAllSlugParams, isSlugPathSafe, slugToPath } from "@/lib/docs";
import { useMDXComponents } from "@/components/docs/MdxComponents";

type PageProps = { params: Promise<{ slug?: string[] }> };

export async function generateStaticParams() {
    return getAllSlugParams();
}

export const dynamic = "force-static";
export const dynamicParams = false;

export default async function DocsPage({ params }: PageProps) {
    const { slug } = await params;
    const pathSlug = slug ?? [];

    if (pathSlug.length === 0) {
        redirect("/intro/introduction");
    }

    const path = slugToPath(pathSlug);
    if (!isSlugPathSafe(path)) redirect("/intro/introduction");

    let MdxContent: React.ComponentType<{ components?: Record<string, React.ComponentType> }>;

    try {
        const mod = await import(`@/content/docs/${path}.mdx`);
        MdxContent = mod.default;
    } catch {
        redirect("/intro/introduction");
    }

    const components = useMDXComponents({});

    return (
        <article id="docs-article" className="w-full max-w-3xl pt-0 pb-8">
            <MdxContent components={components as any} />
        </article>
    );
}

