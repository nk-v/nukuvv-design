const preferredWidths = { small: 210, medium: 300, large: 440 };

interface GalleryCover {
  size: keyof typeof preferredWidths;
  aspectRatio: number;
}

export function getGalleryRows(covers: GalleryCover[], availableWidth: number, gap: number): number[][] {
  const rows: number[][] = [];
  let row: number[] = [];
  let preferredRowWidth = 0;

  const finishRow = (maxScale = Infinity) => {
    const coverWidth = availableWidth - (row.length - 1) * gap;
    const scale = Math.min(maxScale, coverWidth / preferredRowWidth);
    rows.push(row.map((width) => width * scale));
    row = [];
    preferredRowWidth = 0;
  };

  // Scale by the square root of the ratio so emphasis describes cover area.
  for (const { size, aspectRatio } of covers) {
    const width = preferredWidths[size] * Math.sqrt(aspectRatio);
    if (row.length && preferredRowWidth + row.length * gap + width > availableWidth) {
      finishRow();
    }
    row.push(width);
    preferredRowWidth += width;
  }

  // Leave a sparse final row at roughly its preferred scale.
  if (row.length) finishRow(1.15);
  return rows;
}
