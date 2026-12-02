import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  ATMOSPHERES,
  BACKDROP_FRAGMENT_SHADER,
  BACKDROP_VERTEX_SHADER,
  CORE_FRAGMENT_SHADER,
  CORE_VERTEX_SHADER,
  PARTICLE_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
  type AppearanceMode,
  type EngineSettings,
} from "./config";

export interface TelemetryData {
  fps: number;
  pointerX: number;
  pointerY: number;
  pulseLevel: number;
}

export interface AetherCanvasProps {
  settings: EngineSettings;
  appearance: AppearanceMode;
  pulseSignal: { id: number; strength: number };
  onTelemetry: (data: TelemetryData) => void;
  onCanvasPulse: () => void;
}

export function AetherCanvas({
  settings,
  appearance,
  pulseSignal,
  onTelemetry,
  onCanvasPulse,
}: AetherCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef(settings);
  const appearanceRef = useRef(appearance);
  const telemetryCbRef = useRef(onTelemetry);
  const canvasPulseCbRef = useRef(onCanvasPulse);
  const pulseStateRef = useRef({ pulse: 0, velocity: 0 });
  const lastSignalIdRef = useRef(pulseSignal.id);

  settingsRef.current = settings;
  appearanceRef.current = appearance;
  telemetryCbRef.current = onTelemetry;
  canvasPulseCbRef.current = onCanvasPulse;

  useEffect(() => {
    if (pulseSignal.id !== lastSignalIdRef.current) {
      lastSignalIdRef.current = pulseSignal.id;
      pulseStateRef.current.pulse = Math.min(pulseStateRef.current.pulse + pulseSignal.strength, 1.85);
      pulseStateRef.current.velocity = Math.min(pulseStateRef.current.velocity + pulseSignal.strength * 2.1, 4.0);
    }
  }, [pulseSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const getPixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(getPixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.15, 8.6);

    const initialTheme = ATMOSPHERES[settingsRef.current.atmosphere];

    // Full-bleed atmospheric aurora backdrop shader (ensures vibrant Liquid Glass refraction everywhere)
    const backdropUniforms = {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uLightMode: { value: appearanceRef.current === "light" ? 1.0 : 0.0 },
      uBgTop: { value: new THREE.Color(initialTheme.bgDarkTop) },
      uBgBottom: { value: new THREE.Color(initialTheme.bgDarkBottom) },
      uColorA: { value: new THREE.Color(initialTheme.colorA) },
      uColorB: { value: new THREE.Color(initialTheme.colorB) },
      uColorC: { value: new THREE.Color(initialTheme.colorC) },
    };

    const backdropMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: BACKDROP_VERTEX_SHADER,
        fragmentShader: BACKDROP_FRAGMENT_SHADER,
        uniforms: backdropUniforms,
        depthTest: false,
        depthWrite: false,
      }),
    );
    backdropMesh.frustumCulled = false;
    backdropMesh.renderOrder = -10;
    scene.add(backdropMesh);

    // Scene Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    const light1 = new THREE.PointLight(new THREE.Color(initialTheme.colorA), 28, 30);
    light1.position.set(5, 4, 5);
    scene.add(light1);

    const light2 = new THREE.PointLight(new THREE.Color(initialTheme.colorB), 24, 30);
    light2.position.set(-5, -3, 5);
    scene.add(light2);

    const light3 = new THREE.PointLight(new THREE.Color(initialTheme.colorC), 18, 28);
    light3.position.set(0, 5, -4);
    scene.add(light3);

    // Master Hero Sculpture Rig
    const rig = new THREE.Group();
    scene.add(rig);

    // 1. Liquid-Crystal Morphing Core
    const coreUniforms = {
      uTime: { value: 0 },
      uMorph: { value: settingsRef.current.morph },
      uPulse: { value: 0 },
      uLightMode: { value: appearanceRef.current === "light" ? 1.0 : 0.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: new THREE.Color(initialTheme.colorA) },
      uColorB: { value: new THREE.Color(initialTheme.colorB) },
      uColorC: { value: new THREE.Color(initialTheme.colorC) },
    };

    const coreGeo = new THREE.IcosahedronGeometry(1.66, 44);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX_SHADER,
      fragmentShader: CORE_FRAGMENT_SHADER,
      uniforms: coreUniforms,
      transparent: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rig.add(coreMesh);

    // 2. Geodesic Holographic Wireframe Cage
    const cageGeo = new THREE.IcosahedronGeometry(2.1, 2);
    const cageMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialTheme.colorB),
      wireframe: true,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rig.add(cageMesh);

    // 3. Machined Gyroscopic Orbital Rings (up to 4 rings controlled by Stepper)
    const ringMat1 = new THREE.MeshPhysicalMaterial({
      color: 0xe2ecff,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.95,
      iridescenceIOR: 1.4,
      emissive: new THREE.Color(initialTheme.colorA),
      emissiveIntensity: 0.24,
    });

    const ringMat2 = new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      metalness: 0.9,
      roughness: 0.16,
      clearcoat: 1.0,
      iridescence: 0.85,
      emissive: new THREE.Color(initialTheme.colorB),
      emissiveIntensity: 0.28,
    });

    const ringMat3 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialTheme.colorC),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
    });

    const ringMat4 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialTheme.colorB),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.56, 0.032, 24, 140), ringMat1);
    ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
    rig.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.022, 20, 140), ringMat2);
    ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, 0);
    rig.add(ring2);

    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(3.46, 0.012, 16, 120), ringMat3);
    ring3.rotation.set(Math.PI * 0.52, -Math.PI * 0.22, 0);
    rig.add(ring3);

    const ring4 = new THREE.Mesh(new THREE.TorusGeometry(3.88, 0.01, 16, 120), ringMat4);
    ring4.rotation.set(-Math.PI * 0.45, Math.PI * 0.3, 0);
    rig.add(ring4);

    const orbitalRings = [ring1, ring2, ring3, ring4];

    const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const node1 = new THREE.Mesh(nodeGeo, nodeMat);
    node1.position.set(2.56, 0, 0);
    ring1.add(node1);

    const node2 = new THREE.Mesh(nodeGeo, nodeMat);
    node2.position.set(-3.04, 0, 0);
    ring2.add(node2);

    // 4. Floating Crystalline Polyhedra Satellites
    const shardsGroup = new THREE.Group();
    scene.add(shardsGroup);

    const shardGeoA = new THREE.OctahedronGeometry(0.24, 0);
    const shardGeoB = new THREE.TetrahedronGeometry(0.22, 0);
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.14,
      clearcoat: 1.0,
      iridescence: 1.0,
      emissive: new THREE.Color(initialTheme.colorB),
      emissiveIntensity: 0.22,
    });

    interface ShardData {
      mesh: THREE.Mesh;
      baseY: number;
      speed: number;
      phase: number;
      rotSpeed: number;
    }

    const shards: ShardData[] = [];
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(i % 2 === 0 ? shardGeoA : shardGeoB, shardMat);
      const radius = 4.2 + Math.random() * 4.2;
      const theta = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const y = (Math.random() - 0.5) * 6.0;
      mesh.position.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius - 1.5);
      mesh.scale.setScalar(0.55 + Math.random() * 1.05);
      shardsGroup.add(mesh);
      shards.push({
        mesh,
        baseY: y,
        speed: 0.4 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.02,
      });
    }

    // 5. GPU Particle Nebula (3,200 particles)
    const particleCount = 3200;
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const mixes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      if (i < particleCount * 0.65) {
        const r = 3.0 + Math.pow(Math.random(), 0.75) * 12.0;
        const arm = (i % 3) * ((Math.PI * 2) / 3);
        const twist = r * 0.42;
        const spread = (Math.random() - 0.5) * 1.6;
        positions[i3] = Math.cos(arm + twist) * r + spread;
        positions[i3 + 1] = (Math.random() - 0.5) * (3.2 + r * 0.18);
        positions[i3 + 2] = Math.sin(arm + twist) * r + spread - 2.0;
      } else {
        const r = 5.0 + Math.random() * 14.0;
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        positions[i3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i3 + 2] = r * Math.cos(phi) - 2.0;
      }
      scales[i] = 0.6 + Math.random() * 2.1;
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
      uPixelRatio: { value: getPixelRatio() },
      uDispersion: { value: settingsRef.current.dispersion },
      uPulse: { value: 0 },
      uLightMode: { value: appearanceRef.current === "light" ? 1.0 : 0.0 },
      uColorA: { value: new THREE.Color(initialTheme.colorA) },
      uColorB: { value: new THREE.Color(initialTheme.colorB) },
      uColorC: { value: new THREE.Color(initialTheme.colorC) },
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

    // Reusable target Color objects (no per-frame GC churn)
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();
    const tmpColorC = new THREE.Color();
    const tmpBgTop = new THREE.Color();
    const tmpBgBottom = new THREE.Color();
    const targetScaleVec = new THREE.Vector3(1, 1, 1);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let scrollProgress = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scrollProgress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pr = getPixelRatio();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      particleUniforms.uPixelRatio.value = pr;
    };

    const handleCanvasPointerDown = (e: PointerEvent) => {
      if (e.button === 0) {
        pulseStateRef.current.pulse = Math.min(pulseStateRef.current.pulse + 1.0, 1.85);
        pulseStateRef.current.velocity = Math.min(pulseStateRef.current.velocity + 2.0, 4.0);
        canvasPulseCbRef.current();
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    canvas.addEventListener("pointerdown", handleCanvasPointerDown);
    handleScroll();

    const clock = new THREE.Clock();
    let elapsedSim = 0;
    let frameCount = 0;
    let lastTelemetryPush = performance.now();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      const cur = settingsRef.current;
      const isLight = appearanceRef.current === "light";
      const targetLightMode = isLight ? 1.0 : 0.0;

      const speedFactor = cur.speed + pulseStateRef.current.velocity * 0.45;
      elapsedSim += delta * speedFactor;

      pointer.x += (pointer.targetX - pointer.x) * 0.065;
      pointer.y += (pointer.targetY - pointer.y) * 0.065;

      pulseStateRef.current.pulse *= Math.pow(0.08, delta);
      pulseStateRef.current.velocity *= Math.pow(0.12, delta);
      if (pulseStateRef.current.pulse < 0.001) pulseStateRef.current.pulse = 0;

      const theme = ATMOSPHERES[cur.atmosphere];
      const lerpRate = Math.min(delta * 4.5, 1);

      tmpColorA.set(theme.colorA);
      tmpColorB.set(theme.colorB);
      tmpColorC.set(theme.colorC);
      tmpBgTop.set(isLight ? theme.bgLightTop : theme.bgDarkTop);
      tmpBgBottom.set(isLight ? theme.bgLightBottom : theme.bgDarkBottom);

      backdropUniforms.uTime.value = elapsedSim;
      backdropUniforms.uPulse.value = pulseStateRef.current.pulse;
      backdropUniforms.uLightMode.value += (targetLightMode - backdropUniforms.uLightMode.value) * lerpRate;
      backdropUniforms.uBgTop.value.lerp(tmpBgTop, lerpRate);
      backdropUniforms.uBgBottom.value.lerp(tmpBgBottom, lerpRate);
      backdropUniforms.uColorA.value.lerp(tmpColorA, lerpRate);
      backdropUniforms.uColorB.value.lerp(tmpColorB, lerpRate);
      backdropUniforms.uColorC.value.lerp(tmpColorC, lerpRate);

      coreUniforms.uTime.value = elapsedSim;
      coreUniforms.uMorph.value += (cur.morph - coreUniforms.uMorph.value) * 0.08;
      coreUniforms.uPulse.value = pulseStateRef.current.pulse;
      coreUniforms.uLightMode.value = backdropUniforms.uLightMode.value;
      coreUniforms.uMouse.value.set(pointer.x, pointer.y);
      coreUniforms.uColorA.value.lerp(tmpColorA, lerpRate);
      coreUniforms.uColorB.value.lerp(tmpColorB, lerpRate);
      coreUniforms.uColorC.value.lerp(tmpColorC, lerpRate);

      particleUniforms.uTime.value = elapsedSim;
      particleUniforms.uDispersion.value += (cur.dispersion - particleUniforms.uDispersion.value) * 0.08;
      particleUniforms.uPulse.value = pulseStateRef.current.pulse;
      particleUniforms.uLightMode.value = backdropUniforms.uLightMode.value;
      particleUniforms.uColorA.value.lerp(tmpColorA, lerpRate);
      particleUniforms.uColorB.value.lerp(tmpColorB, lerpRate);
      particleUniforms.uColorC.value.lerp(tmpColorC, lerpRate);

      light1.color.lerp(tmpColorA, lerpRate);
      light2.color.lerp(tmpColorB, lerpRate);
      light3.color.lerp(tmpColorC, lerpRate);
      cageMat.color.lerp(tmpColorB, lerpRate);
      ringMat1.emissive.lerp(tmpColorA, lerpRate);
      ringMat2.emissive.lerp(tmpColorB, lerpRate);
      ringMat3.color.lerp(tmpColorC, lerpRate);
      ringMat4.color.lerp(tmpColorB, lerpRate);
      shardMat.emissive.lerp(tmpColorB, lerpRate);

      cageMesh.visible = cur.wireframe;
      for (let i = 0; i < orbitalRings.length; i++) {
        orbitalRings[i].visible = i < cur.ringDensity;
      }

      // Scroll-driven camera & sculpture choreography
      const isNarrow = window.innerWidth < 960;
      const baseHeroX = isNarrow ? 0 : 2.15;
      let targetRigX = baseHeroX;
      let targetRigY = isNarrow ? 0.55 : 0.08;
      let targetRigScale = isNarrow ? 0.72 : 1.0;
      let targetCamZ = isNarrow ? 10.4 : 8.5;

      if (scrollProgress < 0.35) {
        const t = scrollProgress / 0.35;
        targetRigX = THREE.MathUtils.lerp(baseHeroX, isNarrow ? 0 : -1.8, t);
        targetRigY = THREE.MathUtils.lerp(isNarrow ? 0.55 : 0.08, -0.1, t);
        targetCamZ = THREE.MathUtils.lerp(isNarrow ? 10.4 : 8.5, 9.1, t);
      } else if (scrollProgress < 0.72) {
        const t = (scrollProgress - 0.35) / 0.37;
        targetRigX = THREE.MathUtils.lerp(isNarrow ? 0 : -1.8, isNarrow ? 0 : -2.0, t);
        targetRigY = THREE.MathUtils.lerp(-0.1, 0.08, t);
        targetRigScale = THREE.MathUtils.lerp(isNarrow ? 0.72 : 1.0, isNarrow ? 0.78 : 1.08, t);
        targetCamZ = THREE.MathUtils.lerp(9.1, 7.8, t);
      } else {
        const t = (scrollProgress - 0.72) / 0.28;
        targetRigX = THREE.MathUtils.lerp(isNarrow ? 0 : -2.0, 0, t);
        targetRigY = THREE.MathUtils.lerp(0.08, 0.25, t);
        targetRigScale = THREE.MathUtils.lerp(isNarrow ? 0.78 : 1.08, isNarrow ? 0.85 : 1.15, t);
        targetCamZ = THREE.MathUtils.lerp(7.8, 8.7, t);
      }

      rig.position.x += (targetRigX - rig.position.x) * 0.055;
      rig.position.y += (targetRigY + Math.sin(elapsedSim * 0.9) * 0.12 - rig.position.y) * 0.055;

      const pulseScale = targetRigScale * (1.0 + pulseStateRef.current.pulse * 0.08);
      targetScaleVec.set(pulseScale, pulseScale, pulseScale);
      rig.scale.lerp(targetScaleVec, 0.08);

      camera.position.x += (pointer.x * 0.82 - camera.position.x) * 0.05;
      camera.position.y += (-pointer.y * 0.52 + 0.12 - camera.position.y) * 0.05;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0, 0);

      if (cur.autoRotate) {
        coreMesh.rotation.y += delta * 0.28 * speedFactor;
        coreMesh.rotation.x += delta * 0.12 * speedFactor;
        cageMesh.rotation.y -= delta * 0.2 * speedFactor;
        cageMesh.rotation.z += delta * 0.14 * speedFactor;
        ring1.rotation.z += delta * 0.45 * speedFactor;
        ring1.rotation.x += delta * 0.12 * speedFactor;
        ring2.rotation.z -= delta * 0.35 * speedFactor;
        ring2.rotation.y += delta * 0.18 * speedFactor;
        ring3.rotation.z += delta * 0.25 * speedFactor;
        ring4.rotation.z -= delta * 0.18 * speedFactor;
      }

      rig.rotation.y += (pointer.x * 0.42 - rig.rotation.y) * 0.05;
      rig.rotation.x += (pointer.y * 0.3 - rig.rotation.x) * 0.05;

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        s.mesh.position.y = s.baseY + Math.sin(elapsedSim * s.speed + s.phase) * 0.42;
        s.mesh.rotation.x += s.rotSpeed * speedFactor * 60 * delta;
        s.mesh.rotation.y += s.rotSpeed * 1.4 * speedFactor * 60 * delta;
      }
      shardsGroup.rotation.y = elapsedSim * 0.04;

      renderer.render(scene, camera);

      frameCount++;
      const now = performance.now();
      if (now - lastTelemetryPush >= 260) {
        const fps = Math.min(Math.round((frameCount * 1000) / (now - lastTelemetryPush)), 144);
        telemetryCbRef.current({
          fps,
          pointerX: pointer.targetX,
          pointerY: -pointer.targetY,
          pulseLevel: Math.min(pulseStateRef.current.pulse / 1.85, 1),
        });
        frameCount = 0;
        lastTelemetryPush = now;
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("pointerdown", handleCanvasPointerDown);

      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      ring1.geometry.dispose();
      ring2.geometry.dispose();
      ring3.geometry.dispose();
      ring4.geometry.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      ringMat3.dispose();
      ringMat4.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      shardGeoA.dispose();
      shardGeoB.dispose();
      shardMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      backdropMesh.geometry.dispose();
      (backdropMesh.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="webgl-canvas"
      className="aether-canvas"
      data-glisse-backdrop=""
      aria-hidden="true"
    />
  );
}
