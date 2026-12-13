// Every text and mark pair the screens draw, in both palettes, against WCAG 2.x contrast:
// 4.5:1 for text, 3:1 for icons, bars and other graphics (1.4.11). Change a token → this says if it still reads.
import { describe, expect, it } from 'vitest';
import { avatarArt, avatarTiles, categoryColors, palettes, type CategoryId, type Palette, type Scheme } from '../tokens';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

type Pair = [fg: keyof Palette, bg: keyof Palette, min: number, where: string];

const TEXT = 4.5;
const GRAPHIC = 3;

const pairs: Pair[] = [
  ['ink', 'background', TEXT, 'titles and rows on the app background'],
  ['ink', 'surface', TEXT, 'text on cards and fields'],
  ['textSecondary', 'surface', TEXT, 'labels and metadata on cards'],
  ['textSecondary', 'background', TEXT, 'day headings, hints on the background'],
  ['textSecondary', 'neutralTint', TEXT, 'neutral notices'],
  ['ink', 'neutralTint', TEXT, 'days inside a picked range (Movimientos › Rango)'],
  ['tabInactive', 'surface', TEXT, 'inactive tab labels'],
  ['meText', 'surface', TEXT, 'links ("Ver todos", Términos), teal amounts on the receipt'],
  ['meText', 'meTint', TEXT, 'my avatar letter on its tint'],
  ['partnerText', 'partnerTint', TEXT, "partner's avatar"],
  ['partnerText', 'background', TEXT, 'the amount highlighted in the Dictar transcript, the listening dot'],
  ['warningText', 'neutralTint', GRAPHIC, 'crown on the Premium badge of Escanear / Dictar'],
  ['meText', 'background', TEXT, 'Escribir on Dictar, links on the background'],
  ['heroLine', 'onHero', TEXT, 'labels on the paper receipt (Fecha, Total)'],
  ['partnerText', 'partnerTint', TEXT, 'category chip on the paper receipt'],
  ['positiveText', 'surface', TEXT, '"Te deben", "Pago"'],
  ['positiveText', 'positiveTint', TEXT, 'balance effect notice'],
  ['warningText', 'surface', TEXT, '"Ojo: quedan"'],
  ['negative', 'surface', TEXT, '"Debes", errors'],
  ['negative', 'negativeTint', TEXT, '"le debes" notice'],
  ['negative', 'background', TEXT, 'errors under forms'],
  ['info', 'infoTint', TEXT, 'info notices'],
  ['onPrimary', 'ink', TEXT, 'primary buttons, selected chips'],
  ['onPositive', 'positive', TEXT, '"Registrar pago"'],
  ['onDanger', 'danger', TEXT, '"Eliminar gasto"'],
  ['onHero', 'hero', TEXT, 'balance, Welcome title'],
  ['hero', 'onHero', TEXT, 'white buttons on hero cards (Saldar cuentas, Crear nuestra cuenta)'],
  ['onInk', 'hero', TEXT, 'text on hero cards'],
  ['onInkMuted', 'hero', TEXT, '"Considera 9 gastos…" on the balance card'],
  ['wordmarkGreen', 'hero', TEXT, '"Miti" of the wordmark on Welcome'],
  ['wordmarkCoral', 'hero', TEXT, 'second "Miti" of the wordmark'],
  ['wordmarkGreen', 'brandInk', TEXT, 'Welcome: wordmark, "Iniciar sesión" link'],
  ['wordmarkCoral', 'brandInk', TEXT, 'Welcome: wordmark'],
  ['onBrandCoral', 'brandCoral', TEXT, 'Welcome: "Crear cuenta"'],
  ['onHero', 'brandInk', TEXT, 'Welcome: outline button label'],
  ['onBrandInk', 'brandInk', TEXT, 'Welcome: slogan'],
  ['brandLine', 'brandInk', 1.5, 'Welcome: outline button border (the label carries it)'],
  ['positive', 'surface', GRAPHIC, 'bars, check circle'],
  ['warning', 'surface', GRAPHIC, 'budget bars from 80 %'],
  ['negative', 'surface', GRAPHIC, 'over-budget bars'],
  ['me', 'surface', GRAPHIC, 'my part of the who-paid bars and chart'],
  ['positiveOnInk', 'hero', GRAPHIC, 'month budget bar'],
  ['warningOnInk', 'hero', GRAPHIC, 'month budget bar from 80 %'],
  ['negativeOnInk', 'hero', GRAPHIC, 'month budget bar over'],
  // v3 (docs/design-v3/DESIGN_V3.md)
  ['textStrong2', 'surface', TEXT, 'strong secondary text, text buttons'],
  ['textStrong2', 'background', TEXT, 'text buttons on the background ("Deshacer este pago")'],
  ['textTertiary', 'surface', TEXT, 'small labels and placeholders in fields'],
  ['textTertiary', 'background', TEXT, 'small labels on the background'],
  ['textSecondary', 'surface2', TEXT, 'metadata inside rows on surface2'],
  ['ink', 'surface2', TEXT, 'inactive chips, segmented control'],
  ['meTintText', 'meTint', TEXT, 'info notices, recurring expenses'],
  ['onMeAvatar', 'meAvatar', TEXT, 'my avatar letter on its teal fill'],
  ['onBrandCoral', 'partner', TEXT, "the partner's avatar letter and any text on coral (always #121212)"],
  ['goldText', 'goldTint', TEXT, 'shield counter chip'],
  ['onHero', 'heroRaised', TEXT, 'active tab icon, text on raised circles on hero'],
  ['onInk', 'heroRaised', TEXT, 'secondary text on raised circles on hero'],
  ['iconOff', 'surface', GRAPHIC, 'chevrons, inactive icons on cards'],
  ['textTertiary', 'background', GRAPHIC, 'icons drawn straight on the background (iconOff is 2.8:1 there)'],
  ['iconOff', 'hero', GRAPHIC, 'inactive tab icons on the hero tab bar'],
  ['me', 'surface2', GRAPHIC, 'my part of progress bars on their track'],
  ['me', 'background', GRAPHIC, 'my marks on the background'],
  // Shared components (src/ui)
  ['textTertiary', 'surface2', TEXT, 'disabled button label'],
  ['switchKnob', 'me', GRAPHIC, 'switch knob, on'],
  ['switchKnob', 'switchOff', GRAPHIC, 'switch knob, off'],
  ['switchOff', 'surface', GRAPHIC, 'switch track off on a card'],
  ['switchOff', 'background', GRAPHIC, 'switch track off on the background'],
  ['onHero', 'hero', TEXT, 'toast text'],
  // Resumen (v3): Gastos personales on the darker cream
  ['ink', 'surface3', TEXT, 'Gastos personales title and amount'],
  ['textSecondary', 'surface3', TEXT, 'Gastos personales line under the amount'],
  ['goldText', 'goldTint', TEXT, 'Premium badge'],
  // Inicio (v3)
  ['logoMe', 'background', GRAPHIC, 'first "Miti" of the header wordmark (logotype)'],
  ['logoPartner', 'background', GRAPHIC, 'second "Miti" of the header wordmark (logotype)'],
  ['brandInk', 'partner', GRAPHIC, '"Saldar cuentas" pill on the coral balance card'],
  ['positiveOnInk', 'hero', TEXT, '"Te deben" under an amount on the Recientes card'],
  ['negativeOnInk', 'hero', TEXT, '"Debes" under an amount on the Recientes card'],
  ['onInkMuted', 'hero', TEXT, 'v3 row line and date on the Últimos movimientos card'],
  ['meText', 'surface', TEXT, 'v3 row line when you paid ("Pagaste tú · te deben …")'],
  ['partnerText', 'surface', TEXT, 'v3 row line when your partner paid; "pendiente" in Primeros pasos'],
  ['textStrong2', 'surface', TEXT, '"D 67 %" over the bar on Gastado juntos'],
  ['onPrimary', 'ink', TEXT, '"Ver el pago" on the Están a mano card'],
  ['onPrimary', 'ink', GRAPHIC, 'arrow in the round button of the stacked cards'],
  ['negative', 'surface3', TEXT, 'over budget on the tucked budget card'],
  ['positive', 'surface2', GRAPHIC, 'budget bar on its track in the tucked card'],
  ['warning', 'surface2', GRAPHIC, 'budget bar from 80 % in the tucked card'],
  ['negative', 'surface2', GRAPHIC, 'over-budget bar in the tucked card'],
  ['onMeAvatar', 'meAvatar', GRAPHIC, 'check in a done step (Primeros pasos)'],
  ['iconOff', 'surface', GRAPHIC, 'dashed circle of an open step (Primeros pasos)'],
  ['textTertiary', 'surface', TEXT, 'a done step, struck through'],
  ['onBrandCoral', 'gold', GRAPHIC, 'Escanear: the flash icon while the flash is on'],
  ['ink', 'surface3', GRAPHIC, 'Escanear: the frame corners over the camera'],
  ['textTertiary', 'background', TEXT, 'Nuevo gasto: the amount before anything is typed'],
  ['positiveText', 'background', TEXT, 'Nuevo gasto: «Ana te deberá …» next to the dates'],
  ['negative', 'background', TEXT, 'Nuevo gasto: «Le deberás …» next to the dates'],
  ['onInk', 'hero', TEXT, 'Revisar gasto: «Con este gasto, …» on the dark card'],
  ['gold', 'heroRaised', TEXT, 'Ajustes: «Activo» on the Premium plan card'],
  ['textStrong2', 'surface3', TEXT, 'Ajustes: the «Pronto» badge'],
  ['me', 'hero', GRAPHIC, 'Resumen: your part of each day bar'],
  ['partner', 'hero', GRAPHIC, 'Resumen: your partner\'s part of each day bar'],
  ['negative', 'surface', GRAPHIC, 'Resumen: the gauge icon of a budget that went over'],
];

