import { describe, expect, it } from 'vitest';
import { segmentWidths } from '../progress';

describe('segmentWidths', () => {
  it('keeps segments that fit, in order', () => {
    expect(segmentWidths([0.3, 0.2])).toEqual([0.3, 0.2]);
  });

  it('cuts off whatever runs past the end of the bar', () => {
    expect(segmentWidths([0.7, 0.6])).toEqual([0.7, expect.closeTo(0.3)]);
    expect(segmentWidths([1.4, 0.2])).toEqual([1, 0]);
  });

  it('treats negative and non-finite values as empty', () => {
    expect(segmentWidths([-0.2, Number.NaN, 0.5])).toEqual([0, 0, 0.5]);
  });

  it('an empty bar has no segments', () => {
    expect(segmentWidths([])).toEqual([]);
  });
});
