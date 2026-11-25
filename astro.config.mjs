import sitemap from "@astrojs/sitemap";
import expressiveCode from "astro-expressive-code";
import { defineConfig } from "astro/config";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkMath from "remark-math";
import { remarkExcerpt } from "./src/plugins/remark-excerpt.js";
import { remarkReadingTime } from "./src/plugins/remark-reading-time.mjs";
import { rehypeBaseUrl } from "./src/plugins/rehype-base-url.mjs";

const base = process.env.BASE_PATH || "/";
export default defineConfig({
	site: process.env.SITE_URL || "https://mrjackc.github.io/",
	base,
	trailingSlash: "always",
	devToolbar: { enabled: false },
	integrations: [
		expressiveCode({
			themes: ["github-dark"],
			styleOverrides: {
				borderRadius: "0.75rem",
				codeFontSize: "0.85rem",
				codeFontFamily: "'JetBrains Mono Variable', monospace",
			},
		}),
		sitemap(),
	],
	markdown: {
		remarkPlugins: [remarkMath, remarkReadingTime, remarkExcerpt],
		rehypePlugins: [
			[rehypeBaseUrl, { base }],
			rehypeKatex,
			rehypeSlug,
			[
				rehypeAutolinkHeadings,
				{
					behavior: "append",
					properties: { className: ["anchor"], ariaHidden: "true", tabIndex: -1 },
					content: { type: "text", value: "#" },
				},
			],
		],
	},
});
