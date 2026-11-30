import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

/* ==========================================================================
   AETHER — Real-Time 3D Engine & Interactive Motion Controller
   ========================================================================== */

const THEMES = {
  nebula: {
    colorA: new THREE.Color("#7c5cff"),
    colorB: new THREE.Color("#00e5ff"),
    colorC: new THREE.Color("#ff3cac"),
    light1: new THREE.Color("#7c5cff"),
    light2: new THREE.Color("#00e5ff"),
    light3: new THREE.Color("#ff3cac"),
    fog: new THREE.Color("#05060b"),
  },
  aurora: {
    colorA: new THREE.Color("#00f5a0"),
    colorB: new THREE.Color("#00d9f5"),
    colorC: new THREE.Color("#7b61ff"),
    light1: new THREE.Color("#00f5a0"),
    light2: new THREE.Color("#00d9f5"),
    light3: new THREE.Color("#7b61ff"),
    fog: new THREE.Color("#04090b"),
  },
  solar: {
    colorA: new THREE.Color("#ff7b00"),
    colorB: new THREE.Color("#ffd000"),
    colorC: new THREE.Color("#ff2e63"),
    light1: new THREE.Color("#ff7b00"),
    light2: new THREE.Color("#ffd000"),
    light3: new THREE.Color("#ff2e63"),
    fog: new THREE.Color("#0b0605"),
  },
  obsidian: {
    colorA: new THREE.Color("#e2e8f0"),
    colorB: new THREE.Color("#60a5fa"),
    colorC: new THREE.Color("#94a3b8"),
    light1: new THREE.Color("#ffffff"),
    light2: new THREE.Color("#60a5fa"),
    light3: new THREE.Color("#94a3b8"),
    fog: new THREE.Color("#050609"),
  },
};

const state = {
  theme: "nebula",
  morph: 0.34,
  speed: 1.0,
  dispersion: 1.0,
  wireframe: true,
  autoRotate: true,
  pulse: 0.0,
  pulseVelocity: 0.0,
  scrollProgress: 0,
  pointer: { x: 0, y: 0, targetX: 0, targetY: 0 },
};

/* ---------- GLSL Shaders ---------- */

const CORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uPulse;
  uniform vec2 uMouse;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;
  varying float vFresnel;

  // Classic 3D Simplex Noise (Ashima Arts)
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
    float n1 = snoise(normal * 1.65 + vec3(uTime * 0.42, uTime * 0.28, -uTime * 0.35));
    float n2 = snoise(normal * 3.4 - vec3(uTime * 0.55) + vec3(uMouse * 0.8, 0.0));
    float wave = sin(position.y * 5.0 - uTime * 7.0) * uPulse * 0.32;

    float displacement = (n1 * 0.72 + n2 * 0.28) * (uMorph * 0.78 + uPulse * 0.35) + wave;
    vec3 displacedPosition = position + normal * displacement;

    vec4 worldPosition = modelMatrix * vec4(displacedPosition, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
    vec3 viewDir = normalize(cameraPosition - worldPosition.xyz);

    vDisplacement = displacement;
    vNormal = worldNormal;
    vWorldPos = worldPosition.xyz;
    vFresnel = pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 2.6);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;
  varying float vFresnel;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 lightDir1 = normalize(vec3(4.0, 5.0, 6.0));
    vec3 lightDir2 = normalize(vec3(-5.0, -3.0, 4.0));

    float diff1 = max(dot(vNormal, lightDir1), 0.0);
    float diff2 = max(dot(vNormal, lightDir2), 0.0);

    vec3 halfVec = normalize(lightDir1 + viewDir);
    float spec = pow(max(dot(vNormal, halfVec), 0.0), 48.0);

    float band = smoothstep(-0.35, 0.45, vDisplacement + sin(vWorldPos.y * 2.2 + uTime) * 0.12);
    vec3 baseColor = mix(uColorA * 0.22, uColorB * 0.62, band);
    baseColor = mix(baseColor, uColorC * 0.85, clamp(vFresnel * 1.15, 0.0, 1.0));

    // Iridescent specular + rim energy
    vec3 rimGlow = mix(uColorB, uColorC, 0.5 + 0.5 * sin(uTime * 1.5 + vWorldPos.x * 2.0)) * vFresnel * (1.35 + uPulse * 1.6);
    vec3 lighting = baseColor * (0.35 + diff1 * 0.85 + diff2 * 0.45) + vec3(1.0) * spec * 0.72 + rimGlow;

    // Subtle energy scanline during pulse
    float scan = smoothstep(0.85, 1.0, sin(vWorldPos.y * 12.0 - uTime * 10.0)) * uPulse;
    lighting += mix(uColorB, vec3(1.0), 0.5) * scan * 0.9;

    gl_FragColor = vec4(lighting, 0.96);
  }
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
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

    float angle = uTime * 0.06 + length(pos.xz) * 0.05;
    float s = sin(angle);
    float c = cos(angle);
    pos.xz = mat2(c, -s, s, c) * pos.xz;

    // Breathing + pulse burst
    pos += normalize(pos + 0.0001) * (sin(uTime * 0.9 + aPhase) * 0.25 + uPulse * 1.35);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float size = aScale * uPixelRatio * (115.0 / max(-mvPosition.z, 1.0));
    gl_PointSize = clamp(size, 1.5, 22.0);

    vMix = aMix;
    vAlpha = 0.42 + 0.48 * sin(uTime * 1.6 + aPhase);
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying float vMix;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float glow = pow(1.0 - dist * 2.0, 2.2);
    vec3 col = vMix < 0.5
      ? mix(uColorA, uColorB, vMix * 2.0)
      : mix(uColorB, uColorC, (vMix - 0.5) * 2.0);

    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

