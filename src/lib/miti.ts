// Miti, the MitiMiti mascot and logo: one circle split in two halves by a wavy seam, teal (you) and coral (your
// partner). Four faces, from docs/design-v3/miti/. The app (src/ui/Miti.tsx) and the PDF export both use this markup,
// so the logo is the same everywhere. Artwork, like the Google and Apple logos: the same colours in light and dark.

export const MITI_COLORS = { green: '#0E8C7A', coral: '#FF8C6E', ink: '#1A2238' } as const;

/** The wordmark on white (the PDF): Verde Miti and Coral texto, the brand's coral that reads on light backgrounds. */
export const WORDMARK_ON_LIGHT = { green: '#0E8C7A', coral: '#E4572E' } as const;

/** "MitiMiti" as two coloured spans, for HTML. */
export function wordmarkHtml(): string {
  return `<span style="color:${WORDMARK_ON_LIGHT.green}">Miti</span><span style="color:${WORDMARK_ON_LIGHT.coral}">Miti</span>`;
}

const { green, coral, ink } = MITI_COLORS;

/**
 * Miti's faces (DESIGN_V3.md §7). Never sad, angry or worried.
 * - `contento`: the default; wordmark, cards with data.
 * - `feliz`: achievements, saved, settled, confirmation toasts.
 * - `atento`: careful confirmations (delete, delete account), something to review.
 * - `dormido`: empty states.
 */
export type MitiFace = 'contento' | 'feliz' | 'atento' | 'dormido';
export const MITI_FACES: readonly MitiFace[] = ['contento', 'feliz', 'atento', 'dormido'];

const BODY =
  `<path d="M97 8A92 92 0 0 0 97 192C107 140 87 60 97 8Z" fill="${green}"/>` +
  `<path d="M103 8C93 60 113 140 103 192A92 92 0 0 0 103 8Z" fill="${coral}"/>` +
  '<path d="M36 66Q44 44 62 30" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>';

const CHEEKS = '<circle cx="50" cy="126" r="13" fill="#FFB8A6" opacity="0.6"/><circle cx="150" cy="126" r="13" fill="#FFE3DA" opacity="0.85"/>';

const FACES: Record<MitiFace, string> = {
  contento:
    `<ellipse cx="72" cy="98" rx="10.5" ry="13.5" fill="${ink}"/><circle cx="75.5" cy="93" r="3.6" fill="#FFFFFF"/>` +
    `<ellipse cx="128" cy="98" rx="10.5" ry="13.5" fill="${ink}"/><circle cx="131.5" cy="93" r="3.6" fill="#FFFFFF"/>` +
    `<path d="M82 130Q100 148 118 130" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>` +
    CHEEKS,
  feliz:
    `<path d="M58 98Q72 84 86 98" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M114 98Q128 84 142 98" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M74 124Q100 158 126 124Z" fill="${ink}"/>` +
    CHEEKS,
  atento:
    `<path d="M58 76Q72 66 86 74M114 74Q128 66 142 76" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>` +
    `<ellipse cx="73" cy="100" rx="11" ry="14" fill="${ink}"/><circle cx="77" cy="94" r="4" fill="#FFFFFF"/>` +
    `<ellipse cx="127" cy="100" rx="11" ry="14" fill="${ink}"/><circle cx="131" cy="94" r="4" fill="#FFFFFF"/>` +
    `<path d="M86 132Q100 142 114 132" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>` +
    CHEEKS +
    '<path d="M166 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#F3C64B"/>',
  dormido:
    `<path d="M60 102Q72 110 84 102M116 102Q128 110 140 102" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>` +
    `<ellipse cx="100" cy="138" rx="8" ry="6" fill="${ink}"/>` +
    // The rising "z", drawn as a path so it needs no font.
    `<path d="M160 8h16l-16 18h16" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"/>`,
};

/**
 * Miti as standalone SVG markup, `size` × `size`. Hidden from screen readers by default (the PDF); the app's <Miti>
 * hides its wrapping View instead, since react-native-svg would turn the attribute into an invalid DOM prop on web.
 */
export function mitiSvg(size: number, { ariaHidden = true, face = 'contento' }: { ariaHidden?: boolean; face?: MitiFace } = {}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200"${ariaHidden ? ' aria-hidden="true"' : ''} overflow="visible">${BODY}${FACES[face]}</svg>`;
}

/** The dashed outline of the half still to come, in Miti a medias. Artwork: the same in light and dark. */
export const MITI_WAITING_DASH = '#9A9A92';

/**
 * Miti a medias (V3-Esperando, V3-Invitar, V3-Unirse, V3-Pareja): your teal half with one open eye, the partner's half
 * a dashed outline with a closed eye, while the couple isn't complete. `pendingFill` tints that half (Unirse).
 */
export function mitiWaitingSvg(size: number, { pendingFill }: { pendingFill?: string } = {}): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200" overflow="visible">` +
    `<path d="M97 8A92 92 0 0 0 97 192C107 140 87 60 97 8Z" fill="${green}"/>` +
    `<path d="M103 8C93 60 113 140 103 192A92 92 0 0 0 103 8Z" fill="${pendingFill ?? 'none'}" stroke="${MITI_WAITING_DASH}" stroke-width="4" stroke-dasharray="11 8"/>` +
    '<path d="M36 66Q44 44 62 30" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>' +
    `<ellipse cx="72" cy="98" rx="10.5" ry="13.5" fill="${ink}"/><circle cx="75.5" cy="93" r="3.6" fill="#FFFFFF"/>` +
    `<path d="M116 100Q128 108 140 100" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M86 134Q100 140 114 134" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>` +
    '</svg>'
  );
}
