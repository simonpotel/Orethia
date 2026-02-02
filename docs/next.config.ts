import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
    pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
    output: "standalone",
};

const withMDX = createMDX({
    extension: /\.mdx?$/,
    options: {
        remarkPlugins: [
            "remark-frontmatter",
            "remark-mdx-frontmatter",
            ["remark-gfm", {}],
        ],
    },
});

export default withMDX(nextConfig);