/* ---------- Helper: Toast Notification ---------- */

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ---------- Helper: Shockwave Trigger ---------- */

function triggerPulse(strength = 1.0, label = "") {
  state.pulse = Math.min(state.pulse + strength, 1.85);
  state.pulseVelocity = Math.min(state.pulseVelocity + strength * 2.2, 4.0);
  if (label) showToast(label);
}

/* ---------- 3D Engine Setup ---------- */

function initThreeScene() {
  const canvas = document.getElementById("webgl-canvas");
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("WebGL unavailable, running in graceful fallback mode.", err);
    return null;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEMES.nebula.fog.getHex(), 0.045);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.2, 8.6);

  // Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const light1 = new THREE.PointLight(THEMES.nebula.light1, 28, 30);
  light1.position.set(5, 4, 5);
  scene.add(light1);

  const light2 = new THREE.PointLight(THEMES.nebula.light2, 24, 30);
  light2.position.set(-5, -3, 5);
  scene.add(light2);

  const light3 = new THREE.PointLight(THEMES.nebula.light3, 18, 28);
  light3.position.set(0, 5, -4);
  scene.add(light3);

  // Master Hero Sculpture Group
  const rig = new THREE.Group();
  scene.add(rig);

  // 1. Liquid-Crystal Morphing Core
  const coreUniforms = {
    uTime: { value: 0 },
    uMorph: { value: state.morph },
    uPulse: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uColorA: { value: THEMES.nebula.colorA.clone() },
    uColorB: { value: THEMES.nebula.colorB.clone() },
    uColorC: { value: THEMES.nebula.colorC.clone() },
  };

  const coreGeo = new THREE.IcosahedronGeometry(1.68, 44);
  const coreMat = new THREE.ShaderMaterial({
    vertexShader: CORE_VERTEX_SHADER,
    fragmentShader: CORE_FRAGMENT_SHADER,
    uniforms: coreUniforms,
    transparent: true,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  rig.add(coreMesh);

  // 2. Geodesic Holographic Wireframe Cage
  const cageGeo = new THREE.IcosahedronGeometry(2.12, 2);
  const cageMat = new THREE.MeshBasicMaterial({
    color: THEMES.nebula.colorB.clone(),
    wireframe: true,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cageMesh = new THREE.Mesh(cageGeo, cageMat);
  rig.add(cageMesh);

  // 3. Machined Gyroscopic Orbital Rings
  const ringMat1 = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    metalness: 0.92,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    iridescence: 0.95,
    iridescenceIOR: 1.4,
    emissive: THEMES.nebula.colorA.clone(),
    emissiveIntensity: 0.22,
  });

  const ringMat2 = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 1.0,
    iridescence: 0.85,
    emissive: THEMES.nebula.colorB.clone(),
    emissiveIntensity: 0.28,
  });

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 24, 140), ringMat1);
  ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
  rig.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.022, 20, 140), ringMat2);
  ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, 0);
  rig.add(ring2);

  const ring3 = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.012, 16, 120),
    new THREE.MeshBasicMaterial({
      color: THEMES.nebula.colorC.clone(),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    })
  );
  ring3.rotation.set(Math.PI * 0.52, -Math.PI * 0.22, 0);
  rig.add(ring3);

  // Glowing orbital satellite nodes attached to ring1 & ring2
  const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const node1 = new THREE.Mesh(nodeGeo, nodeMat);
  node1.position.set(2.58, 0, 0);
  ring1.add(node1);

  const node2 = new THREE.Mesh(nodeGeo, nodeMat);
  node2.position.set(-3.05, 0, 0);
  ring2.add(node2);

  // 4. Floating Crystalline Polyhedra Satellites
  const shardsGroup = new THREE.Group();
  scene.add(shardsGroup);

  const shardGeoA = new THREE.OctahedronGeometry(0.24, 0);
  const shardGeoB = new THREE.TetrahedronGeometry(0.22, 0);
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.85,
    roughness: 0.15,
    clearcoat: 1.0,
    iridescence: 1.0,
    emissive: THEMES.nebula.colorB.clone(),
    emissiveIntensity: 0.2,
  });

  const shards = [];
  for (let i = 0; i < 14; i++) {
    const mesh = new THREE.Mesh(i % 2 === 0 ? shardGeoA : shardGeoB, shardMat);
    const radius = 4.2 + Math.random() * 4.2;
    const theta = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const y = (Math.random() - 0.5) * 6.0;
    mesh.position.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius - 1.5);
    const s = 0.55 + Math.random() * 1.1;
    mesh.scale.setScalar(s);
    mesh.userData = {
      baseY: y,
      speed: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.02,
    };
    shardsGroup.add(mesh);
    shards.push(mesh);
  }

  // 5. GPU Particle Nebula (3,200 particles)
  const particleCount = 3200;
  const positions = new Float32Array(particleCount * 3);
  const scales = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);
  const mixes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    const isSpiral = i < particleCount * 0.65;
    if (isSpiral) {
      const r = 3.0 + Math.pow(Math.random(), 0.75) * 12.0;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const twist = r * 0.42;
      const spread = (Math.random() - 0.5) * 1.6;
      positions[i3] = Math.cos(arm + twist) * r + spread;
      positions[i3 + 1] = (Math.random() - 0.5) * (3.2 + r * 0.18);
      positions[i3 + 2] = Math.sin(arm + twist) * r + spread - 2.0;
    } else {
      // Ambient deep space halo
      const r = 5.0 + Math.random() * 14.0;
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = r * Math.cos(phi) - 2.0;
    }
    scales[i] = 0.6 + Math.random() * 2.2;
    phases[i] = Math.random() * Math.PI * 2;
    mixes[i] = Math.random();
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  particleGeo.setAttribute("aMix", new THREE.BufferAttribute(mixes, 1));

  const particleUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uDispersion: { value: state.dispersion },
    uPulse: { value: 0 },
    uColorA: { value: THEMES.nebula.colorA.clone() },
    uColorB: { value: THEMES.nebula.colorB.clone() },
    uColorC: { value: THEMES.nebula.colorC.clone() },
  };

  const particleMat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    uniforms: particleUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Canvas click triggers shockwave
  canvas.addEventListener("pointerdown", () => {
    triggerPulse(1.0);
  });

  // Resize Handler
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    particleUniforms.uPixelRatio.value = pr;
  }
  window.addEventListener("resize", handleResize);

  // FPS Tracking
  const fpsEl = document.getElementById("fpsCounter");
  let frameCount = 0;
  let lastFpsUpdate = performance.now();

  const clock = new THREE.Clock();
  let elapsedSim = 0;

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const speedFactor = state.speed + state.pulseVelocity * 0.45;
    elapsedSim += delta * speedFactor;

    // Smooth pointer lerp
    state.pointer.x += (state.pointer.targetX - state.pointer.x) * 0.065;
    state.pointer.y += (state.pointer.targetY - state.pointer.y) * 0.065;

    // Decay shockwave pulse
    state.pulse *= Math.pow(0.08, delta);
    state.pulseVelocity *= Math.pow(0.12, delta);
    if (state.pulse < 0.001) state.pulse = 0;

    // Smooth theme color interpolation
    const targetTheme = THEMES[state.theme] || THEMES.nebula;
    const lerpRate = Math.min(delta * 4.5, 1);

    coreUniforms.uColorA.value.lerp(targetTheme.colorA, lerpRate);
    coreUniforms.uColorB.value.lerp(targetTheme.colorB, lerpRate);
    coreUniforms.uColorC.value.lerp(targetTheme.colorC, lerpRate);

    particleUniforms.uColorA.value.lerp(targetTheme.colorA, lerpRate);
    particleUniforms.uColorB.value.lerp(targetTheme.colorB, lerpRate);
    particleUniforms.uColorC.value.lerp(targetTheme.colorC, lerpRate);

    light1.color.lerp(targetTheme.light1, lerpRate);
    light2.color.lerp(targetTheme.light2, lerpRate);
    light3.color.lerp(targetTheme.light3, lerpRate);
    cageMat.color.lerp(targetTheme.colorB, lerpRate);
    ringMat1.emissive.lerp(targetTheme.colorA, lerpRate);
    ringMat2.emissive.lerp(targetTheme.colorB, lerpRate);
    ring3.material.color.lerp(targetTheme.colorC, lerpRate);
    shardMat.emissive.lerp(targetTheme.colorB, lerpRate);
    scene.fog.color.lerp(targetTheme.fog, lerpRate);

    // Update shader uniforms
    coreUniforms.uTime.value = elapsedSim;
    coreUniforms.uMorph.value += (state.morph - coreUniforms.uMorph.value) * 0.08;
    coreUniforms.uPulse.value = state.pulse;
    coreUniforms.uMouse.value.set(state.pointer.x, state.pointer.y);

    particleUniforms.uTime.value = elapsedSim;
    particleUniforms.uDispersion.value += (state.dispersion - particleUniforms.uDispersion.value) * 0.08;
    particleUniforms.uPulse.value = state.pulse;

    // Wireframe visibility
    cageMesh.visible = state.wireframe;

    // Responsive & Scroll-Driven Choreography
    const isNarrow = window.innerWidth < 980;
    const p = state.scrollProgress; // 0 -> 1 across page

    // X offset shifts sculpture nicely alongside text on desktop
    const baseHeroX = isNarrow ? 0 : 2.15;
    let targetRigX = baseHeroX;
    let targetRigY = isNarrow ? 0.45 : 0.1;
    let targetRigScale = isNarrow ? 0.72 : 1.0;
    let targetCamZ = isNarrow ? 10.2 : 8.5;

    if (p < 0.35) {
      const t = p / 0.35;
      targetRigX = THREE.MathUtils.lerp(baseHeroX, isNarrow ? 0 : -1.85, t);
      targetRigY = THREE.MathUtils.lerp(isNarrow ? 0.45 : 0.1, -0.15, t);
      targetCamZ = THREE.MathUtils.lerp(isNarrow ? 10.2 : 8.5, 9.2, t);
    } else if (p < 0.72) {
      const t = (p - 0.35) / 0.37;
      targetRigX = THREE.MathUtils.lerp(isNarrow ? 0 : -1.85, isNarrow ? 0 : -2.05, t);
      targetRigY = THREE.MathUtils.lerp(-0.15, 0.1, t);
      targetRigScale = THREE.MathUtils.lerp(isNarrow ? 0.72 : 1.0, isNarrow ? 0.78 : 1.08, t);
      targetCamZ = THREE.MathUtils.lerp(9.2, 7.9, t);
    } else {
      const t = (p - 0.72) / 0.28;
      targetRigX = THREE.MathUtils.lerp(isNarrow ? 0 : -2.05, 0, t);
      targetRigY = THREE.MathUtils.lerp(0.1, 0.35, t);
      targetRigScale = THREE.MathUtils.lerp(isNarrow ? 0.78 : 1.08, isNarrow ? 0.85 : 1.18, t);
      targetCamZ = THREE.MathUtils.lerp(7.9, 8.8, t);
    }

    rig.position.x += (targetRigX - rig.position.x) * 0.055;
    rig.position.y += (targetRigY + Math.sin(elapsedSim * 0.9) * 0.12 - rig.position.y) * 0.055;

    const pulseScale = targetRigScale * (1.0 + state.pulse * 0.08);
    rig.scale.lerp(new THREE.Vector3(pulseScale, pulseScale, pulseScale), 0.08);

    // Camera pointer parallax
    camera.position.x += (state.pointer.x * 0.85 - camera.position.x) * 0.05;
    camera.position.y += (-state.pointer.y * 0.55 + 0.15 - camera.position.y) * 0.05;
    camera.position.z += (targetCamZ - camera.position.z) * 0.05;
    camera.lookAt(0, 0, 0);

    // Sculpture & Rings rotation
    if (state.autoRotate) {
      coreMesh.rotation.y += delta * 0.28 * speedFactor;
      coreMesh.rotation.x += delta * 0.12 * speedFactor;

      cageMesh.rotation.y -= delta * 0.2 * speedFactor;
      cageMesh.rotation.z += delta * 0.14 * speedFactor;

      ring1.rotation.z += delta * 0.45 * speedFactor;
      ring1.rotation.x += delta * 0.12 * speedFactor;

      ring2.rotation.z -= delta * 0.35 * speedFactor;
      ring2.rotation.y += delta * 0.18 * speedFactor;

      ring3.rotation.z += delta * 0.25 * speedFactor;
    }

    // Subtle pointer tilt on entire rig
    rig.rotation.y += (state.pointer.x * 0.45 - rig.rotation.y) * 0.05;
    rig.rotation.x += (state.pointer.y * 0.32 - rig.rotation.x) * 0.05;

    // Floating crystalline shards
    for (let i = 0; i < shards.length; i++) {
      const shard = shards[i];
      const ud = shard.userData;
      shard.position.y = ud.baseY + Math.sin(elapsedSim * ud.speed + ud.phase) * 0.45;
      shard.rotation.x += ud.rotSpeed * speedFactor * 60 * delta;
      shard.rotation.y += ud.rotSpeed * 1.4 * speedFactor * 60 * delta;
    }
    shardsGroup.rotation.y = elapsedSim * 0.04;

    renderer.render(scene, camera);

    // Update FPS badge every 500ms
    frameCount++;
    const now = performance.now();
    if (now - lastFpsUpdate >= 500) {
      const fps = Math.round((frameCount * 1000) / (now - lastFpsUpdate));
      if (fpsEl) fpsEl.textContent = `${Math.min(fps, 144)} FPS`;
      frameCount = 0;
      lastFpsUpdate = now;
    }
  }

  animate();
  return { scene, camera, renderer };
}

