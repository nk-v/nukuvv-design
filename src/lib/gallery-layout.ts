export const gallerySizes = ['small', 'medium', 'large'] as const;
export const galleryGap = 8;
export const referenceGalleryWidth = 1120;

type GallerySize = (typeof gallerySizes)[number];
const preferredWidths = { small: 210, medium: 300, large: 440 } satisfies Record<GallerySize, number>;
const maxSparseRowScale = 1.15;

export function isGallerySize(value: string | undefined): value is GallerySize {
  return gallerySizes.some((size) => size === value);
}

export interface GalleryCover {
  size: GallerySize;
  aspectRatio: number;
  anchor?: 'row-start';
}

function getGalleryRows(covers: GalleryCover[], availableWidth: number): number[][] {
  const compact = availableWidth < 560;
  // Keep the desktop composition as the gallery grows beyond the reference width.
  const planningWidth = Math.min(availableWidth, referenceGalleryWidth);
  const minimumScale = Math.max(0.7, planningWidth / referenceGalleryWidth);
  const rows: number[][] = [];
  let row: { width: number; minimumWidth: number; featured: boolean }[] = [];
  let preferredRowWidth = 0;

  const finishRow = (maxScale = Infinity) => {
    const coverWidth = availableWidth - (row.length - 1) * galleryGap;
    const usableScale = Math.max(...row.map(({ width, minimumWidth }) => minimumWidth / width));
    const scale = Math.min(coverWidth / preferredRowWidth, Math.max(maxScale, usableScale));
    rows.push(row.map(({ width }) => width * scale));
    row = [];
    preferredRowWidth = 0;
  };

  for (const { size, aspectRatio, anchor } of covers) {
    if (row.length && anchor === 'row-start') {
      finishRow(maxSparseRowScale);
    }

    // Scale by the square root of the ratio so emphasis describes cover area.
    const width = preferredWidths[size] * Math.sqrt(aspectRatio);
    const featured = size === 'large';
    const prominenceWidth = compact && featured ? availableWidth * 0.6 : 0;
    // The cover must have enough width and height at its authored ratio.
    const minimumWidth = Math.max(92, 80 * aspectRatio, prominenceWidth);
    const next = { width, minimumWidth, featured };
    const coverWidth = availableWidth - row.length * galleryGap;
    const candidateWidth = preferredRowWidth + width;
    const scale = coverWidth / candidateWidth;
    const fitsThreeAcross = row.length < 3 && !featured && !row.some((cover) => cover.featured);
    const fitsAtPreferredScale = (planningWidth - row.length * galleryGap) / candidateWidth >= minimumScale;
    // Keep small groups together as space grows. Larger groups and featured covers
    // need more room so the layout can preserve their proportions and emphasis.
    const withinRowBudget = (row.length < 3 || !compact) && (fitsThreeAcross || fitsAtPreferredScale);

    if (row.length && (
      !withinRowBudget
      || [...row, next].some((cover) => cover.width * scale < cover.minimumWidth)
    )) {
      finishRow();
    }
    row.push(next);
    preferredRowWidth += width;
  }

  // Leave a sparse final row at roughly its preferred scale.
  if (row.length) finishRow(maxSparseRowScale);
  return rows;
}

interface GalleryPlacement {
  '--row': string;
  '--width': string;
  '--offset': string;
}

export function getGalleryPlacements(covers: GalleryCover[], availableWidth: number): GalleryPlacement[] {
  return getGalleryRows(covers, availableWidth).flatMap((row, index) => {
    const gaps = row.length - 1;
    const coverWidth = availableWidth - gaps * galleryGap;
    const available = `(100% - ${gaps} * var(--gallery-gap))`;
    let offset = 0;

    return row.map((width, column) => {
      const placement = {
        '--row': String(index + 1),
        '--width': `calc(${width / coverWidth} * ${available})`,
        '--offset': `calc(${offset / coverWidth} * ${available} + ${column} * var(--gallery-gap))`,
      };
      offset += width;
      return placement;
    });
  });
}
