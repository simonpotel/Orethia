import fs from "fs";
import path from "path";

const DOCS_DIR = path.join(process.cwd(), "content", "docs");

export type DocLink = { title: string; slug: string; content?: string };

export type DocChapter = {
    title: string;
    slug?: string;
    children: DocLink[];
    subgroups?: DocSubgroup[];
};

export type DocSubgroup = {
    title: string;
    children: DocLink[];
};

const PRIORITY_NAMES = [
    "introduction",
    "overview",
    "start",
    "modes",
    "rules",
    "controls",
    "units",
    "progression-social",
    "architecture",
    "setup",
    "getting-started",
];

const TITLE_OVERRIDES: Record<string, string> = {
    "player-guide": "Manuel du joueur",
};

function slugToTitle(slug: string): string {
    if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
    return slug
        .split(/[-/]/)
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
        .join(" ");
}

function stripFrontmatter(raw: string): string {
    const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/m);
    return match ? match[2].trim() : raw;
}

function contentToPlainText(md: string): string {
    return md
        .replace(/^#+\s.*$/gm, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`#]/g, " ")
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

function parseTitleFromFrontmatter(content: string): string | null {
    const match = content.match(/^---\s*\n[\s\S]*?title:\s*["']([^"']+)["']/m);
    return match ? match[1] : null;
}

function readTitle(relativePath: string): string {
    const fullPath = path.join(DOCS_DIR, relativePath + ".mdx");
    try {
        const content = fs.readFileSync(fullPath, "utf-8");
        const fromFrontmatter = parseTitleFromFrontmatter(content);
        return fromFrontmatter ?? slugToTitle(relativePath.split("/").pop() ?? relativePath);
    } catch {
        return slugToTitle(relativePath.split("/").pop() ?? relativePath);
    }
}

function sortWithPriority(items: DocLink[]): DocLink[] {
    return items.sort((a, b) => {
        const aName = a.slug.split("/").pop() ?? "";
        const bName = b.slug.split("/").pop() ?? "";
        const aIdx = PRIORITY_NAMES.indexOf(aName);
        const bIdx = PRIORITY_NAMES.indexOf(bName);
        const aPri = aIdx >= 0 ? aIdx : PRIORITY_NAMES.length;
        const bPri = bIdx >= 0 ? bIdx : PRIORITY_NAMES.length;
        if (aPri !== bPri) return aPri - bPri;
        return a.title.localeCompare(b.title);
    });
}

export function getDocsManifest(): DocChapter[] {
    const chapters: DocChapter[] = [];
    const rootPath = DOCS_DIR;
    if (!fs.existsSync(rootPath)) return chapters;

    const rootEntries = fs.readdirSync(rootPath, { withFileTypes: true });
    const rootFiles = rootEntries
        .filter((e) => e.isFile() && e.name.endsWith(".mdx"))
        .map((e) => e.name.replace(/\.mdx$/, ""));
    const rootDirs = rootEntries.filter((e) => e.isDirectory()).map((e) => e.name);

    if (rootFiles.length > 0) {
        chapters.push({
            title: "Introduction",
            children: sortWithPriority(
                rootFiles.map((slug) => ({ title: readTitle(slug), slug }))
            ),
        });
    }

    for (const dirName of rootDirs.sort()) {
        const dirPath = path.join(rootPath, dirName);
        const dirEntries = fs.readdirSync(dirPath, { withFileTypes: true });

        const directFiles = dirEntries
            .filter((e) => e.isFile() && e.name.endsWith(".mdx"))
            .map((e) => ({
                title: readTitle(`${dirName}/${e.name.replace(/\.mdx$/, "")}`),
                slug: `${dirName}/${e.name.replace(/\.mdx$/, "")}`,
            }));

        const subgroups: DocSubgroup[] = [];
        for (const sub of dirEntries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
            const subDir = path.join(dirPath, sub.name);
            const subFiles = fs.readdirSync(subDir, { withFileTypes: true })
                .filter((e) => e.isFile() && e.name.endsWith(".mdx"))
                .map((e) => {
                    const slug = `${dirName}/${sub.name}/${e.name.replace(/\.mdx$/, "")}`;
                    return { title: readTitle(slug), slug };
                });

            if (subFiles.length > 0) {
                subgroups.push({
                    title: slugToTitle(sub.name),
                    children: sortWithPriority(subFiles),
                });
            }
        }

        if (directFiles.length > 0 || subgroups.length > 0) {
            chapters.push({
                title: slugToTitle(dirName),
                children: sortWithPriority(directFiles),
                subgroups: subgroups.length > 0 ? subgroups : undefined,
            });
        }
    }

    return chapters;
}

export function getSearchIndex(): DocLink[] {
    const slugs = getAllSlugs();
    return slugs.map((slug) => {
        const fullPath = path.join(DOCS_DIR, slug + ".mdx");
        let content = "";
        try {
            const raw = fs.readFileSync(fullPath, "utf-8");
            content = contentToPlainText(stripFrontmatter(raw));
        } catch {
            content = "";
        }
        return {
            slug,
            title: readTitle(slug),
            content,
        };
    });
}

export function getAllSlugs(): string[] {
    if (!fs.existsSync(DOCS_DIR)) return [];
    return collectMdx(DOCS_DIR, "").filter((s) => !s.endsWith(".mdx"));
}

function collectMdx(dir: string, prefix: string): string[] {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const slugs: string[] = [];
    for (const e of entries) {
        const rel = prefix ? `${prefix}/${e.name}` : e.name;
        if (e.isDirectory()) {
            slugs.push(...collectMdx(path.join(dir, e.name), rel));
        } else if (e.name.endsWith(".mdx")) {
            slugs.push(rel.replace(/\.mdx$/, ""));
        }
    }
    return slugs;
}

export function getAllSlugParams(): { slug: string[] }[] {
    const slugs = getAllSlugs();
    const params = slugs.map((s) => ({ slug: s.split("/") }));
    params.push({ slug: [] });
    return params;
}

export function slugToPath(slug: string[]): string {
    return slug.join("/");
}

export function isSlugPathSafe(path: string): boolean {
    if (path.includes("..") || path.startsWith("/")) return false;
    const allowed = new Set(getAllSlugs());
    return allowed.has(path);
}