/* ---------- UI Interactions & Micro-Physics ---------- */

function initPreloader() {
  const preloader = document.getElementById("preloader");
  const bar = document.getElementById("preloaderBar");
  const percentEl = document.getElementById("preloaderPercent");

  document.body.classList.add("is-loading");
  let progress = 0;

  const timer = setInterval(() => {
    progress += Math.random() * 22 + 12;
    if (progress >= 100) {
      progress = 100;
      clearInterval(timer);
      if (bar) bar.style.width = "100%";
      if (percentEl) percentEl.textContent = "100%";
      setTimeout(() => {
        if (preloader) preloader.classList.add("is-done");
        document.body.classList.remove("is-loading");
        document.body.classList.add("is-ready");
        triggerPulse(0.75);
      }, 240);
    } else {
      const rounded = Math.floor(progress);
      if (bar) bar.style.width = `${rounded}%`;
      if (percentEl) percentEl.textContent = `${String(rounded).padStart(2, "0")}%`;
    }
  }, 65);
}

function initPointerAndCursor() {
  const dot = document.getElementById("cursorDot");
  const ring = document.getElementById("cursorRing");
  const hudCoords = document.getElementById("hudCoords");

  const isFinePointer = window.matchMedia("(pointer: fine)").matches;
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  window.addEventListener(
    "pointermove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      state.pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      state.pointer.targetY = (e.clientY / window.innerHeight) * 2 - 1;

      if (hudCoords) {
        hudCoords.textContent = `${state.pointer.targetX.toFixed(2)}, ${(-state.pointer.targetY).toFixed(2)}`;
      }

      if (isFinePointer) {
        document.body.classList.add("has-cursor");
        if (dot) {
          dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
        }
      }
    },
    { passive: true }
  );

  if (isFinePointer && ring) {
    const interactiveSelectors = "a, button, input, label, .bento-card";
    document.querySelectorAll(interactiveSelectors).forEach((el) => {
      el.addEventListener("mouseenter", () => document.body.classList.add("cursor-hover"));
      el.addEventListener("mouseleave", () => document.body.classList.remove("cursor-hover"));
    });

    function followRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(followRing);
    }
    followRing();
  }
}

