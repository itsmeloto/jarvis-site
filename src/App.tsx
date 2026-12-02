import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Button,
  ContextMenu,
  Dialog,
  Glass,
  Menu,
  Progress,
  SegmentedControl,
  Sheet,
  TabBar,
  Toolbar,
  ToolbarTitle,
} from "glisse";
import { AetherCanvas, type TelemetryData } from "./engine/AetherCanvas";
import {
  ATMOSPHERES,
  DEFAULT_ENGINE,
  DEFAULT_OPTICS,
  PRESETS,
  type AppearanceMode,
  type AtmosphereId,
  type EngineSettings,
  type GlassOptics,
  type PresetId,
  type SectionId,
} from "./engine/config";
import { StudioControls } from "./components/StudioControls";
import { ShaderInspectorModal } from "./components/ShaderInspectorModal";
import {
  ArrowUpIcon,
  CodeIcon,
  CubeIcon,
  LayersIcon,
  MoonIcon,
  OrbitIcon,
  RefreshIcon,
  RocketIcon,
  SlidersIcon,
  SparkIcon,
  SunIcon,
} from "./components/Icons";

const ATMOSPHERE_ITEMS: { value: AtmosphereId; label: string }[] = (
  Object.keys(ATMOSPHERES) as AtmosphereId[]
).map((key) => ({
  value: key,
  label: ATMOSPHERES[key].label,
}));

const PRESET_ITEMS: { value: PresetId; label: string }[] = [
  { value: "balanced", label: "Balanced" },
  { value: "hyper", label: "Hyperdrive" },
  { value: "zen", label: "Zero-G" },
  { value: "crystal", label: "Crystal" },
];

