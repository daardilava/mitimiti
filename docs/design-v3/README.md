# docs/design-v3

Handoff of the MitiMiti v3 redesign, for implementing it in this repo.

| File | What it is |
| --- | --- |
| [DESIGN_V3.md](DESIGN_V3.md) | The v3 design system: colour (light + dark), type, space, components, Miti, motion, gamification, accessibility, voice, checklist |
| [MIGRATION.md](MIGRATION.md) | Decisions where v3 contradicts today's rules, token mapping, prototype → route map, order of work |
| [tokens.v3.ts](tokens.v3.ts) | Proposed light/dark palettes with today's token names (+ new ones), type, radius, space, motion |
| [prototype/light](prototype/light), [prototype/dark](prototype/dark) | The 35 + 34 prototype screens (`.dc.html`: HTML, inline CSS and a small logic class). Read them for exact values, copy and states; they don't run on their own |
| [miti/](miti/) | Miti's four faces as SVG (feliz, contento, atento, dormido) |

Visual source of truth, navigable in light and dark: https://claude.ai/artifact/BNKMkDCQDAae7zLtjjN8F1
Spanish version of the system: https://claude.ai/artifact/VWnP7CWSMcy62SYLLtsbAH

Once v3 is live, fold DESIGN_V3.md into `docs/DESIGN.md` and delete this folder's prototypes.
