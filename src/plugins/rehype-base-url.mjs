import { visit } from "unist-util-visit";
import { withBasePath } from "../utils/content-url.mjs";

/** Keep Markdown/CMS links and media valid on repository GitHub Pages sites. */
export function rehypeBaseUrl({ base = "/" } = {}) {
	return (tree) => {
		visit(tree, "element", (node) => {
			for (const key of ["src", "href", "poster"]) {
				const value = node.properties?.[key];
				if (typeof value === "string")
					node.properties[key] = withBasePath(value, base);
			}
		});
	};
}
