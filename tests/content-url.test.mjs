import assert from "node:assert/strict";
import test from "node:test";
import { rehypeBaseUrl } from "../src/plugins/rehype-base-url.mjs";
import { absoluteContentUrl, withBasePath } from "../src/utils/content-url.mjs";

test("CMS media and internal links retain the repository deployment prefix", () => {
	assert.equal(
		withBasePath("/media/forest.jpg", "/my-blog/"),
		"/my-blog/media/forest.jpg",
	);
	assert.equal(
		withBasePath("/blog/?tag=生活#posts", "/my-blog"),
		"/my-blog/blog/?tag=生活#posts",
	);
	assert.equal(
		withBasePath("/my-blog/media/forest.jpg", "/my-blog"),
		"/my-blog/media/forest.jpg",
	);
	assert.equal(withBasePath("/my-blog?tag=a", "/my-blog"), "/my-blog?tag=a");
	assert.equal(
		withBasePath("/my-blogger/", "/my-blog"),
		"/my-blog/my-blogger/",
	);
	assert.equal(withBasePath("/media/forest.jpg", "/"), "/media/forest.jpg");
});

test("external, protocol-relative, fragment and article-relative URLs are not rebased", () => {
	for (const value of [
		"https://cdn.example.com/photo.jpg",
		"//cdn.example.com/photo.jpg",
		"mailto:me@example.com",
		"#heading",
		"./photo.jpg",
		"../other/",
		"data:image/png;base64,abc",
	]) {
		assert.equal(withBasePath(value, "/my-blog"), value);
	}
});

test("rendered Markdown elements receive the base without changing anchor-only links", () => {
	const tree = {
		type: "root",
		children: [
			{
				type: "element",
				tagName: "p",
				properties: {},
				children: [
					{
						type: "element",
						tagName: "img",
						properties: { src: "/media/forest.jpg", alt: "forest" },
						children: [],
					},
					{
						type: "element",
						tagName: "a",
						properties: { href: "/blog/" },
						children: [],
					},
					{
						type: "element",
						tagName: "a",
						properties: { href: "#heading" },
						children: [],
					},
				],
			},
		],
	};
	rehypeBaseUrl({ base: "/my-blog/" })(tree);
	const children = tree.children[0].children;
	assert.equal(children[0].properties.src, "/my-blog/media/forest.jpg");
	assert.equal(children[0].properties.alt, "forest");
	assert.equal(children[1].properties.href, "/my-blog/blog/");
	assert.equal(children[2].properties.href, "#heading");
});

test("feed URLs resolve against the published article, not the RSS location", () => {
	const article = new URL("https://owner.github.io/my-blog/posts/entry/");
	assert.equal(
		absoluteContentUrl("/media/forest.jpg", article, "/my-blog"),
		"https://owner.github.io/my-blog/media/forest.jpg",
	);
	assert.equal(
		absoluteContentUrl("./photo.jpg", article, "/my-blog"),
		"https://owner.github.io/my-blog/posts/entry/photo.jpg",
	);
	assert.equal(
		absoluteContentUrl("../other/", article, "/my-blog"),
		"https://owner.github.io/my-blog/posts/other/",
	);
	assert.equal(
		absoluteContentUrl("#heading", article, "/my-blog"),
		"https://owner.github.io/my-blog/posts/entry/#heading",
	);
	assert.equal(
		absoluteContentUrl("//cdn.example.com/photo.jpg", article, "/my-blog"),
		"https://cdn.example.com/photo.jpg",
	);
	assert.equal(
		absoluteContentUrl("https://external.example/path", article, "/my-blog"),
		"https://external.example/path",
	);
});
