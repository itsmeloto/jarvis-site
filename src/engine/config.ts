export type AtmosphereId = "nebula" | "aurora" | "solar" | "obsidian";
export type PresetId = "balanced" | "hyper" | "zen" | "crystal";
export type AppearanceMode = "dark" | "light";
export type SectionId = "overview" | "architecture" | "studio" | "launch";

export interface AtmosphereTheme {
  id: AtmosphereId;
  label: string;
  accent: string;
  accentLight: string;
  colorA: string;
  colorB: string;
  colorC: string;
  bgDarkTop: string;
  bgDarkBottom: string;
  bgLightTop: string;
  bgLightBottom: string;
}

export interface EngineSettings {
  atmosphere: AtmosphereId;
  preset: PresetId;
  morph: number;
  speed: number;
  dispersion: number;
  ringDensity: number;
  wireframe: boolean;
  autoRotate: boolean;
}

export interface GlassOptics {
  bend: number;
  dispersion: number;
  rimShine: number;
  refractionEnabled: boolean;
}

export const ATMOSPHERES: Record<AtmosphereId, AtmosphereTheme> = {
  nebula: {
    id: "nebula",
    label: "Nebula",
    accent: "#6d5dfc",
    accentLight: "#5848f4",
    colorA: "#7c5cff",
    colorB: "#00d4ff",
    colorC: "#ff4db8",
    bgDarkTop: "#090b1a",
    bgDarkBottom: "#140b24",
    bgLightTop: "#e6ecff",
    bgLightBottom: "#f5e8ff",
  },
  aurora: {
    id: "aurora",
    label: "Aurora",
    accent: "#00c896",
    accentLight: "#00a67c",
    colorA: "#00f0a8",
    colorB: "#00c6ff",
    colorC: "#7c6cff",
    bgDarkTop: "#061519",
    bgDarkBottom: "#091c24",
    bgLightTop: "#dcfaf3",
    bgLightBottom: "#e4f2ff",
  },
  solar: {
    id: "solar",
    label: "Solar",
    accent: "#ff6b2b",
    accentLight: "#e85417",
    colorA: "#ff7b1c",
    colorB: "#ffc83d",
    colorC: "#ff2e63",
    bgDarkTop: "#1a0b09",
    bgDarkBottom: "#240f12",
    bgLightTop: "#ffeedb",
    bgLightBottom: "#ffe4ec",
  },
  obsidian: {
    id: "obsidian",
    label: "Obsidian",
    accent: "#3b82f6",
    accentLight: "#2563eb",
    colorA: "#dbeafe",
    colorB: "#60a5fa",
    colorC: "#94a3b8",
    bgDarkTop: "#090c14",
    bgDarkBottom: "#111827",
    bgLightTop: "#e8eef7",
    bgLightBottom: "#dbe6f5",
  },
};

export const PRESETS: Record<PresetId, Omit<EngineSettings, "atmosphere" | "preset">> = {
  balanced: {
    morph: 0.34,
    speed: 1.0,
    dispersion: 1.0,
    ringDensity: 3,
    wireframe: true,
    autoRotate: true,
  },
  hyper: {
    morph: 0.72,
    speed: 2.3,
    dispersion: 1.45,
    ringDensity: 4,
    wireframe: true,
    autoRotate: true,
  },
  zen: {
    morph: 0.16,
    speed: 0.4,
    dispersion: 0.85,
    ringDensity: 2,
    wireframe: false,
    autoRotate: true,
  },
  crystal: {
    morph: 0.54,
    speed: 1.2,
    dispersion: 1.25,
    ringDensity: 4,
    wireframe: true,
    autoRotate: true,
  },
};

export const DEFAULT_ENGINE: EngineSettings = {
  atmosphere: "nebula",
  preset: "balanced",
  ...PRESETS.balanced,
};

