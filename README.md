# AETHER 2.0 — 3D Spatial Experience with Glisse 1.0 Liquid Glass

An interactive, real-time 3D WebGL welcome experience rebuilt with **React 19**, **TypeScript**, **Three.js**, and **[Glisse 1.0](https://glisse.kelvinzhang.ca/)** (Apple Liquid Glass for the web).

**Live Demo:** https://itsmeloto.github.io/jarvis-site/

## Highlights

- **Glisse 1.0 Liquid Glass UI**: Authentic `Toolbar`, `TabBar`, `Glass` surfaces, `SegmentedControl`, `Slider`, `Stepper`, `Switch`, `Button`, `Progress`, `Menu`, `ContextMenu`, `Sheet`, `Modal`, and `Dialog` components with Snell-profile refraction, chromatic dispersion, squircle rims, and spring-physics lens lifting.
- **Live WebGL Refraction (`data-glisse-backdrop`)**: The full-viewport Three.js canvas (`preserveDrawingBuffer: true`) renders a custom atmospheric aurora shader dome, a 3D Simplex-noise iridescent core, clearcoat gyroscopic rings, crystalline satellites, and 3,200 GPU nebula particles directly beneath the Liquid Glass UI.
- **4 Spatial Atmospheres & Dark/Light Modes**: Switch between *Nebula*, *Aurora*, *Solar*, and *Obsidian*, and toggle Dark or Light Liquid Glass (`data-theme`) with synchronized `--lg-fill` / `--lg-on` accents.
- **Live 3D & Glass Optics Studio**: Adjust both WebGL shader uniforms and Glisse refraction properties (`--lg-glass-bend`, `--lg-glass-dispersion`, `data-glisse-refraction`) inline or via a draggable bottom `Sheet`.

## Development

```bash
npm install
npm run dev
```

## Verify & Build

```bash
npm run typecheck
npm test
npm run build
```

## Deployment

Pushes to `main` automatically run TypeScript typechecking, Vitest unit tests, Vite production bundling, and deploy `dist/` to GitHub Pages via `.github/workflows/deploy.yml`.
