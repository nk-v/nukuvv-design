import { getCollection } from 'astro:content';

export const withBase = (path: string) =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

export const workHref = (slug: string) => withBase(`work/${slug}/`);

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

const featuredWorkOrder = new Map(
  ['showreel', 'dragon-vfx', 'fresh-breezer', 'hands', 'cresta'].map((id, index) => [id, index]),
);

export async function getOrderedWorks() {
  const works = await getCollection('works');
  return works.sort((a, b) => {
    const aOrder = featuredWorkOrder.get(a.id) ?? featuredWorkOrder.size;
    const bOrder = featuredWorkOrder.get(b.id) ?? featuredWorkOrder.size;
    if (aOrder !== bOrder) return aOrder - bOrder;
    if (a.data.pin !== b.data.pin) return a.data.pin ? -1 : 1;
    const aDate = a.data.gallerySortDate ?? a.data.releaseDate;
    const bDate = b.data.gallerySortDate ?? b.data.releaseDate;
    return bDate.localeCompare(aDate) || a.id.localeCompare(b.id);
  });
}
