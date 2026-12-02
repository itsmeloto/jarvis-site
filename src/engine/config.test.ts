import { describe, expect, it } from "vitest";
import {
  ATMOSPHERES,
  CORE_FRAGMENT_SHADER,
  CORE_VERTEX_SHADER,
  DEFAULT_ENGINE,
  DEFAULT_OPTICS,
  PRESETS,
  clampNumber,
} from "./config";

describe("AETHER engine configuration", () => {
  it("defines all four atmospheres with valid hex colors", () => {
    const hexPattern = /^#[0-9a-f]{6}$/i;
    const keys = Object.keys(ATMOSPHERES) as Array<keyof typeof ATMOSPHERES>;
    expect(keys).toEqual(["nebula", "aurora", "solar", "obsidian"]);

    for (const key of keys) {
      const theme = ATMOSPHERES[key];
      expect(theme.accent).toMatch(hexPattern);
      expect(theme.colorA).toMatch(hexPattern);
      expect(theme.colorB).toMatch(hexPattern);
      expect(theme.colorC).toMatch(hexPattern);
    }
  });

  it("keeps all presets within valid uniform bounds", () => {
    for (const preset of Object.values(PRESETS)) {
      expect(preset.morph).toBeGreaterThanOrEqual(0);
      expect(preset.morph).toBeLessThanOrEqual(1);
      expect(preset.speed).toBeGreaterThanOrEqual(0.1);
      expect(preset.speed).toBeLessThanOrEqual(3);
      expect(preset.dispersion).toBeGreaterThanOrEqual(0.5);
      expect(preset.dispersion).toBeLessThanOrEqual(1.8);
      expect(preset.ringDensity).toBeGreaterThanOrEqual(1);
      expect(preset.ringDensity).toBeLessThanOrEqual(4);
    }
  });

  it("initializes defaults and clamps numeric ranges safely", () => {
    expect(DEFAULT_ENGINE.atmosphere).toBe("nebula");
    expect(DEFAULT_OPTICS.refractionEnabled).toBe(true);
    expect(clampNumber(5, 0, 1)).toBe(1);
    expect(clampNumber(-2, 0, 1)).toBe(0);
    expect(clampNumber(0.42, 0, 1)).toBe(0.42);
  });

  it("includes required GLSL uniforms in core shaders", () => {
    expect(CORE_VERTEX_SHADER).toContain("uniform float uMorph;");
    expect(CORE_VERTEX_SHADER).toContain("uniform float uPulse;");
    expect(CORE_FRAGMENT_SHADER).toContain("uniform vec3 uColorA;");
    expect(CORE_FRAGMENT_SHADER).toContain("uniform float uLightMode;");
  });
});
