import { getCollection } from 'astro:content';

const workIds = [
  'work-01',
  'work-02',
  'work-03',
  'work-04',
  'work-05',
  'work-06',
  'work-07',
];

export const withBase = (path: string) =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

export async function getOrderedWorks() {
  const works = await getCollection('works');
  const worksById = new Map(works.map((work) => [work.id, work]));

  return workIds.map((id) => {
    const work = worksById.get(id);
    if (!work) throw new Error(`Work "${id}" in the gallery order was not found.`);
    return work;
  });
}
