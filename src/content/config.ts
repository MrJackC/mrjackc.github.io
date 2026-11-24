import { defineCollection, z } from "astro:content";

// YAML dates may be Date instances, while CMS serializers can quote date strings.
const contentDate = z.date().or(z.string().trim().min(1).pipe(z.coerce.date()));

const postsCollection = defineCollection({
	schema: z.object({
		title: z.string(),
		published: contentDate,
		updated: contentDate.optional(),
		draft: z.boolean().optional().default(false),
		description: z.string().optional().default(""),
		image: z.string().optional().default(""),
		tags: z.array(z.string()).optional().default([]),
		category: z.string().optional().nullable().default(""),
		lang: z.string().optional().default(""),
		kind: z.enum(["原创", "整理", "转载", "示例"]).default("原创"),
		sourceAuthor: z.string().optional().default(""),
		sourceUrl: z.string().url().or(z.literal("")).optional().default(""),

		/* For internal use */
		prevTitle: z.string().default(""),
		prevSlug: z.string().default(""),
		nextTitle: z.string().default(""),
		nextSlug: z.string().default(""),
	}),
});
export const collections = {
	posts: postsCollection,
};