for (const scheme of ['light', 'dark'] as Scheme[]) {
  describe(`${scheme} palette`, () => {
    const c = palettes[scheme];
    it.each(pairs)('%s on %s ≥ %s:1 (%s)', (fg, bg, min) => {
      expect(contrast(c[fg], c[bg])).toBeGreaterThanOrEqual(min);
    });

    it('category icons read on their tile and bars on a card (3:1)', () => {
      for (const id of Object.keys(categoryColors[scheme]) as CategoryId[]) {
        const { color, tint } = categoryColors[scheme][id];
        expect(contrast(color, tint), `${id} icon on its tile`).toBeGreaterThanOrEqual(GRAPHIC);
        expect(contrast(color, c.surface), `${id} bar on a card`).toBeGreaterThanOrEqual(GRAPHIC);
      }
    });

    it('avatar heads stand out from their tile (decorative, so a softer 1.4:1; the name always rides along)', () => {
      for (const [id, { fur }] of Object.entries(avatarArt.characters) as [keyof typeof avatarArt.characters, { fur: string }][]) {
        expect(contrast(fur, avatarTiles[scheme][id]), `${id} on its tile`).toBeGreaterThanOrEqual(1.4);
      }
    });

    it('hero cards stand apart from the background', () => {
      // In light mode they are near-black on near-white; in dark a lighter step than the background.
      expect(contrast(c.hero, c.background)).toBeGreaterThanOrEqual(scheme === 'light' ? 10 : 1.2);
    });
  });
}

describe('known exception, kept from the UI kit', () => {
  it("light partner coral is under 3:1 on white, so it never draws alone: legends and amounts carry it", () => {
    expect(contrast(palettes.light.partner, palettes.light.surface)).toBeLessThan(3);
    expect(contrast(palettes.dark.partner, palettes.dark.surface)).toBeGreaterThanOrEqual(GRAPHIC);
  });
});
