import { statSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const videoSource = z.string()
  .regex(/^[a-zA-Z0-9_-]+\/videos\/[a-zA-Z0-9_.-]+\.(?:mp4|webm)$/, 'Use a WebM or MP4 path such as fresh-breezer/videos/preview.mp4.')
  .pipe(z.string().refine(
    (src) => statSync(`src/assets/works/${src}`, { throwIfNoEntry: false })?.isFile(),
    'Video file does not exist under src/assets/works/.',
  ));

const works = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/works' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      releaseDate: z.iso.date(),
      pin: z.boolean().default(false),
      aspectRatio: z.string().regex(/^[1-9][0-9]*\s*\/\s*[1-9][0-9]*$/, 'Use a positive width / height ratio, such as "4 / 5".'),
      mediaWidth: z.number().gt(0).lt(100).optional(),
      cover: image(),
      previewVideo: videoSource.optional(),
      media: z
        .array(
          z.discriminatedUnion('type', [
            z.object({ type: z.literal('image'), src: image(), alt: z.string().optional() }),
            z.object({ type: z.literal('video'), src: videoSource, poster: image().optional() }),
          ]),
        )
        .min(1),
      instagram: z.url().optional(),
      year: z.number().int().optional(),
      description: z.string().optional(),
    }),
});

export const collections = { works };