export function App() {
  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_ENGINE);
  const [optics, setOptics] = useState<GlassOptics>(DEFAULT_OPTICS);
  const [appearance, setAppearance] = useState<AppearanceMode>("dark");
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const [studioSheetOpen, setStudioSheetOpen] = useState(false);
  const [shaderModalOpen, setShaderModalOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [pulseSignal, setPulseSignal] = useState({ id: 0, strength: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    fps: 60,
    pointerX: 0,
    pointerY: 0,
    pulseLevel: 0,
  });

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const triggerPulse = useCallback(
    (strength = 1.15, message?: string) => {
      setPulseSignal((prev) => ({ id: prev.id + 1, strength }));
      if (message) showToast(message);
    },
    [showToast],
  );

  const theme = ATMOSPHERES[settings.atmosphere];
  const accentColor = appearance === "light" ? theme.accentLight : theme.accent;

  // Sync Glisse theme & optical custom properties on <html> so portaled overlays (Dialog, Sheet, Modal, ContextMenu) inherit them
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", appearance);
    root.setAttribute("data-glisse-refraction", optics.refractionEnabled ? "on" : "off");
    root.style.setProperty("--lg-fill", accentColor);
    root.style.setProperty("--lg-on", accentColor);
    root.style.setProperty("--lg-glass-bend", String(optics.bend));
    root.style.setProperty("--lg-glass-dispersion", String(optics.dispersion));
    root.style.setProperty("--lg-rim-shine", String(optics.rimShine));
  }, [appearance, accentColor, optics]);

  // Keyboard shortcut: Space triggers shockwave when not focused on an interactive control
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "BUTTON" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (studioSheetOpen || shaderModalOpen || resetDialogOpen) return;
      event.preventDefault();
      triggerPulse(1.2, "Shockwave pulse dispatched");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerPulse, studioSheetOpen, shaderModalOpen, resetDialogOpen]);

  // Sync bottom TabBar with visible scroll section
  useEffect(() => {
    const sectionIds: SectionId[] = ["overview", "architecture", "studio", "launch"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveSection(visible.target.id as SectionId);
        }
      },
      { threshold: [0.3, 0.55], rootMargin: "-15% 0px -30% 0px" },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = useCallback((section: SectionId) => {
    setActiveSection(section);
    const target = document.getElementById(section);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleSelectAtmosphere = useCallback(
    (atmosphere: AtmosphereId) => {
      setSettings((prev) => ({ ...prev, atmosphere }));
      triggerPulse(0.65, `Atmosphere · ${ATMOSPHERES[atmosphere].label}`);
    },
    [triggerPulse],
  );

  const handleSelectPreset = useCallback(
    (preset: PresetId) => {
      setSettings((prev) => ({ ...prev, preset, ...PRESETS[preset] }));
      triggerPulse(0.75, `Preset · ${preset.toUpperCase()}`);
    },
    [triggerPulse],
  );

  const handleUpdateSettings = useCallback((patch: Partial<EngineSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateOptics = useCallback((patch: Partial<GlassOptics>) => {
    setOptics((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleAppearance = useCallback(() => {
    setAppearance((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      showToast(next === "light" ? "Light Liquid Glass" : "Dark Liquid Glass");
      return next;
    });
  }, [showToast]);

  const confirmReset = useCallback(() => {
    setSettings(DEFAULT_ENGINE);
    setOptics(DEFAULT_OPTICS);
    setResetDialogOpen(false);
    triggerPulse(0.6, "Engine & glass optics restored");
  }, [triggerPulse]);

  const quickMenuItems = [
    {
      label: "Ignite Supernova",
      icon: <SparkIcon />,
      onSelect: () => triggerPulse(1.85, "Supernova ignition"),
    },
    {
      label: "Open 3D Studio",
      icon: <SlidersIcon />,
      onSelect: () => setStudioSheetOpen(true),
    },
    {
      label: "Inspect GLSL Shaders",
      icon: <CodeIcon />,
      onSelect: () => setShaderModalOpen(true),
    },
    "separator" as const,
    {
      label: appearance === "dark" ? "Switch to Light Glass" : "Switch to Dark Glass",
      icon: appearance === "dark" ? <SunIcon /> : <MoonIcon />,
      onSelect: toggleAppearance,
    },
    "separator" as const,
    {
      label: "Reset Engine",
      icon: <RefreshIcon />,
      destructive: true,
      onSelect: () => setResetDialogOpen(true),
    },
  ];

  return (
    <ContextMenu aria-label="AETHER viewport actions" items={quickMenuItems}>
      <div
        className="aether-app"
        style={
          {
            "--aether-accent": accentColor,
            "--aether-c1": theme.colorA,
            "--aether-c2": theme.colorB,
            "--aether-c3": theme.colorC,
          } as CSSProperties
        }
      >
        {/* Live 3D WebGL Backdrop marked with data-glisse-backdrop for cross-browser Liquid Glass refraction */}
        <AetherCanvas
          settings={settings}
          appearance={appearance}
          pulseSignal={pulseSignal}
          onTelemetry={setTelemetry}
          onCanvasPulse={() => showToast("Core shockwave impulse")}
        />

        {/* Top Floating Glisse Toolbar */}
        <header className="top-toolbar-shell">
          <Toolbar
            aria-label="AETHER navigation and controls"
            className="aether-toolbar"
            items={[
              <ToolbarTitle
                key="brand"
                title="AETHER"
                subtitle={`${telemetry.fps} FPS · Glisse 1.0`}
              />,
              "spacer",
              <div key="atmosphere-switch" className="toolbar-desktop-only">
                <SegmentedControl
                  aria-label="Atmosphere theme"
                  size="sm"
                  items={ATMOSPHERE_ITEMS}
                  value={settings.atmosphere}
                  onValueChange={(value) => handleSelectAtmosphere(value as AtmosphereId)}
                />
              </div>,
              [
                {
                  label: "Trigger Shockwave",
                  icon: <SparkIcon />,
                  onSelect: () => triggerPulse(1.25, "Energy shockwave dispatched"),
                },
                {
                  label: "3D Studio Drawer",
                  icon: <SlidersIcon />,
                  pressed: studioSheetOpen,
                  onSelect: () => setStudioSheetOpen((v) => !v),
                },
                {
                  label: appearance === "dark" ? "Switch to Light mode" : "Switch to Dark mode",
                  icon: appearance === "dark" ? <SunIcon /> : <MoonIcon />,
                  pressed: appearance === "light",
                  onSelect: toggleAppearance,
                },
              ],
              <Menu key="more-menu" aria-label="Engine menu" items={quickMenuItems} />,
            ]}
          />
        </header>

        {/* Live Floating Liquid Glass Toast */}
        <div className={toast ? "toast-shell is-visible" : "toast-shell"} role="status" aria-live="polite">
          {toast && (
            <Glass variant="regular" style={{ borderRadius: 999, padding: "8px 16px" }}>
              <span className="toast-text">{toast}</span>
            </Glass>
          )}
        </div>

        {/* Main Scrollable Spatial Experience */}
        <main className="page-main">
          {/* 01 · HERO OVERVIEW */}
          <section id="overview" className="section hero-section">
            <div className="container hero-layout">
              <div className="hero-column">
                <div className="eyebrow-row">
                  <Glass
                    variant="clear"
                    style={{ borderRadius: 999, padding: "7px 14px", display: "inline-flex", alignItems: "center", gap: 8 }}
                  >
                    <span className="live-dot" aria-hidden="true" />
                    <strong className="eyebrow-label">WEBGL 2.0 · GLISSE 1.0 LIQUID GLASS</strong>
                  </Glass>
                </div>

                <h1 className="hero-heading">
                  Spatial 3D,
                  <br />
                  <span className="hero-accent">framed in Liquid Glass.</span>
                </h1>

                <p className="hero-lead">
                  Real-time procedural GLSL geometry and a 3,200-particle GPU nebula,
                  refracted live through authentic optical glass surfaces that bend, frost,
                  and illuminate every frame behind them.
                </p>

                <div className="hero-actions">
                  <Button
                    variant="filled"
                    size="lg"
                    icon={<SlidersIcon />}
                    onClick={() => setStudioSheetOpen(true)}
                  >
                    Open 3D Studio
                  </Button>
                  <Button
                    size="lg"
                    icon={<SparkIcon />}
                    onClick={() => triggerPulse(1.3, "Energy shockwave dispatched")}
                  >
                    Trigger Pulse
                  </Button>
                  <Button
                    size="lg"
                    icon={<CodeIcon />}
                    onClick={() => setShaderModalOpen(true)}
                  >
                    Shaders
                  </Button>
                </div>

                <div className="hero-mobile-atmosphere">
                  <SegmentedControl
                    aria-label="Atmosphere palette"
                    size="sm"
                    items={ATMOSPHERE_ITEMS}
                    value={settings.atmosphere}
                    onValueChange={(value) => handleSelectAtmosphere(value as AtmosphereId)}
                  />
                </div>
              </div>

              {/* Scene Telemetry Glass Card */}
              <aside className="telemetry-column" aria-label="Live scene telemetry">
                <Glass variant="regular" style={{ borderRadius: 28, padding: 22 }}>
                  <div className="telemetry-header">
                    <span className="section-kicker">SCENE TELEMETRY</span>
                    <span className="telemetry-status">
                      <span className="live-dot" aria-hidden="true" />
                      LIVE
                    </span>
                  </div>

                  <div className="telemetry-rows">
                    <div className="telemetry-row">
                      <span>Frame Rate</span>
                      <span className="mono">{telemetry.fps} FPS</span>
                    </div>
                    <div className="telemetry-row">
                      <span>Core Shader</span>
                      <span className="mono">SIMPLEX-3D</span>
                    </div>
                    <div className="telemetry-row">
                      <span>Particles</span>
                      <span className="mono">3,200 GPU</span>
                    </div>
                    <div className="telemetry-row">
                      <span>Pointer XY</span>
                      <span className="mono">
                        {telemetry.pointerX.toFixed(2)}, {telemetry.pointerY.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="telemetry-energy">
                    <div className="telemetry-row">
                      <span>Shockwave Field</span>
                      <span className="mono">{Math.round(telemetry.pulseLevel * 100)}%</span>
                    </div>
                    <Progress aria-label="Shockwave energy field" value={telemetry.pulseLevel} />
                  </div>

                  <p className="telemetry-hint">
                    Move cursor to orbit · Click backdrop or press <kbd>Space</kbd> for wave pulse · Right-click for menu
                  </p>
                </Glass>
              </aside>
            </div>
          </section>

          {/* 02 · ARCHITECTURE BENTO */}
          <section id="architecture" className="section">
            <div className="container">
              <div className="section-head">
                <span className="section-kicker">01 · ARCHITECTURE</span>
                <h2 className="section-heading">Optical craft over real-time GPU geometry.</h2>
                <p className="section-copy">
                  Every surface sits directly above the live Three.js WebGL canvas—refracting light,
                  chromatic dispersion, and specular highlights without opaque chrome.
                </p>
              </div>

              <div className="bento-grid">
                <Glass variant="regular" className="bento-card bento-span-2" style={{ borderRadius: 28, padding: 28 }}>
                  <div className="card-badge">
                    <CubeIcon />
                  </div>
                  <span className="section-kicker">CUSTOM GLSL PIPELINE</span>
                  <h3 className="card-title">Procedural Holographic Core</h3>
                  <p className="card-body">
                    A subdivided icosahedron deformed continuously on the GPU with 3D Simplex noise,
                    angle-dependent Fresnel iridescence, and radial shockwave harmonics.
                  </p>
                  <pre className="mini-code">
                    <code>vec3 displaced = position + normal * (snoise(normal * 1.65 + uTime) * uMorph);</code>
                  </pre>
                </Glass>

                <Glass variant="regular" className="bento-card" style={{ borderRadius: 28, padding: 28 }}>
                  <div className="card-badge">
                    <LayersIcon />
                  </div>
                  <span className="section-kicker">GLISSE 1.0 MATERIAL</span>
                  <h3 className="card-title">True Optical Refraction</h3>
                  <p className="card-body">
                    Snell-profile rim bending, RGB chromatic edge dispersion, and spring-physics
                    controls whose thumbs lift into magnifying lenses while held.
                  </p>
                </Glass>

                <Glass variant="regular" className="bento-card" style={{ borderRadius: 28, padding: 28 }}>
                  <div className="card-badge">
                    <OrbitIcon />
                  </div>
                  <span className="section-kicker">GYROSCOPIC RIG</span>
                  <h3 className="card-title">Clearcoat Orbital Rings</h3>
                  <p className="card-body">
                    Physically based metallic rings with clearcoat iridescence and crystalline
                    satellites that respond smoothly to scroll depth and pointer parallax.
                  </p>
                </Glass>

                <Glass variant="regular" className="bento-card bento-span-2" style={{ borderRadius: 28, padding: 28 }}>
                  <div className="card-split-row">
                    <div>
                      <div className="card-badge">
                        <SparkIcon />
                      </div>
                      <span className="section-kicker">ADAPTIVE APPEARANCE</span>
                      <h3 className="card-title">Dark &amp; Light Spatial Atmospheres</h3>
                      <p className="card-body">
                        Switch between Nebula, Aurora, Solar, and Obsidian palettes or toggle
                        Dark and Light Liquid Glass—every shader uniform, accent token, and rim highlight
                        transitions in harmony.
                      </p>
                    </div>
                    <div className="optics-lens-preview" aria-hidden="true">
                      <Glass
                        variant="clear"
                        interactive
                        onClick={() => triggerPulse(1.0, "Optical lens tapped")}
                        style={{
                          width: 112,
                          height: 112,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <strong className="lens-label">LENS</strong>
                      </Glass>
                    </div>
                  </div>
                </Glass>
              </div>
            </div>
          </section>

          {/* 03 · INTERACTIVE 3D & LIQUID GLASS STUDIO */}
          <section id="studio" className="section">
            <div className="container studio-layout">
              <div className="studio-intro">
                <span className="section-kicker">02 · LIVE STUDIO</span>
                <h2 className="section-heading">Sculpt both the 3D scene and the glass above it.</h2>
                <p className="section-copy">
                  Press and hold any slider thumb or segmented control to watch Glisse lift it into
                  an optical lens. Tune live WebGL shader uniforms and Liquid Glass refraction parameters
                  in real time.
                </p>

                <div className="studio-quick-pickers">
                  <div className="picker-group">
                    <span className="picker-label">ENGINE PRESET</span>
                    <SegmentedControl
                      aria-label="Engine preset"
                      items={PRESET_ITEMS}
                      value={settings.preset}
                      onValueChange={(value) => handleSelectPreset(value as PresetId)}
                    />
                  </div>

                  <div className="picker-group">
                    <span className="picker-label">ATMOSPHERE</span>
                    <SegmentedControl
                      aria-label="Atmosphere"
                      items={ATMOSPHERE_ITEMS}
                      value={settings.atmosphere}
                      onValueChange={(value) => handleSelectAtmosphere(value as AtmosphereId)}
                    />
                  </div>
                </div>

                <div className="studio-intro-actions">
                  <Button icon={<SlidersIcon />} onClick={() => setStudioSheetOpen(true)}>
                    Pop Out Draggable Sheet
                  </Button>
                  <Button icon={<CodeIcon />} onClick={() => setShaderModalOpen(true)}>
                    Inspect Shaders
                  </Button>
                </div>
              </div>

              <Glass variant="regular" className="studio-deck" style={{ borderRadius: 28, padding: 26 }}>
                <div className="telemetry-header">
                  <span className="mono deck-filename">AETHER_UNIFORMS.CFG</span>
                  <span className="telemetry-status">
                    <span className="live-dot" aria-hidden="true" />
                    SYNCED
                  </span>
                </div>

                <StudioControls
                  settings={settings}
                  optics={optics}
                  onUpdateSettings={handleUpdateSettings}
                  onSelectPreset={handleSelectPreset}
                  onSelectAtmosphere={handleSelectAtmosphere}
                  onUpdateOptics={handleUpdateOptics}
                  onTriggerPulse={() => triggerPulse(1.4, "Core shockwave triggered")}
                  onRequestReset={() => setResetDialogOpen(true)}
                />
              </Glass>
            </div>
          </section>

          {/* 04 · METRICS & LAUNCH CTA */}
          <section id="launch" className="section launch-section">
            <div className="container">
              <div className="metrics-grid">
                <Glass variant="regular" className="metric-tile" style={{ borderRadius: 24, padding: 22 }}>
                  <div className="metric-num">
                    {telemetry.fps}
                    <span className="metric-unit">FPS</span>
                  </div>
                  <div className="metric-caption">Live Frame Pacing</div>
                </Glass>

                <Glass variant="regular" className="metric-tile" style={{ borderRadius: 24, padding: 22 }}>
                  <div className="metric-num">
                    3,200<span className="metric-unit">+</span>
                  </div>
                  <div className="metric-caption">GPU Nebula Particles</div>
                </Glass>

                <Glass variant="regular" className="metric-tile" style={{ borderRadius: 24, padding: 22 }}>
                  <div className="metric-num">
                    100<span className="metric-unit">%</span>
                  </div>
                  <div className="metric-caption">Procedural GLSL Geometry</div>
                </Glass>

                <Glass variant="regular" className="metric-tile" style={{ borderRadius: 24, padding: 22 }}>
                  <div className="metric-num">
                    1.0<span className="metric-unit">LG</span>
                  </div>
                  <div className="metric-caption">Glisse Liquid Glass</div>
                </Glass>
              </div>

              <Glass variant="regular" className="cta-card" style={{ borderRadius: 32, padding: "48px 32px" }}>
                <span className="section-kicker">READY FOR TAKEOFF</span>
                <h2 className="cta-heading">
                  Built to welcome.
                  <br />
                  <span className="hero-accent">Refined in Liquid Glass.</span>
                </h2>
                <p className="cta-copy">
                  React, TypeScript, Three.js custom shaders, and Glisse 1.0 optical components—crafted
                  for fluid motion, accessibility, and production polish.
                </p>
                <div className="cta-buttons">
                  <Button
                    variant="filled"
                    size="lg"
                    icon={<RocketIcon />}
                    onClick={() => triggerPulse(1.85, "Supernova ignited — Welcome aboard")}
                  >
                    Ignite Supernova
                  </Button>
                  <Button
                    size="lg"
                    icon={<ArrowUpIcon />}
                    onClick={() => scrollToSection("overview")}
                  >
                    Back to Top
                  </Button>
                </div>
              </Glass>

              <footer className="page-footer">
                <span>AETHER 2.0 · Built with Three.js &amp; Glisse 1.0</span>
                <span>Right-click anywhere for quick actions · Press Space for shockwave</span>
              </footer>
            </div>
          </section>
        </main>

        {/* Bottom Floating iOS 26 Liquid Glass TabBar */}
        <nav className="bottom-tabbar-shell" aria-label="Page sections">
          <TabBar
            aria-label="Page sections"
            value={activeSection}
            onValueChange={(value) => scrollToSection(value as SectionId)}
            items={[
              { value: "overview", label: "Overview", icon: <OrbitIcon /> },
              { value: "architecture", label: "Architecture", icon: <LayersIcon /> },
              { value: "studio", label: "Studio", icon: <SlidersIcon /> },
              { value: "launch", label: "Launch", icon: <RocketIcon /> },
            ]}
          />
        </nav>

        {/* Draggable Bottom Studio Sheet */}
        <Sheet
          open={studioSheetOpen}
          onOpenChange={setStudioSheetOpen}
          title="AETHER Studio"
          closeButton
          snapPoints={[0.52, 0.88]}
          fadeFromIndex={1}
          action={
            <Button variant="filled" size="sm" onClick={() => setStudioSheetOpen(false)}>
              Done
            </Button>
          }
        >
          <div className="sheet-inner">
            <StudioControls
              settings={settings}
              optics={optics}
              compact
              onUpdateSettings={handleUpdateSettings}
              onSelectPreset={handleSelectPreset}
              onSelectAtmosphere={handleSelectAtmosphere}
              onUpdateOptics={handleUpdateOptics}
              onTriggerPulse={() => triggerPulse(1.4, "Core shockwave triggered")}
              onRequestReset={() => {
                setStudioSheetOpen(false);
                setResetDialogOpen(true);
              }}
            />
          </div>
        </Sheet>

        {/* Shader Inspector Modal */}
        <ShaderInspectorModal
          open={shaderModalOpen}
          onOpenChange={setShaderModalOpen}
          onCopied={showToast}
        />

        {/* Reset Confirmation Dialog */}
        <Dialog
          open={resetDialogOpen}
          onOpenChange={setResetDialogOpen}
          title="Reset Engine & Glass Optics?"
          description="This restores all 3D shader uniforms, orbital rings, and Liquid Glass refraction settings back to their default balanced state."
          actions={
            <>
              <Button onClick={() => setResetDialogOpen(false)}>Cancel</Button>
              <Button destructive onClick={confirmReset}>
                Reset Defaults
              </Button>
            </>
          }
        />
      </div>
    </ContextMenu>
  );
}
