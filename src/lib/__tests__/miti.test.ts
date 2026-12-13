import { describe, expect, it } from 'vitest';
import { MITI_COLORS, MITI_FACES, MITI_WAITING_DASH, mitiSvg, mitiWaitingSvg, WORDMARK_ON_LIGHT, wordmarkHtml } from '../miti';

describe('mitiSvg', () => {
  it('draws Miti at the requested size, on the 200-unit artboard', () => {
    const svg = mitiSvg(22);
    expect(svg).toMatch(/^<svg [^>]*width="22" height="22" viewBox="0 0 200 200"/);
    expect(svg.endsWith('</svg>')).toBe(true);
  });

  it('uses the brand colours for the two halves and the face', () => {
    const svg = mitiSvg(100);
    for (const c of Object.values(MITI_COLORS)) expect(svg).toContain(`fill="${c}"`);
  });

  it('every face keeps the two halves and the navy face, in both modes alike', () => {
    for (const face of MITI_FACES) {
      const svg = mitiSvg(64, { face });
      for (const c of Object.values(MITI_COLORS)) expect(svg, face).toContain(`fill="${c}"`);
    }
  });

  it('the faces are different drawings, and contento is the default', () => {
    expect(new Set(MITI_FACES.map((face) => mitiSvg(64, { face }))).size).toBe(MITI_FACES.length);
    expect(mitiSvg(64)).toBe(mitiSvg(64, { face: 'contento' }));
  });

  it('only atento has the gold star', () => {
    for (const face of MITI_FACES) expect(mitiSvg(64, { face }).includes('#F3C64B'), face).toBe(face === 'atento');
  });

  it('is hidden from screen readers: the name next to it says it', () => {
    expect(mitiSvg(10)).toContain('aria-hidden="true"');
    expect(mitiSvg(10, { ariaHidden: false })).not.toContain('aria-hidden');
  });
});

describe('wordmarkHtml', () => {
  it('writes MitiMiti in Verde Miti then Coral texto, the colours that read on white', () => {
    expect(wordmarkHtml()).toBe(`<span style="color:${WORDMARK_ON_LIGHT.green}">Miti</span><span style="color:${WORDMARK_ON_LIGHT.coral}">Miti</span>`);
    expect(wordmarkHtml().replace(/<[^>]+>/g, '')).toBe('MitiMiti');
  });
});

describe('mitiWaitingSvg', () => {
  it('draws your teal half and only a dashed outline for the half still to come', () => {
    const svg = mitiWaitingSvg(76);
    expect(svg).toMatch(/^<svg [^>]*width="76" height="76" viewBox="0 0 200 200"/);
    expect(svg).toContain(`fill="${MITI_COLORS.green}"`);
    expect(svg).not.toContain(MITI_COLORS.coral);
    expect(svg).toContain(`stroke="${MITI_WAITING_DASH}"`);
    expect(svg).toContain('stroke-dasharray');
  });

  it('can tint the half still to come', () => {
    expect(mitiWaitingSvg(76, { pendingFill: '#EFE4DA' })).toContain('fill="#EFE4DA" stroke');
  });
});
