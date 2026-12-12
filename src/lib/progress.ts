// Segment widths for a progress bar (src/ui/ProgressBar.tsx): each value is a share of the whole bar, drawn in order;
// negatives count as 0 and whatever runs past the end is cut off, so the bar never overflows.
export function segmentWidths(values: number[]): number[] {
  return values.reduce<{ widths: number[]; left: number }>(
    ({ widths, left }, value) => {
      const width = Math.max(0, Math.min(left, Number.isFinite(value) ? value : 0));
      return { widths: [...widths, width], left: left - width };
    },
    { widths: [], left: 1 },
  ).widths;
}
