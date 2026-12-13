# Globe Explorer

Rotate the Earth, pick a country, or compare countries in a sortable table. The globe runs in the browser with Three.js and uses WebGPU when available, with a WebGL2 fallback.

**[Open Globe Explorer](https://globe.chestnykh.net/)** · [Explore the original globe](https://globe.chestnykh.net/v1/)

![Globe Explorer v2 with dotted continents and a blue atmospheric halo against a starfield](./globe-explorer/public/og-image.png)

## Versions

| Release | Live demo | What changed |
| --- | --- | --- |
| [v2.0.0](https://github.com/CorazonCruzo/globe/tree/v2.0.0) | [Dotted globe](https://globe.chestnykh.net/) | 47,491 luminous dots, a geographic grid, a stationary starfield, mint selection markers and themed scrollbars. Closing a country now restores the mobile list. |
| [v1.0.0](https://github.com/CorazonCruzo/globe/tree/v1.0.0) | [Original globe](https://globe.chestnykh.net/v1/) | Solid land polygons, day and night lighting, country search and the virtualized comparison table. |

<details>
<summary>See the original design in motion</summary>

![Original Globe Explorer demo](./demo/demo.gif)

</details>

The v1 tag preserves the last production source before the visual redesign. The [static archive](./globe-explorer/public/v1/) was built from that revision with `npm run build -- --base=/v1/` and its own page title and preview URLs. It keeps its own scripts and styles, so changes to v2 leave the original demo intact. Both versions fetch current country data.

## Explore

Drag to rotate, scroll or pinch to zoom, and select a country on the globe, in the list or in the table. Click the selected country again or close its details to clear the selection. Small territories without a polygon can be found through search.

### Globe and country details

- 3D globe with dotted continents, a 15° geographic grid, a blue atmospheric halo, and a starfield
- Camera orbit navigation (mouse drag, scroll zoom, touch rotate/pinch)
- Select a mapped country anywhere inside its outline, including between dots
- Detailed country info panel (flag, capital, population, area, languages, currencies)
- Data fetched dynamically from [countries.dev](https://countries.dev)
- Full mobile and tablet support with responsive layout

### Country list

- Searchable country list with real-time filtering
- Hovering or selecting a country in the list updates the globe. Selecting a country on the globe updates the list.

### Table and filters

- Sortable, filterable table powered by @tanstack/react-table
- Region dropdown filter (base-ui Select)
- Virtualized scroll via @tanstack/react-virtual (overscan 10)
- List/Table view toggle (base-ui Tabs)

### Appearance and camera

- Hover/select color animations via tween.js
- Light and dark themes with matching scrollbars and a fixed sky. Reduced motion disables star shimmer.
- Real-time sun position based on UTC (day/night terminator matches actual time)
- A ring marks the selected country, including microstates without polygon data
- Area-based camera zoom on country selection (small countries = closer zoom)

## Technical Decisions

### Globe Geometry Pipeline

Country polygons are built from [Natural Earth 110m](https://github.com/topojson/world-atlas) TopoJSON data:

1. **TopoJSON to GeoJSON** — `topojson-client` converts topology to feature collection
2. **Local-plane triangulation** — vertices are projected onto a local 2D plane around the polygon's spherical center (not raw lon/lat), then triangulated with [earcut](https://github.com/mapbox/earcut). This handles antimeridian crossings and polar regions without special cases
3. **Spherical subdivision** — post-earcut triangles are subdivided on the sphere surface (depth 2-3) to prevent large flat triangles from "sinking" below the ocean
4. **Winding normalization** — inverted triangles are flipped for correct FrontSide culling
5. **Surface layers** — country meshes sit at `R + 0.01` for picking and highlighting. The ocean sits at `R`

### TSL Shaders

All shaders use Three.js Shading Language (TSL) — composable node-based shaders that compile to WGSL (WebGPU) or GLSL ES 3.0 (WebGL2) automatically.

- **Ocean shader** (`oceanShader.ts`) draws a 15° grid and shades the ocean using the sun direction and camera position.
- **Land dots** (`LandDotsFeature.ts`) render 47,491 instanced sprites from the portfolio's Natural Earth 50m samples. Additive blending makes overlapping dots glow near the edge of the globe.
- **Country shader** (`countryShader.ts`) animates a subtle highlight under hovered and selected dots. The entire polygon remains clickable.
- **Atmosphere shader** (`atmosphereShader.ts`) fades the blue halo with distance from the edge of the globe.
- **Sun direction** (`sunUniform.ts`) tracks UTC time and the day of the year for day and night shading.

### ISO Code Matching

World-atlas uses ISO 3166-1 numeric IDs, while countries.dev exposes numeric and alpha-3 codes. A normalization layer maps those fields to the app's `ccn3`/`cca3` model, with case-insensitive name fallback for countries without matching numeric geometry.

### Camera System

- **camera-controls** for orbit navigation with smooth transitions
- **Focal offset** shifts the visible center when panels are open (table view, tablet list), recalculated on resize and zoom
- **Area-based flyTo** — camera distance ranges from 62 to 120 on a logarithmic scale based on country area
- **Safari trackpad** — gesture events intercepted to prevent conflicts with wheel-based dolly

### Architecture

All Three.js logic lives in `src/three/` via three-kvy-core patterns:

- **Features** (Object3DFeature): GlobeFeature, LandDotsFeature, CountriesFeature, AtmosphereFeature, StarfieldFeature, CountryMeshFeature
- **Modules** (CoreContextModule): CameraModule, RaycastModule, CountryStateModule, TweenModule

React layer (`src/components/`, `src/hooks/`) has zero Three.js imports. Communication via eventemitter3 events and React context.

## Tech Stack

| Category  | Technology                                        |
| --------- | ------------------------------------------------- |
| Build     | Vite 6, TypeScript                                |
| UI        | React 19.2+, Tailwind CSS v4, @base-ui/react      |
| 3D        | Three.js r183 + WebGPURenderer, three-kvy-core    |
| Shaders   | TSL (Three.js Shading Language)                   |
| Animation | tween.js, camera-controls                         |
| Data      | @tanstack/react-query, countries.dev API          |
| Table     | @tanstack/react-table, @tanstack/react-virtual    |
| Utilities | clsx + tailwind-merge, eventemitter3              |
| Lint      | @tanstack/eslint-config, @shopify/prettier-config |
| Test      | Vitest, Testing Library                           |

Country metadata is provided by [countries.dev](https://countries.dev), whose
geographic data is based on GeoNames (CC BY 4.0).

## Requirements

- Node.js >= 20.11.0
- npm >= 10.2.4

## Setup

From the repository root, run

```bash
cd globe-explorer
npm ci
npm run dev
```

## Scripts

Run these in `globe-explorer/`. The production build includes both versions.

```bash
npm run dev        # Start development server
npm run build      # Type-check and build for production
npm run lint       # Run ESLint
npm run format     # Format code with Prettier
npm run test       # Run tests
npm run test:watch # Run tests in watch mode
npm run preview    # Preview production build
```
