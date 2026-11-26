const preferredWidths = { small: 210, medium: 300, large: 440 };
const maxSparseRowScale = 1.15;

export const referenceGalleryWidth = 1120;

export interface GalleryCover {
  size: keyof typeof preferredWidths;
  aspectRatio: number;
  anchor?: 'row-start';
}

export function getGalleryRows(covers: GalleryCover[], availableWidth: number, gap: number): number[][] {
  const compact = availableWidth < 560;
  // Keep the desktop composition as the gallery grows beyond the reference width.
  const planningWidth = Math.min(availableWidth, referenceGalleryWidth);
  const minimumScale = Math.max(0.7, planningWidth / referenceGalleryWidth);
  const rows: number[][] = [];
  let row: { width: number; minimumWidth: number }[] = [];
  let preferredRowWidth = 0;

  const finishRow = (maxScale = Infinity) => {
    const coverWidth = availableWidth - (row.length - 1) * gap;
    const scale = Math.min(maxScale, coverWidth / preferredRowWidth);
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
    const prominenceWidth = compact && size === 'large' ? availableWidth * 0.6 : 0;
    // The cover must have enough width and height at its authored ratio.
    const minimumWidth = Math.max(92, 80 * aspectRatio, prominenceWidth);
    const next = { width, minimumWidth };
    const coverWidth = availableWidth - row.length * gap;
    const candidateWidth = preferredRowWidth + width;
    const scale = coverWidth / candidateWidth;
    const withinRowBudget = compact
      ? row.length < 3
      : (planningWidth - row.length * gap) / candidateWidth >= minimumScale;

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