export const DEFAULT_OPTICS: GlassOptics = {
  bend: 1.75,
  dispersion: 1.15,
  rimShine: 0.42,
  refractionEnabled: true,
};

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export const CORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uPulse;
  uniform vec2 uMouse;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;
  varying float vFresnel;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    float n1 = snoise(normal * 1.65 + vec3(uTime * 0.4, uTime * 0.26, -uTime * 0.34));
    float n2 = snoise(normal * 3.35 - vec3(uTime * 0.52) + vec3(uMouse * 0.75, 0.0));
    float wave = sin(position.y * 5.0 - uTime * 7.0) * uPulse * 0.3;

    float displacement = (n1 * 0.72 + n2 * 0.28) * (uMorph * 0.75 + uPulse * 0.32) + wave;
    vec3 displacedPosition = position + normal * displacement;

    vec4 worldPosition = modelMatrix * vec4(displacedPosition, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
    vec3 viewDir = normalize(cameraPosition - worldPosition.xyz);

    vDisplacement = displacement;
    vNormal = worldNormal;
    vWorldPos = worldPosition.xyz;
    vFresnel = pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 2.5);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uLightMode;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;
  varying float vFresnel;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 lightDir1 = normalize(vec3(4.0, 5.5, 6.0));
    vec3 lightDir2 = normalize(vec3(-5.0, -2.5, 4.5));

    float diff1 = max(dot(vNormal, lightDir1), 0.0);
    float diff2 = max(dot(vNormal, lightDir2), 0.0);

    vec3 halfVec = normalize(lightDir1 + viewDir);
    float spec = pow(max(dot(vNormal, halfVec), 0.0), 56.0);

    float band = smoothstep(-0.35, 0.45, vDisplacement + sin(vWorldPos.y * 2.1 + uTime) * 0.12);
    vec3 baseColor = mix(uColorA * mix(0.28, 0.55, uLightMode), uColorB * mix(0.68, 0.85, uLightMode), band);
    baseColor = mix(baseColor, uColorC * 0.9, clamp(vFresnel * 1.1, 0.0, 1.0));

    vec3 rimGlow = mix(uColorB, uColorC, 0.5 + 0.5 * sin(uTime * 1.4 + vWorldPos.x * 2.0)) * vFresnel * (1.3 + uPulse * 1.5);
    vec3 lighting = baseColor * (0.4 + diff1 * 0.82 + diff2 * 0.44) + vec3(1.0) * spec * 0.82 + rimGlow;

    float scan = smoothstep(0.86, 1.0, sin(vWorldPos.y * 12.0 - uTime * 10.0)) * uPulse;
    lighting += mix(uColorB, vec3(1.0), 0.5) * scan * 0.85;

    gl_FragColor = vec4(lighting, 0.98);
  }
`;

export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uDispersion;
  uniform float uPulse;

  attribute float aScale;
  attribute float aPhase;
  attribute float aMix;

  varying float vMix;
  varying float vAlpha;

  void main() {
    vec3 pos = position * uDispersion;

    float angle = uTime * 0.055 + length(pos.xz) * 0.045;
    float s = sin(angle);
    float c = cos(angle);
    pos.xz = mat2(c, -s, s, c) * pos.xz;

    pos += normalize(pos + 0.0001) * (sin(uTime * 0.85 + aPhase) * 0.24 + uPulse * 1.25);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float size = aScale * uPixelRatio * (110.0 / max(-mvPosition.z, 1.0));
    gl_PointSize = clamp(size, 1.5, 20.0);

    vMix = aMix;
    vAlpha = 0.42 + 0.45 * sin(uTime * 1.5 + aPhase);
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uLightMode;

  varying float vMix;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float glow = pow(1.0 - dist * 2.0, 2.2);
    vec3 col = vMix < 0.5
      ? mix(uColorA, uColorB, vMix * 2.0)
      : mix(uColorB, uColorC, (vMix - 0.5) * 2.0);

    float alphaScale = mix(0.95, 0.58, uLightMode);
    gl_FragColor = vec4(col, glow * vAlpha * alphaScale);
  }
`;

export const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

export const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uLightMode;
  uniform vec3 uBgTop;
  uniform vec3 uBgBottom;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec3 base = mix(uBgBottom, uBgTop, smoothstep(0.0, 1.0, uv.y));

    // Soft floating luminous aurora blobs so Glisse Liquid Glass always has rich color to refract
    vec2 p1 = vec2(0.24 + sin(uTime * 0.22) * 0.12, 0.72 + cos(uTime * 0.18) * 0.09);
    vec2 p2 = vec2(0.78 + cos(uTime * 0.19) * 0.11, 0.34 + sin(uTime * 0.24) * 0.11);
    vec2 p3 = vec2(0.52 + sin(uTime * 0.16 + 1.4) * 0.16, 0.52 + cos(uTime * 0.21) * 0.12);

    float g1 = exp(-distance(uv, p1) * 3.1);
    float g2 = exp(-distance(uv, p2) * 2.9);
    float g3 = exp(-distance(uv, p3) * 3.4);

    float strength = mix(0.42, 0.34, uLightMode) + uPulse * 0.12;
    vec3 aura = uColorA * g1 * strength + uColorB * g2 * strength + uColorC * g3 * (strength * 0.75);

    vec3 finalCol = mix(base + aura, mix(base, aura * 1.45 + vec3(0.45), 0.36), uLightMode);
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
