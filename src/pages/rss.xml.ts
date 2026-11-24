import rss from "@astrojs/rss";
import { getSortedPosts } from "@utils/content-utils";
import { url } from "@utils/url-utils";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";
import { absoluteContentUrl } from "../utils/content-url.mjs";

const parser = new MarkdownIt();

function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

export async function GET(context: APIContext) {
	const blog = await getSortedPosts();

	return rss({
		title: siteConfig.title,
		description: siteConfig.subtitle || "No description",
		site: context.site ?? "https://example.com/",
		items: blog.map((post) => {
			const content =
				typeof post.body === "string" ? post.body : String(post.body || "");
			const cleanedContent = stripInvalidXmlChars(content);
			const articlePath = url(`/posts/${post.slug}/`);
			const articleUrl = new URL(
				articlePath,
				context.site ?? "https://example.com/",
			);
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: articlePath,
				content: sanitizeHtml(parser.render(cleanedContent), {
					allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
					transformTags: {
						"*": (tagName, attributes) => {
							const attribs = { ...attributes };
							for (const key of ["href", "src"]) {
								if (attribs[key]) {
									attribs[key] = absoluteContentUrl(
										attribs[key],
										articleUrl,
										import.meta.env.BASE_URL,
									);
								}
							}
							return { tagName, attribs };
						},
					},
				}),
			};
		}),
		customData: `<language>${siteConfig.lang}</language>`,
	});
}
