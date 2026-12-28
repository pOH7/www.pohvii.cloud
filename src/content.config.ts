import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";

const blog = defineCollection({
  loader: glob({ base: "./content/blog", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(""),
    date: z.coerce.date(),
    lastModified: z.coerce.date().optional(),
    author: z.string().default("Léon Zhang"),
    category: z.string().default("Engineering"),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    video: z.string().optional(),
    id: z.union([z.string(), z.number()]).optional(),
  }),
});

export const collections = { blog };
