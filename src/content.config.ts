import { statSync } from 'node:fs';
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { gallerySizes } from './lib/gallery-layout';

const videoSource = z.string()
  .regex(/^videos(?:\/[a-zA-Z0-9_-]+)*\/[a-zA-Z0-9_.-]+\.(?:mp4|webm)$/, 'Use a WebM or MP4 path under public/videos.')
  .pipe(z.string().refine(
    (src) => statSync(`public/${src}`, { throwIfNoEntry: false })?.isFile(),
    'Video file does not exist under public/.',
  ));

const works = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/works' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      order: z.number().int(),
      size: z.enum(gallerySizes),
      aspectRatio: z.string()
        .regex(/^[1-9]\d*:[1-9]\d*$/, 'Use a positive width-to-height ratio such as "16:10".')
        .transform((ratio) => {
          const [width, height] = ratio.split(':').map(Number);
          return width / height;
        })
        .refine((ratio) => Number.isFinite(ratio) && ratio > 0, 'Use a finite, positive cover ratio.'),
      anchor: z.literal('row-start').optional(),
      cover: image(),
      media: z
        .array(
          z.discriminatedUnion('type', [
            z.object({ type: z.literal('image'), src: image(), alt: z.string().optional() }),
            z.object({ type: z.literal('video'), src: videoSource, poster: image().optional() }),
          ]),
        )
        .min(1),
      instagram: z.string().url().optional(),
      year: z.number().int().optional(),
      description: z.string().optional(),
    }),
});

export const collections = { works };
