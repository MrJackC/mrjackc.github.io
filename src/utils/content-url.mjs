/** Add the deployment base to site-root URLs, leaving other URL forms intact. */
export function withBasePath(value, base = "/") {
	if (!value.startsWith("/") || value.startsWith("//")) return value;
	const prefix = base === "/" ? "" : `/${base.replace(/^\/+|\/+$/g, "")}`;
	if (
		!prefix ||
		value === prefix ||
		value.startsWith(`${prefix}/`) ||
		value.startsWith(`${prefix}?`) ||
		value.startsWith(`${prefix}#`)
	)
		return value;
	return `${prefix}${value}`;
}

/** Feed readers need absolute URLs; relative content resolves beside its article. */
export function absoluteContentUrl(value, articleUrl, base = "/") {
	return new URL(withBasePath(value, base), articleUrl).href;
}
