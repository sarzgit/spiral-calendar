# Spiral Calendar

A tactile spiral-bound subscription calendar whose core calendar math and page-curl physics are written in [Blood](https://blood-lang.org/) and compiled to a **4.9 KB WebAssembly** module, paired with a React + TypeScript + Canvas 2D UI.

Inspired by Maksym Kunytsia's (`@marten_maxxx`) [subscription calendar interaction](https://x.com/marten_maxxx/status/2135395547121176906).

**Live demo:** [bright-field-741011be3b.lakebed.app](https://bright-field-741011be3b.lakebed.app)

| Light | Page Curl | Dark |
| --- | --- | --- |
| ![Light theme](docs/light.png) | ![Page curl animation](docs/curl.png) | ![Dark theme](docs/dark.png) |

## Features

- **Blood WebAssembly core (`blood/src/core.blood`)**: leap years, Sakamoto weekday alignment, billing-day clamping, yearly renewals, exact integer-cent totals, and smooth C1-continuous page-curl physics run in compiled Blood WASM (`public/spiral_calendar.wasm`), with a TypeScript fallback when WASM is unavailable.
- **Physical page-curl animation** rendered on a high-DPI 2D canvas: the outgoing month sheet wraps beneath a shaded paper cylinder with slight tilt, cast shadow onto the revealed month, and an over-the-rings pass before tucking behind the spiral binding.
- **Direct manipulation**: tap `<` / `>`, press the left/right arrow keys, or drag vertically on the calendar surface to peel the sheet live and release to flip or spring back.
- **Odometer totals**: per-digit masked vertical roll with staggered timing and light motion blur as the hero amount updates between months.
- **Interactive subscriptions**: add, edit, mark paid for a specific month, change monthly/yearly cycle, sort by date/price/name, and delete. All changes persist in `localStorage`.
- **Light and dark themes**: crisp light paper by default plus a dark matte graphite theme with dark anodized spiral rings.
- **Accessible by default**: keyboard controls, clear focus rings, ARIA labels, and `prefers-reduced-motion` support.

## Quick Start

```bash
npm install
npm run dev
```

Run checks:

```bash
npm run typecheck
npm test
npm run build
```

If you have [Blood](https://blood-lang.org/) installed:

```bash
npm run test:blood
npm run build:wasm
```

## Architecture

| File | Purpose |
| --- | --- |
| `blood/src/core.blood` | Blood 0.0.22 core engine (calendar math, cent rounding, curl physics, tests) |
| `public/spiral_calendar.wasm` | Compiled 4.9 KB Blood WebAssembly module loaded at startup |
| `src/utils/bloodWasm.ts` | Browser WebAssembly loader and typed exports wrapper |
| `src/components/curlRenderer.ts` | Framework-agnostic Canvas 2D sheet snapshot and cylindrical curl renderer |
| `src/components/SpiralCalendar.tsx` | Reusable spiral-bound calendar with tap, keyboard, and drag-to-peel gestures |
| `src/components/OdometerAmount.tsx` | Reusable masked vertical digit roller for currency amounts |
| `src/components/ServiceIcon.tsx` | Built-in SVG icon tiles and matching canvas drawing helpers |
| `src/utils/calendar.ts` | TypeScript bridge with pure fallback helpers |

## License

MIT. See [LICENSE](LICENSE).
