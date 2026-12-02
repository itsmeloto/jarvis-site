import { Button, SegmentedControl, Slider, Stepper, Switch } from "glisse";
import {
  ATMOSPHERES,
  type AtmosphereId,
  type EngineSettings,
  type GlassOptics,
  type PresetId,
} from "../engine/config";
import { RefreshIcon, SparkIcon } from "./Icons";

export interface StudioControlsProps {
  settings: EngineSettings;
  optics: GlassOptics;
  compact?: boolean;
  onUpdateSettings: (patch: Partial<EngineSettings>) => void;
  onSelectPreset: (preset: PresetId) => void;
  onSelectAtmosphere: (atmosphere: AtmosphereId) => void;
  onUpdateOptics: (patch: Partial<GlassOptics>) => void;
  onTriggerPulse: () => void;
  onRequestReset: () => void;
}

const PRESET_ITEMS: { value: PresetId; label: string }[] = [
  { value: "balanced", label: "Balanced" },
  { value: "hyper", label: "Hyper" },
  { value: "zen", label: "Zen" },
  { value: "crystal", label: "Crystal" },
];

const ATMOSPHERE_ITEMS: { value: AtmosphereId; label: string }[] = (
  Object.keys(ATMOSPHERES) as AtmosphereId[]
).map((key) => ({
  value: key,
  label: ATMOSPHERES[key].label,
}));

export function StudioControls({
  settings,
  optics,
  compact = false,
  onUpdateSettings,
  onSelectPreset,
  onSelectAtmosphere,
  onUpdateOptics,
  onTriggerPulse,
  onRequestReset,
}: StudioControlsProps) {
  return (
    <div className={compact ? "studio-stack studio-stack-compact" : "studio-stack"}>
      {compact && (
        <div className="control-block">
          <div className="control-meta">
            <span>Atmosphere</span>
            <span className="mono">{ATMOSPHERES[settings.atmosphere].label}</span>
          </div>
          <SegmentedControl
            aria-label="Atmosphere"
            size="sm"
            items={ATMOSPHERE_ITEMS}
            value={settings.atmosphere}
            onValueChange={(value) => onSelectAtmosphere(value as AtmosphereId)}
          />
        </div>
      )}

      {compact && (
        <div className="control-block">
          <div className="control-meta">
            <span>Engine Preset</span>
            <span className="mono">{settings.preset.toUpperCase()}</span>
          </div>
          <SegmentedControl
            aria-label="Engine preset"
            size="sm"
            items={PRESET_ITEMS}
            value={settings.preset}
            onValueChange={(value) => onSelectPreset(value as PresetId)}
          />
        </div>
      )}

      <div className="control-section-label">3D SHADER UNIFORMS</div>

      <div className="control-block">
        <div className="control-meta">
          <span>Noise Morph Intensity</span>
          <span className="mono">{settings.morph.toFixed(2)}</span>
        </div>
        <Slider
          aria-label="Noise Morph Intensity"
          min={0}
          max={1}
          step={0.01}
          value={settings.morph}
          onValueChange={(value) => onUpdateSettings({ morph: value })}
        />
      </div>

      <div className="control-block">
        <div className="control-meta">
          <span>Orbital Velocity</span>
          <span className="mono">{settings.speed.toFixed(2)}×</span>
        </div>
        <Slider
          aria-label="Orbital Velocity"
          min={0.1}
          max={3}
          step={0.05}
          value={settings.speed}
          onValueChange={(value) => onUpdateSettings({ speed: value })}
        />
      </div>

      <div className="control-block">
        <div className="control-meta">
          <span>Nebula Dispersion</span>
          <span className="mono">{settings.dispersion.toFixed(2)}</span>
        </div>
        <Slider
          aria-label="Nebula Dispersion"
          min={0.5}
          max={1.8}
          step={0.05}
          value={settings.dispersion}
          onValueChange={(value) => onUpdateSettings({ dispersion: value })}
        />
      </div>

      <div className="inline-row">
        <div>
          <div className="inline-row-title">Orbital Gyroscope Rings</div>
          <div className="inline-row-sub">Active metallic rings ({settings.ringDensity} of 4)</div>
        </div>
        <Stepper
          aria-label="Orbital gyroscope rings"
          size="sm"
          min={1}
          max={4}
          step={1}
          value={settings.ringDensity}
          onValueChange={(value) => onUpdateSettings({ ringDensity: value })}
        />
      </div>

      <div className="control-divider" />
      <div className="control-section-label">GLISSE 1.0 LIQUID GLASS OPTICS</div>

      <div className="control-block">
        <div className="control-meta">
          <span>Rim Refraction Bend</span>
          <span className="mono">{optics.bend.toFixed(2)}</span>
        </div>
        <Slider
          aria-label="Rim Refraction Bend"
          min={0.4}
          max={2.4}
          step={0.05}
          value={optics.bend}
          onValueChange={(value) => onUpdateOptics({ bend: value })}
        />
      </div>

      <div className="control-block">
        <div className="control-meta">
          <span>Chromatic Dispersion</span>
          <span className="mono">{optics.dispersion.toFixed(2)}</span>
        </div>
        <Slider
          aria-label="Chromatic Dispersion"
          min={0}
          max={2.0}
          step={0.05}
          value={optics.dispersion}
          onValueChange={(value) => onUpdateOptics({ dispersion: value })}
        />
      </div>

      <div className="control-divider" />

      <label className="switch-row">
        <span>Holographic Wireframe Cage</span>
        <Switch
          checked={settings.wireframe}
          onCheckedChange={(checked) => onUpdateSettings({ wireframe: checked })}
        />
      </label>

      <label className="switch-row">
        <span>Auto-Orbit Gyroscope</span>
        <Switch
          checked={settings.autoRotate}
          onCheckedChange={(checked) => onUpdateSettings({ autoRotate: checked })}
        />
      </label>

      <label className="switch-row">
        <span>Live Optical Refraction</span>
        <Switch
          checked={optics.refractionEnabled}
          onCheckedChange={(checked) => onUpdateOptics({ refractionEnabled: checked })}
        />
      </label>

      <div className="studio-actions">
        <Button variant="filled" icon={<SparkIcon />} onClick={onTriggerPulse} style={{ flex: 1 }}>
          Fire Shockwave
        </Button>
        <Button icon={<RefreshIcon />} onClick={onRequestReset}>
          Reset
        </Button>
      </div>
    </div>
  );
}