function initMagneticAndSpotlight() {
  const isFinePointer = window.matchMedia("(pointer: fine)").matches;
  if (!isFinePointer) return;

  // Magnetic elements
  document.querySelectorAll(".magnetic").forEach((el) => {
    const strength = parseFloat(el.dataset.strength || "18");
    el.addEventListener("pointermove", (e) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `translate3d(${relX * strength}px, ${relY * strength}px, 0)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transform = "";
    });
  });

  // Spotlight & 3D Perspective Tilt cards
  document.querySelectorAll(".spotlight-card").forEach((card) => {
    const hasTilt = card.classList.contains("tilt-card");
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);

      if (hasTilt) {
        const rotY = ((x / rect.width) - 0.5) * 7;
        const rotX = -((y / rect.height) - 0.5) * 7;
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-3px)`;
      }
    });

    card.addEventListener("pointerleave", () => {
      if (hasTilt) {
        card.style.transform = "";
      }
    });
  });
}

function initScrollAndObservers() {
  const navbar = document.getElementById("navbar");

  function onScroll() {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    state.scrollProgress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);

    if (navbar) {
      navbar.classList.toggle("scrolled", scrollTop > 40);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal on scroll
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  document.querySelectorAll(".reveal-on-scroll").forEach((el) => revealObserver.observe(el));

  // Animated Metric Counters
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.target || "0", 10);
        const duration = 1200;
        const start = performance.now();

        function tick(now) {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased).toLocaleString();
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        counterObserver.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );

  document.querySelectorAll(".counter").forEach((el) => counterObserver.observe(el));
}

