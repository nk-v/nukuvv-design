import { getCollection } from 'astro:content';

const workIds = [
  'work-01',
  'work-02',
  'work-03',
  'work-04',
  'work-05',
];

export const withBase = (path: string) =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

const workVideoUrls = import.meta.glob<string>('/src/assets/works/*/videos/*.{mp4,webm}', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export function getWorkVideoUrl(path: string) {
  const url = workVideoUrls[`/src/assets/works/${path}`];
  if (!url) throw new Error(`Work video asset "${path}" could not be resolved.`);
  return url;
}

export async function getOrderedWorks() {
  const works = await getCollection('works');
  const worksById = new Map(works.map((work) => [work.id, work]));

  return workIds.map((id) => {
    const work = worksById.get(id);
    if (!work) throw new Error(`Work "${id}" in the gallery order was not found.`);
    return work;
  });
}
