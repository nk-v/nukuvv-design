import { getCollection } from 'astro:content';

export const withBase = (path: string) =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

export async function getSortedWorks() {
  return (await getCollection('works')).sort((a, b) => a.data.order - b.data.order);
}