function initThemeAndLabControls() {
  // Atmosphere switcher
  const themeButtons = document.querySelectorAll("[data-theme-select]");
  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTheme = btn.dataset.themeSelect;
      if (!THEMES[nextTheme]) return;
      state.theme = nextTheme;
      document.body.setAttribute("data-theme", nextTheme);

      themeButtons.forEach((b) => b.classList.toggle("active", b === btn));
      triggerPulse(0.65, `Atmosphere shifted to ${nextTheme.toUpperCase()}`);
    });
  });

  // Sliders & Toggles
  const morphSlider = document.getElementById("morphSlider");
  const morphValue = document.getElementById("morphValue");
  const speedSlider = document.getElementById("speedSlider");
  const speedValue = document.getElementById("speedValue");
  const particleSlider = document.getElementById("particleSlider");
  const particleValue = document.getElementById("particleValue");
  const wireframeToggle = document.getElementById("wireframeToggle");
  const autoRotateToggle = document.getElementById("autoRotateToggle");

  function syncControlsUI() {
    if (morphSlider) morphSlider.value = state.morph;
    if (morphValue) morphValue.textContent = Number(state.morph).toFixed(2);
    if (speedSlider) speedSlider.value = state.speed;
    if (speedValue) speedValue.textContent = `${Number(state.speed).toFixed(2)}x`;
    if (particleSlider) particleSlider.value = state.dispersion;
    if (particleValue) particleValue.textContent = Number(state.dispersion).toFixed(2);
    if (wireframeToggle) wireframeToggle.checked = state.wireframe;
    if (autoRotateToggle) autoRotateToggle.checked = state.autoRotate;
  }

  morphSlider?.addEventListener("input", (e) => {
    state.morph = parseFloat(e.target.value);
    if (morphValue) morphValue.textContent = state.morph.toFixed(2);
  });

  speedSlider?.addEventListener("input", (e) => {
    state.speed = parseFloat(e.target.value);
    if (speedValue) speedValue.textContent = `${state.speed.toFixed(2)}x`;
  });

  particleSlider?.addEventListener("input", (e) => {
    state.dispersion = parseFloat(e.target.value);
    if (particleValue) particleValue.textContent = state.dispersion.toFixed(2);
  });

  wireframeToggle?.addEventListener("change", (e) => {
    state.wireframe = e.target.checked;
  });

  autoRotateToggle?.addEventListener("change", (e) => {
    state.autoRotate = e.target.checked;
  });

  // Lab Presets
  const PRESETS = {
    balanced: { morph: 0.34, speed: 1.0, dispersion: 1.0, wireframe: true, autoRotate: true },
    hyper: { morph: 0.78, speed: 2.4, dispersion: 1.45, wireframe: true, autoRotate: true },
    zen: { morph: 0.16, speed: 0.35, dispersion: 0.82, wireframe: false, autoRotate: true },
    crystal: { morph: 0.56, speed: 1.25, dispersion: 1.25, wireframe: true, autoRotate: true },
  };

  const presetBtns = document.querySelectorAll("[data-preset]");
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetKey = btn.dataset.preset;
      const cfg = PRESETS[presetKey];
      if (!cfg) return;
      Object.assign(state, cfg);
      syncControlsUI();
      presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
      triggerPulse(0.7, `Loaded preset: ${btn.textContent}`);
    });
  });

  // Action Buttons
  document.getElementById("pulseHeroBtn")?.addEventListener("click", () => {
    triggerPulse(1.25, "Energy shockwave dispatched");
  });

  document.getElementById("labPulseBtn")?.addEventListener("click", () => {
    triggerPulse(1.35, "Core shockwave triggered");
  });

  document.getElementById("labResetBtn")?.addEventListener("click", () => {
    Object.assign(state, PRESETS.balanced);
    syncControlsUI();
    presetBtns.forEach((b) => b.classList.toggle("active", b.dataset.preset === "balanced"));
    triggerPulse(0.5, "Engine uniforms reset to defaults");
  });

  document.getElementById("celebrateBtn")?.addEventListener("click", () => {
    triggerPulse(1.85, "Supernova ignition — Welcome aboard!");
  });

  // Keyboard shortcut: Space triggers shockwave (when not typing)
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "BUTTON") {
      e.preventDefault();
      triggerPulse(1.2, "Shockwave pulse");
    }
  });

  syncControlsUI();
}

/* ---------- Bootstrap ---------- */

initPreloader();
initThreeScene();
initPointerAndCursor();
initMagneticAndSpotlight();
initScrollAndObservers();
initThemeAndLabControls();
