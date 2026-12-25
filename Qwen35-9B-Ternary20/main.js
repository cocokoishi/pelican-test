import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("#world");
const sceneShell = document.querySelector(".scene-shell");
const loadingNote = document.querySelector("#loading-note");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const toast = document.querySelector("#toast");
const rideButton = document.querySelector("#ride");
const rideLabel = document.querySelector(".ride-label");
const speedSlider = document.querySelector("#speed");
const speedReadout = document.querySelector("#speed-readout");
const windReadout = document.querySelector("#wind-readout");
const tideButton = document.querySelector("#tide");
const driftButton = document.querySelector("#drift");
const saveViewButton = document.querySelector("#save-view");
const resetViewButton = document.querySelector("#reset-view");
const fullscreenButton = document.querySelector("#fullscreen-view");
const letterDialog = document.querySelector("#letter-dialog");
const openLetterButton = document.querySelector("#open-letter");
const closeLetterButton = document.querySelector("#close-letter");
const mailProgress = document.querySelector("#mail-progress");
const mailProgressLabel = document.querySelector("#mail-progress-label");
const mailProgressMeter = document.querySelector("#mail-progress-meter");
const routeStop = document.querySelector("#route-stop");

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 180);
camera.position.set(4.4, 5.8, 16.2);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
} catch (error) {
  window.markSceneUnavailable?.("THIS HARBOR NEEDS WEBGL");
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.target.set(1.5, 2.25, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.045;
controls.enablePan = false;
controls.minDistance = 8;
controls.maxDistance = 29;
controls.minPolarAngle = 0.55;
controls.maxPolarAngle = 1.43;
controls.update();

const clock = new THREE.Clock();
const worldX = 1.5;
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = motionPreference.matches;
let riding = !reducedMotion;
let rideSpeed = 0.38;
let pedalPhase = 0.38;
let boardwalkDrift = 0;
let activeMood = 0;
let toastTimer = 0;
let elapsed = 0;
let mobileLayout = null;
let autoDrift = false;
let lastProgressBucket = -1;
let deliveryProgress = 0.19;
const deliveryLegs = [
  { label: "Outer harbor", phrase: "leaving the outer harbor" },
  { label: "Open water", phrase: "crossing open water" },
  { label: "Cloud bank", phrase: "passing the cloud bank" },
  { label: "Lighthouse reach", phrase: "near the lighthouse" },
  { label: "Home stretch", phrase: "on the home stretch" },
];
let randomState = 0x5ea1e;
let animationFrameId = null;
let contextRecoveryTimer = 0;
let sceneHasRendered = false;

canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  window.clearTimeout(contextRecoveryTimer);
  window.markSceneUnavailable?.("THE HARBOR LOST ITS WAY — RECONNECTING");
  contextRecoveryTimer = window.setTimeout(() => {
    window.markSceneUnavailable?.("THE HARBOR COULD NOT RECONNECT — TRY RELOADING");
  }, 10000);
});
canvas.addEventListener("webglcontextrestored", () => {
  window.clearTimeout(contextRecoveryTimer);
  contextRecoveryTimer = 0;
  window.markSceneAvailable?.();
  showToast("THE HARBOR IS BACK IN MOTION");
});

function random() {
  randomState = (1664525 * randomState + 1013904223) >>> 0;
  return randomState / 4294967296;
}

const palette = [
  { id: "honey-hour", name: "HONEY HOUR", chrome: "#efb38b", top: "#526274", middle: "#e39a78", horizon: "#ffe0a7", fog: "#df9a7a", key: "#ffd09b", fill: "#7ad5c4", water: "#277d78", sun: "#fff0c0", sunDirection: [-0.17, -0.12, -0.98], sunPosition: [3.5, 6.1, -22] },
  { id: "rose-dusk", name: "ROSE DUSK", chrome: "#bb7089", top: "#3b4267", middle: "#bb7089", horizon: "#f6b48c", fog: "#b57880", key: "#ffb184", fill: "#8ccdc0", water: "#285f70", sun: "#ffd7bd", sunDirection: [0.28, -0.14, -0.95], sunPosition: [7, 5.3, -23] },
  { id: "blue-hour", name: "BLUE HOUR", chrome: "#3c8090", top: "#1a3152", middle: "#3c8090", horizon: "#f1a774", fog: "#54868d", key: "#a7c8ff", fill: "#6be2d6", water: "#194e68", sun: "#ffd7a1", sunDirection: [-0.42, -0.03, -0.91], sunPosition: [-6, 5.8, -21] },
  { id: "moonpost", name: "MOONPOST", chrome: "#6f9cb9", top: "#172b45", middle: "#385875", horizon: "#d8a28f", fog: "#425f72", key: "#c5ddf1", fill: "#7dc6cf", water: "#234e6a", sun: "#fff0c9", sunDirection: [0.14, 0.22, -0.97], sunPosition: [3.2, 5.3, -22] },
];

function color(value) {
  return new THREE.Color(value);
}

function standard(value, roughness = 0.76, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color: value, roughness, metalness });
}

function addMesh(parent, geometry, material, position, scale) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function link(parent, start, end, radius, material, radialSegments = 9) {
  const a = start.isVector3 ? start : new THREE.Vector3(start[0], start[1], start[2]);
  const b = end.isVector3 ? end : new THREE.Vector3(end[0], end[1], end[2]);
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, radialSegments, 1), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  mesh.scale.y = direction.length();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function shapeMesh(parent, drawShape, material, depth = 0.06, bevel = 0.025) {
  const shape = new THREE.Shape();
  drawShape(shape);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth * 0.5);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

const skyUniforms = {
  uTop: { value: color(palette[0].top) },
  uMiddle: { value: color(palette[0].middle) },
  uHorizon: { value: color(palette[0].horizon) },
  uSunColor: { value: color(palette[0].sun) },
  uSunIntensity: { value: 1 },
  uSunDirection: { value: new THREE.Vector3(...palette[0].sunDirection).normalize() },
};
const moodTargets = palette.map((mood) => ({
  top: color(mood.top),
  middle: color(mood.middle),
  horizon: color(mood.horizon),
  fog: color(mood.fog),
  key: color(mood.key),
  fill: color(mood.fill),
  water: color(mood.water),
  sun: color(mood.sun),
  sunIntensity: mood.id === "moonpost" ? 0 : 1,
  sunDirection: new THREE.Vector3(...mood.sunDirection).normalize(),
  sunPosition: new THREE.Vector3(...mood.sunPosition),
}));
let moodTarget = moodTargets[0];

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(90, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMiddle;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      uniform vec3 uSunDirection;
      varying vec3 vDirection;
      void main() {
        float h = clamp(vDirection.y * 0.78 + 0.48, 0.0, 1.0);
        vec3 lower = mix(uHorizon, uMiddle, smoothstep(0.02, 0.53, h));
        vec3 skyColor = mix(lower, uTop, smoothstep(0.46, 1.0, h));
        float sunDot = dot(normalize(vDirection), normalize(uSunDirection));
        float corona = pow(max(sunDot, 0.0), 13.0) * 0.24 * uSunIntensity;
        float disc = smoothstep(0.9973, 0.9992, sunDot) * uSunIntensity;
        skyColor = mix(skyColor, uSunColor, clamp(corona + disc, 0.0, 0.96));
        gl_FragColor = vec4(skyColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }),
);
scene.add(sky);

const glowCanvas = document.createElement("canvas");
glowCanvas.width = 256;
glowCanvas.height = 256;
const glowContext = glowCanvas.getContext("2d");
const glowGradient = glowContext.createRadialGradient(128, 128, 13, 128, 128, 128);
glowGradient.addColorStop(0, "rgba(255, 239, 196, 0.62)");
glowGradient.addColorStop(0.25, "rgba(255, 218, 164, 0.25)");
glowGradient.addColorStop(0.58, "rgba(255, 185, 145, 0.08)");
glowGradient.addColorStop(1, "rgba(255, 185, 145, 0)");
glowContext.fillStyle = glowGradient;
glowContext.fillRect(0, 0, 256, 256);
const glowTexture = new THREE.CanvasTexture(glowCanvas);
glowTexture.colorSpace = THREE.SRGBColorSpace;
const sunVisual = new THREE.Group();
sunVisual.position.set(...palette[0].sunPosition);
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture,
  color: palette[0].sun,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
  toneMapped: false,
}));
sunGlow.scale.set(10, 10, 1);
sunVisual.add(sunGlow);
const sunDisk = new THREE.Mesh(
  new THREE.SphereGeometry(1.2, 32, 24),
  new THREE.MeshBasicMaterial({ color: palette[0].sun, toneMapped: false }),
);
sunVisual.add(sunDisk);
const moonShape = new THREE.Shape();
moonShape.moveTo(0, 1.2);
moonShape.absarc(0, 0, 1.2, Math.PI / 2, -Math.PI / 2, true);
moonShape.quadraticCurveTo(0.64, 0, 0, 1.2);
const moonCrescent = new THREE.Mesh(
  new THREE.ShapeGeometry(moonShape, 32),
  new THREE.MeshBasicMaterial({ color: "#fff0c9", side: THREE.DoubleSide, toneMapped: false }),
);
moonCrescent.position.x = -0.6;
const moonVisual = new THREE.Group();
moonVisual.position.copy(sunVisual.position);
moonVisual.visible = false;
moonVisual.add(moonCrescent);
const sunHaloRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.55, 0.025, 8, 80),
  new THREE.MeshBasicMaterial({ color: "#fff0c8", transparent: true, opacity: 0.36, toneMapped: false }),
);
sunVisual.add(sunHaloRing);
scene.add(sunVisual);
scene.add(moonVisual);

scene.fog = new THREE.FogExp2(palette[0].fog, 0.0115);
scene.add(new THREE.HemisphereLight("#fff0d6", "#22565c", 2.1));
const keyLight = new THREE.DirectionalLight(palette[0].key, 3.3);
keyLight.position.set(-6, 12, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1536, 1536);
keyLight.shadow.camera.left = -19;
keyLight.shadow.camera.right = 19;
keyLight.shadow.camera.top = 15;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.00035;
keyLight.shadow.normalBias = 0.035;
keyLight.shadow.radius = 5;
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(palette[0].fill, 1.15);
fillLight.position.set(7, 5, 5);
scene.add(fillLight);
const rimLight = new THREE.PointLight("#f38d67", 85, 28, 2);
rimLight.position.set(0.5, 6.1, -2.5);
scene.add(rimLight);

const waterGeometry = new THREE.PlaneGeometry(120, 88, 62, 44);
waterGeometry.rotateX(-Math.PI / 2);
const waterPosition = waterGeometry.attributes.position;
const waterBase = Float32Array.from(waterPosition.array);
let waterFrame = 0;
const waterMaterial = new THREE.MeshStandardMaterial({ color: palette[0].water, roughness: 0.31, metalness: 0.12, side: THREE.DoubleSide });
const water = addMesh(scene, waterGeometry, waterMaterial, [0, -1.85, -4]);
water.receiveShadow = true;
const rippleRaycaster = new THREE.Raycaster();
const ripplePointer = new THREE.Vector2();
const rippleGeometry = new THREE.TorusGeometry(0.22, 0.04, 8, 48);
const ripples = [];
let pointerPress = null;

function addWaterRipple(point, clientX, clientY) {
  const ring = new THREE.Mesh(
    rippleGeometry,
    new THREE.MeshBasicMaterial({
      color: "#fff4d0",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ring.position.copy(point);
  ring.position.y += 0.018;
  ring.rotation.x = -Math.PI / 2;
  ring.userData.age = 0;
  scene.add(ring);
  ripples.push(ring);
  const screenRipple = document.createElement("span");
  screenRipple.className = "screen-ripple";
  screenRipple.style.left = clientX + "px";
  screenRipple.style.top = clientY + "px";
  screenRipple.addEventListener("animationend", () => screenRipple.remove(), { once: true });
  sceneShell.append(screenRipple);
  if (ripples.length > 8) {
    const oldest = ripples.shift();
    scene.remove(oldest);
    oldest.material.dispose();
  }
  showToast("THE SEA ANSWERED");
}

function sendGuidedRipple() {
  const bounds = canvas.getBoundingClientRect();
  const clientX = bounds.left + bounds.width * 0.2;
  const clientY = bounds.top + bounds.height * 0.78;
  ripplePointer.set(2 * 0.2 - 1, 1 - 2 * 0.78);
  rippleRaycaster.setFromCamera(ripplePointer, camera);
  const firstHit = rippleRaycaster.intersectObjects(scene.children, true)[0];
  if (firstHit && firstHit.object === water) addWaterRipple(firstHit.point, clientX, clientY);
  else showToast("AIM FOR OPEN WATER");
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  pointerPress = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
canvas.addEventListener("pointerup", (event) => {
  if (!pointerPress || pointerPress.id !== event.pointerId) return;
  const movement = Math.hypot(event.clientX - pointerPress.x, event.clientY - pointerPress.y);
  pointerPress = null;
  if (movement > 7) return;
  const bounds = canvas.getBoundingClientRect();
  ripplePointer.set(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  );
  rippleRaycaster.setFromCamera(ripplePointer, camera);
  const letterHit = rippleRaycaster.intersectObject(courierEnvelope, true)[0];
  const waterHit = rippleRaycaster.intersectObject(water, false)[0];
  if (letterHit && (!waterHit || letterHit.distance < waterHit.distance)) {
    openLetter();
    return;
  }
  const firstHit = rippleRaycaster.intersectObjects(scene.children, true)[0];
  if (!firstHit) return;
  if (firstHit.object === water) addWaterRipple(firstHit.point, event.clientX, event.clientY);
});
canvas.addEventListener("pointermove", (event) => {
  if (pointerPress || event.pointerType === "touch") return;
  const bounds = canvas.getBoundingClientRect();
  ripplePointer.set(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  );
  rippleRaycaster.setFromCamera(ripplePointer, camera);
  const letterHit = rippleRaycaster.intersectObject(courierEnvelope, true)[0];
  const waterHit = rippleRaycaster.intersectObject(water, false)[0];
  canvas.style.cursor = letterHit && (!waterHit || letterHit.distance < waterHit.distance) ? "pointer" : "";
});
canvas.addEventListener("pointercancel", () => {
  pointerPress = null;
  canvas.style.cursor = "";
});

const reflectionMaterial = new THREE.MeshBasicMaterial({
  color: "#ffd99b", transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending,
});
const reflections = new THREE.Group();
for (let i = 0; i < 25; i += 1) {
  const width = 0.2 + random() * 1.2;
  const shard = addMesh(
    reflections,
    new THREE.PlaneGeometry(width, 0.035 + random() * 0.04),
    reflectionMaterial.clone(),
    [-9 + random() * 15, -1.79 + random() * 0.025, -8 + random() * 6],
  );
  shard.rotation.x = -Math.PI / 2;
  shard.material.opacity = 0.06 + random() * 0.15;
  reflections.add(shard);
}
scene.add(reflections);

const deckMaterials = [standard("#b97851", 0.82), standard("#ce8a5b", 0.78), standard("#a96549", 0.84), standard("#d49360", 0.78)];
const boardwalk = new THREE.Group();
const plankGeometry = new THREE.BoxGeometry(0.72, 0.14, 3.6);
const deckBatches = deckMaterials.map((material) => new THREE.InstancedMesh(plankGeometry, material, 9));
const nailBatch = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.055, 0.018, 0.14),
  standard("#edbd79", 0.42, 0.35),
  9,
);
const planks = [];
const plankTransform = new THREE.Object3D();
const nailTransform = new THREE.Object3D();
for (let i = 0; i < 36; i += 1) {
  const baseX = -14.5 + i * 0.83;
  const batch = deckBatches[i % deckBatches.length];
  const instanceIndex = Math.floor(i / deckBatches.length);
  plankTransform.position.set(baseX, 0.025, 0);
  plankTransform.updateMatrix();
  batch.setMatrixAt(instanceIndex, plankTransform.matrix);
  planks.push({ baseX, batch, instanceIndex, nailIndex: i % 4 === 0 ? instanceIndex : -1 });
  if (i % 4 === 0) {
    nailTransform.position.set(baseX + 0.2, 0.104, 1.48);
    nailTransform.updateMatrix();
    nailBatch.setMatrixAt(instanceIndex, nailTransform.matrix);
  }
}
for (const batch of deckBatches) {
  batch.instanceMatrix.needsUpdate = true;
  batch.castShadow = true;
  batch.receiveShadow = true;
  batch.frustumCulled = false;
  boardwalk.add(batch);
}
nailBatch.instanceMatrix.needsUpdate = true;
nailBatch.castShadow = false;
nailBatch.frustumCulled = false;
boardwalk.add(nailBatch);
for (const z of [-1.72, 1.72]) {
  link(boardwalk, [-15, -0.17, z], [15, -0.17, z], 0.095, standard("#78503d", 0.87), 7);
  for (let x = -14; x <= 14; x += 2.8) {
    link(boardwalk, [x, -1.35, z], [x, -0.12, z], 0.055, standard("#80533e", 0.86), 7);
    const marker = addMesh(
      boardwalk,
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshStandardMaterial({ color: "#ffc976", emissive: "#e98742", emissiveIntensity: 1.8, roughness: 0.3 }),
      [x, 0.2, z],
    );
    marker.castShadow = false;
  }
}
scene.add(boardwalk);

function makeCloud(x, y, z, scale, opacity = 0.75) {
  const cloud = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: "#fff0d8", roughness: 1, transparent: true, opacity, depthWrite: false });
  const pieces = [
    [-0.7, 0, 0, 0.85, 0.32, 0.3], [0, 0.13, 0, 1.0, 0.44, 0.37],
    [0.78, 0, 0, 0.72, 0.3, 0.28], [0.1, -0.13, 0.04, 0.9, 0.2, 0.35],
  ];
  for (const [px, py, pz, sx, sy, sz] of pieces) {
    addMesh(cloud, new THREE.SphereGeometry(1, 14, 10), material, [px, py, pz], [sx, sy, sz]);
  }
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  cloud.userData.initialX = x;
  cloud.userData.speed = 0.12 + random() * 0.12;
  scene.add(cloud);
  return cloud;
}

const clouds = [
  makeCloud(-11, 7.8, -15, 1.3, 0.44), makeCloud(-4, 9.2, -22, 0.8, 0.38),
  makeCloud(12, 8.3, -19, 1.15, 0.48), makeCloud(20, 6.7, -17, 0.75, 0.38),
  makeCloud(-20, 5.8, -13, 0.7, 0.3),
];

const islandMaterials = [standard("#44766a", 0.92), standard("#527e67", 0.9), standard("#6d8a68", 0.92), standard("#957451", 0.94), standard("#776957", 0.95)];
const beaconSweeps = [];

function makeIsland(x, y, z, scale, seed, hasBeacon = false) {
  const island = new THREE.Group();
  island.position.set(x, y, z);
  island.scale.setScalar(scale);
  const sides = 7 + (seed % 3);
  const cap = addMesh(island, new THREE.CylinderGeometry(1.25, 1.12, 0.42, sides, 1), islandMaterials[seed % 3], [0, 0.08, 0], [1, 1, 0.88]);
  cap.rotation.y = seed * 0.37;
  const underside = addMesh(island, new THREE.ConeGeometry(1.05, 2.7, sides, 1), islandMaterials[3 + (seed % 2)], [0, -1.34, 0], [1, 1, 0.88]);
  underside.rotation.z = Math.PI;
  underside.rotation.y = seed * 0.37;
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2 + seed;
    const radius = 0.82 + 0.18 * Math.sin(seed * 3 + i * 4.2);
    const rock = addMesh(
      island,
      new THREE.DodecahedronGeometry(0.42 + (i % 2) * 0.12, 0),
      islandMaterials[3 + (i % 2)],
      [Math.cos(angle) * radius, -0.26 - (i % 3) * 0.48, Math.sin(angle) * radius * 0.78],
      [1, 1.3, 0.8],
    );
    rock.rotation.set(angle * 0.3, angle, angle * 0.18);
  }
  const grassMaterial = standard(seed % 2 ? "#9eb276" : "#aec182", 1);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + seed * 0.4;
    const radius = 0.25 + (i % 3) * 0.23;
    addMesh(
      island,
      new THREE.SphereGeometry(0.24 + (i % 2) * 0.12, 10, 8),
      grassMaterial,
      [Math.cos(angle) * radius, 0.36, Math.sin(angle) * radius * 0.8],
      [1.1, 0.46, 0.85],
    );
  }

  if (hasBeacon) {
    const beacon = new THREE.Group();
    beacon.position.set(0.18, 0.3, 0);
    addMesh(beacon, new THREE.CylinderGeometry(0.23, 0.32, 1.62, 10), standard("#f0dfbc", 0.73), [0, 0.82, 0]);
    addMesh(beacon, new THREE.CylinderGeometry(0.27, 0.2, 0.18, 10), standard("#df7653", 0.69), [0, 1.68, 0]);
    addMesh(beacon, new THREE.ConeGeometry(0.48, 0.48, 10), standard("#1c5458", 0.68), [0, 2.01, 0]);
    const window = addMesh(
      beacon,
      new THREE.SphereGeometry(0.18, 14, 10),
      new THREE.MeshStandardMaterial({ color: "#ffeb9f", emissive: "#f7a34c", emissiveIntensity: 3.2, roughness: 0.3 }),
      [0, 1.68, 0.2],
      [1, 0.72, 0.5],
    );
    window.castShadow = false;
    const beaconLight = new THREE.PointLight("#ffd596", 28, 13, 2);
    beaconLight.position.set(0, 1.72, 0.3);
    beacon.add(beaconLight);
    const sweep = new THREE.Group();
    sweep.position.set(0, 1.7, 0.28);
    const beam = addMesh(
      sweep,
      new THREE.CylinderGeometry(0.01, 0.42, 5.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#ffe2a5",
        transparent: true,
        opacity: 0.028,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      [0, 0, -2.6],
    );
    beam.rotation.x = Math.PI / 2;
    beam.castShadow = false;
    beam.receiveShadow = false;
    sweep.userData.phase = seed * 0.41;
    beacon.add(sweep);
    beaconSweeps.push(sweep);
    const canopy = addMesh(
      beacon,
      new THREE.ConeGeometry(4.2, 0.8, 36, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ffd487", transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false }),
      [0, 1.9, 0],
    );
    canopy.rotation.x = -Math.PI / 2;
    beacon.add(canopy);
    island.add(beacon);
  } else {
    const trunk = standard("#795d46", 0.9);
    const leaves = standard("#d0b776", 0.91);
    for (let i = 0; i < 2; i += 1) {
      const tx = -0.55 + i * 0.9;
      addMesh(island, new THREE.CylinderGeometry(0.075, 0.11, 0.82, 7), trunk, [tx, 0.72, -0.12]);
      addMesh(island, new THREE.SphereGeometry(0.55, 12, 10), leaves, [tx, 1.2, -0.12], [0.8, 0.72, 0.75]);
    }
    const cottage = addMesh(island, new THREE.BoxGeometry(0.72, 0.56, 0.6), standard("#e7c79a", 0.9), [0.35, 0.66, 0.36]);
    addMesh(island, new THREE.ConeGeometry(0.56, 0.4, 4), standard("#c46850", 0.85), [0.35, 1.13, 0.36]).rotation.y = Math.PI / 4;
    addMesh(island, new THREE.BoxGeometry(0.14, 0.24, 0.04), standard("#31565a", 0.76), [0.35, 0.59, 0.68]);
    cottage.castShadow = true;
  }
  scene.add(island);
  return island;
}

const islands = [
  makeIsland(-10, 3.35, -8, 1.7, 2), makeIsland(11.5, 3.4, -11, 2.05, 3, true),
  makeIsland(18, -0.35, -13, 2.3, 6), makeIsland(-18, -0.5, -17, 2.7, 5),
  makeIsland(3.8, -0.25, -18, 1.6, 1),
];

const archGroup = new THREE.Group();
const archMaterial = new THREE.MeshStandardMaterial({ color: "#e7b47c", metalness: 0.52, roughness: 0.38, emissive: "#9b6649", emissiveIntensity: 0.18 });
const arch = addMesh(archGroup, new THREE.TorusGeometry(3.55, 0.12, 18, 112), archMaterial, [0, 0, 0]);
arch.rotation.z = -0.18;
const archInner = addMesh(archGroup, new THREE.TorusGeometry(3.33, 0.027, 8, 112), standard("#f1d59b", 0.3, 0.4), [0, 0, 0.04]);
archInner.rotation.z = -0.18;
for (let i = 0; i < 24; i += 1) {
  const a = (i / 24) * Math.PI * 2;
  const marker = addMesh(
    archGroup,
    new THREE.SphereGeometry(i % 3 === 0 ? 0.055 : 0.032, 8, 6),
    new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? "#f4d997" : "#f3b287", emissive: i % 3 === 0 ? "#e5b95d" : "#b76c51", emissiveIntensity: 0.85, roughness: 0.45 }),
    [Math.cos(a) * 3.58, Math.sin(a) * 3.58, 0.08],
  );
  marker.castShadow = false;
}
archGroup.position.set(12, 5.15, -17.5);
archGroup.scale.setScalar(1.18);
scene.add(archGroup);

const routeCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-11.3, 4.1, -7.5), new THREE.Vector3(-6.4, 5.2, -11),
  new THREE.Vector3(-0.4, 4.3, -15), new THREE.Vector3(6.8, 5.3, -15),
  new THREE.Vector3(11.8, 4.1, -11.2),
]);
const routeDots = [];
let highlightedWaypoint = 0;
scene.add(new THREE.Mesh(
  new THREE.TubeGeometry(routeCurve, 80, 0.022, 8, false),
  new THREE.MeshBasicMaterial({ color: "#f6d59d", transparent: true, opacity: 0.52 }),
));
const routeTraceSegments = 160;
function routeTraceVertexCount(progress) {
  return Math.min(routeTraceSegments + 1, Math.ceil(progress * routeTraceSegments) + 1);
}
const routeTraceGeometry = new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: routeTraceSegments + 1 }, (_, index) => {
    const point = routeCurve.getPointAt(index / routeTraceSegments);
    point.z += 0.028;
    return point;
  }),
);
routeTraceGeometry.setDrawRange(0, routeTraceVertexCount(deliveryProgress));
scene.add(new THREE.Line(
  routeTraceGeometry,
  new THREE.LineBasicMaterial({ color: "#fff1c7", transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }),
));
for (let i = 0; i < 13; i += 1) {
  const point = routeCurve.getPoint(i / 12);
  const dotColor = i % 3 === 0 ? "#ffe5ac" : "#e99b76";
  const dot = addMesh(
    scene,
    new THREE.SphereGeometry(i % 3 === 0 ? 0.065 : 0.04, 9, 7),
    new THREE.MeshBasicMaterial({ color: dotColor, transparent: true, opacity: 0.72, depthWrite: false }),
    [point.x, point.y, point.z],
  );
  dot.castShadow = false;
  dot.userData.waypointIndex = i;
  dot.userData.baseColor = dotColor;
  routeDots.push(dot);
}

const courierEnvelope = new THREE.Group();
const envelopePaper = standard("#fff0cb", 0.58);
shapeMesh(courierEnvelope, (s) => {
  s.moveTo(-0.28, -0.19);
  s.lineTo(0.28, -0.19);
  s.lineTo(0.28, 0.18);
  s.lineTo(-0.28, 0.18);
  s.closePath();
}, envelopePaper, 0.055, 0.012);
const foldInk = standard("#c77a58", 0.72);
link(courierEnvelope, [-0.27, 0.16, 0.04], [0, -0.06, 0.045], 0.012, foldInk, 5);
link(courierEnvelope, [0.27, 0.16, 0.04], [0, -0.06, 0.045], 0.012, foldInk, 5);
link(courierEnvelope, [-0.27, -0.17, 0.04], [0, 0.035, 0.045], 0.01, foldInk, 5);
link(courierEnvelope, [0.27, -0.17, 0.04], [0, 0.035, 0.045], 0.01, foldInk, 5);
addMesh(courierEnvelope, new THREE.BoxGeometry(0.085, 0.085, 0.025), standard("#d6654e", 0.48), [0.17, 0.105, 0.06]);
const courierSeal = addMesh(
  courierEnvelope,
  new THREE.CircleGeometry(0.042, 12),
  new THREE.MeshBasicMaterial({ color: "#f7d58c" }),
  [0.17, 0.105, 0.076],
);
courierSeal.castShadow = false;
const envelopeHitTarget = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 12, 8),
  new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, colorWrite: false, depthWrite: false }),
);
envelopeHitTarget.name = "letter-hit-target";
courierEnvelope.add(envelopeHitTarget);
courierEnvelope.scale.setScalar(0.82);
scene.add(courierEnvelope);
const courierLight = new THREE.PointLight("#ffd49a", 3.5, 3.2, 2);
scene.add(courierLight);

function makeKite(x, y, z, scale, phase) {
  const kite = new THREE.Group();
  shapeMesh(kite, (s) => {
    s.moveTo(0, 0.52);
    s.quadraticCurveTo(0.48, 0.08, 0, -0.48);
    s.quadraticCurveTo(-0.46, 0.05, 0, 0.52);
  }, standard("#db795d", 0.78), 0.045, 0.01);
  link(kite, [0, 0.5, 0.04], [0, -0.47, 0.04], 0.009, standard("#fff0d2", 0.8), 5);
  const tail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.43, 0), new THREE.Vector3(-0.08, -0.85, 0),
    new THREE.Vector3(0.08, -1.15, 0), new THREE.Vector3(-0.04, -1.45, 0),
  ]);
  kite.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 20, 0.012, 5, false), standard("#f1e4c7", 0.8)));
  kite.position.set(x, y, z);
  kite.scale.setScalar(scale);
  kite.userData.phase = phase;
  scene.add(kite);
  return kite;
}

const kites = [makeKite(-6.7, 6.3, -4, 0.52, 0), makeKite(8.1, 7.6, -8, 0.34, 1.7)];
const birdMaterial = standard("#354e4d", 0.78);
function makeBird(x, y, z, scale, phase) {
  const bird = new THREE.Group();
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.32, 0.32, 0.74, 0.14);
  wingShape.quadraticCurveTo(0.42, 0.06, 0, -0.03);
  wingShape.quadraticCurveTo(-0.38, 0.06, -0.68, 0.16);
  wingShape.quadraticCurveTo(-0.32, 0.34, 0, 0);
  const wingGeometry = new THREE.ShapeGeometry(wingShape);
  const left = new THREE.Mesh(wingGeometry, birdMaterial);
  const right = new THREE.Mesh(wingGeometry, birdMaterial);
  right.scale.x = -1;
  left.position.z = 0.03;
  right.position.z = -0.03;
  bird.add(left, right);
  bird.position.set(x, y, z);
  bird.scale.setScalar(scale);
  bird.userData.wings = [left, right];
  bird.userData.phase = phase;
  scene.add(bird);
  return bird;
}
const birds = [makeBird(-8.7, 6.8, -5.2, 0.55, 0.5), makeBird(-3.8, 7.6, -11, 0.36, 2.1), makeBird(14, 6.9, -8, 0.43, 4.2)];

const particleCount = 180;
const particlePositions = new Float32Array(particleCount * 3);
const particleSeeds = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i += 1) {
  const j = i * 3;
  particleSeeds[j] = (random() - 0.5) * 38;
  particleSeeds[j + 1] = random() * 10 + 1.3;
  particleSeeds[j + 2] = -18 + random() * 24;
  particlePositions[j] = particleSeeds[j];
  particlePositions[j + 1] = particleSeeds[j + 1];
  particlePositions[j + 2] = particleSeeds[j + 2];
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
const particles = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({ color: "#fff0bd", size: 0.045, transparent: true, opacity: 0.72, sizeAttenuation: true, depthWrite: false }),
);
scene.add(particles);

const bike = new THREE.Group();
bike.position.x = worldX;
scene.add(bike);
const framePaint = standard("#df7955", 0.3, 0.38);
const frameHighlight = standard("#f0bd7b", 0.35, 0.46);
const rubber = new THREE.MeshStandardMaterial({ color: "#264749", roughness: 0.72 });
const wheelRadius = 0.96;
const spokeMaterial = standard("#dfc18c", 0.38, 0.58);
const wheelSpokeGeometry = new THREE.CylinderGeometry(0.008, 0.008, wheelRadius * 1.57, 5);
const hubMaterial = standard("#e7b576", 0.28, 0.66);
const wheelY = 1.035;
const rearX = -1.58;
const frontX = 1.58;
const wheelGroups = [];

function makeWheel(x) {
  const group = new THREE.Group();
  group.position.set(x, wheelY, 0);
  group.add(new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 0.075, 13, 72), rubber));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(wheelRadius - 0.11, 0.025, 8, 72), frameHighlight));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(wheelRadius - 0.21, 0.012, 6, 64), spokeMaterial));
  const spokes = new THREE.InstancedMesh(wheelSpokeGeometry, spokeMaterial, 18);
  const spokeTransform = new THREE.Object3D();
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    spokeTransform.rotation.z = angle;
    spokeTransform.position.set(Math.cos(angle) * wheelRadius * 0.48, Math.sin(angle) * wheelRadius * 0.48, 0);
    spokeTransform.updateMatrix();
    spokes.setMatrixAt(i, spokeTransform.matrix);
  }
  spokes.instanceMatrix.needsUpdate = true;
  group.add(spokes);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.21, 16), hubMaterial);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), framePaint);
  cap.scale.z = 0.65;
  group.add(cap);
  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  bike.add(group);
  wheelGroups.push(group);
  return group;
}
makeWheel(rearX);
makeWheel(frontX);

const crank = new THREE.Vector3(-0.12, wheelY + 0.03, 0);
const seatJoint = new THREE.Vector3(-0.61, 2.24, 0);
const headJoint = new THREE.Vector3(1.12, 2.27, 0);
const headBase = new THREE.Vector3(1.2, 1.29, 0);
const rearHub = new THREE.Vector3(rearX, wheelY, 0);
const frontHub = new THREE.Vector3(frontX, wheelY, 0);
for (const [a, b, radius, material] of [
  [rearHub, seatJoint, 0.055, framePaint], [seatJoint, crank, 0.06, framePaint],
  [crank, rearHub, 0.052, frameHighlight], [seatJoint, headJoint, 0.055, framePaint],
  [headJoint, crank, 0.058, framePaint], [crank, headBase, 0.05, frameHighlight],
  [headBase, headJoint, 0.07, framePaint], [headBase, frontHub, 0.05, framePaint],
]) link(bike, a, b, radius, material, 12);

link(bike, [-0.61, 2.13, 0], [-0.61, 2.36, 0], 0.045, frameHighlight, 9);
addMesh(bike, new THREE.SphereGeometry(0.25, 16, 10), standard("#30585a", 0.5), [-0.62, 2.38, 0], [1.15, 0.28, 0.75]);
addMesh(bike, new THREE.SphereGeometry(0.12, 12, 8), standard("#30585a", 0.5), [-0.38, 2.38, 0], [1.2, 0.25, 0.7]);
link(bike, [1.12, 2.27, 0], [1.12, 2.52, 0], 0.045, frameHighlight, 9);
link(bike, [0.78, 2.53, 0], [1.44, 2.53, 0], 0.044, framePaint, 10);
for (const side of [-1, 1]) {
  link(bike, [0.82, 2.53, 0], [0.76, 2.4, side * 0.12], 0.04, frameHighlight, 9);
  link(bike, [1.4, 2.53, 0], [1.45, 2.4, side * 0.12], 0.04, frameHighlight, 9);
  const grip = addMesh(bike, new THREE.CylinderGeometry(0.052, 0.052, 0.22, 10), rubber, [side < 0 ? 0.76 : 1.45, 2.39, side * 0.12]);
  grip.rotation.x = Math.PI / 2;
}
addMesh(bike, new THREE.SphereGeometry(0.085, 12, 8), hubMaterial, [1.12, 2.58, 0.02], [1, 0.56, 1]);
addMesh(bike, new THREE.CylinderGeometry(0.12, 0.12, 0.045, 18), standard("#ffe0a1", 0.3, 0.2), [1.32, 1.68, 0.02]);
addMesh(
  bike,
  new THREE.SphereGeometry(0.12, 14, 10),
  new THREE.MeshStandardMaterial({ color: "#fff0c0", emissive: "#f6b958", emissiveIntensity: 2.6, roughness: 0.32 }),
  [1.26, 1.75, 0.12],
  [1, 0.82, 0.65],
);

const basket = new THREE.Group();
basket.position.set(1.23, 2.12, 0);
addMesh(basket, new THREE.BoxGeometry(0.58, 0.075, 0.48), standard("#a96948", 0.82), [0.03, 0, 0]);
for (const z of [-0.24, 0.24]) {
  for (const y of [0.08, 0.21, 0.34]) link(basket, [-0.24, y, z], [0.3, y, z], 0.025, standard("#d49a60", 0.8), 6);
}
for (const x of [-0.24, 0.3]) {
  for (const z of [-0.24, 0.24]) link(basket, [x, 0, z], [x, 0.38, z], 0.022, standard("#ca8957", 0.8), 6);
}
const letter = shapeMesh(basket, (s) => {
  s.moveTo(-0.2, 0.08); s.lineTo(0.19, 0.08); s.lineTo(0.13, 0.31); s.lineTo(-0.17, 0.29); s.closePath();
}, standard("#f3dfb8", 0.86), 0.035, 0.006);
letter.position.set(0.02, 0.23, 0.17);
addMesh(basket, new THREE.BoxGeometry(0.095, 0.075, 0.025), standard("#ce6e52", 0.6), [0.02, 0.31, 0.2]);
bike.add(basket);

const crankGroup = new THREE.Group();
crankGroup.position.copy(crank);
bike.add(crankGroup);
const gearMaterial = standard("#bd9664", 0.35, 0.55);
const frontSprocket = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.027, 8, 48), gearMaterial);
frontSprocket.position.z = 0.25;
crankGroup.add(frontSprocket);
const rearSprocket = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.023, 8, 40), gearMaterial);
rearSprocket.position.z = 0.24;
wheelGroups[0].add(rearSprocket);
const chainCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.58, 1.23, 0.34),
  new THREE.Vector3(-1.18, 1.28, 0.34),
  new THREE.Vector3(-0.65, 1.38, 0.34),
  new THREE.Vector3(-0.15, 1.39, 0.34),
  new THREE.Vector3(0.2, 1.2, 0.34),
  new THREE.Vector3(0.2, 0.91, 0.34),
  new THREE.Vector3(-0.15, 0.74, 0.34),
  new THREE.Vector3(-0.65, 0.75, 0.34),
  new THREE.Vector3(-1.18, 0.82, 0.34),
  new THREE.Vector3(-1.78, 0.91, 0.34),
  new THREE.Vector3(-1.78, 1.15, 0.34),
], true, "centripetal");
bike.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 64, 0.016, 6, true), gearMaterial));
for (let side = 0; side < 2; side += 1) {
  const pedalArm = new THREE.Group();
  pedalArm.position.z = side === 0 ? 0.36 : -0.36;
  const arm = link(pedalArm, [0, 0, 0], [0, 0.48, 0], 0.045, framePaint, 8);
  arm.position.set(0, 0.24, 0);
  addMesh(pedalArm, new THREE.BoxGeometry(0.34, 0.08, 0.13), rubber, [0, 0.48, 0]);
  pedalArm.userData.side = side;
  crankGroup.add(pedalArm);
}

const pelican = new THREE.Group();
bike.add(pelican);
const feather = standard("#f5ead2", 0.86);
const featherShadow = standard("#d7c5a6", 0.91);
const jacket = standard("#24565a", 0.79);
const jacketLight = standard("#3f7770", 0.75);
const beakMaterial = standard("#e77c4e", 0.63);
const beakLight = standard("#f3a15d", 0.61);
const orangeLeg = standard("#d9774b", 0.62);

addMesh(pelican, new THREE.SphereGeometry(0.72, 28, 20), feather, [-0.42, 2.82, 0], [0.78, 0.91, 0.59]);
addMesh(pelican, new THREE.SphereGeometry(0.66, 28, 20), jacket, [-0.36, 2.69, 0.04], [0.9, 0.72, 0.67]);
addMesh(pelican, new THREE.SphereGeometry(0.43, 24, 16), feather, [-0.02, 2.56, 0.22], [0.9, 0.7, 0.31]);
addMesh(pelican, new THREE.SphereGeometry(0.12, 12, 10), frameHighlight, [-0.44, 2.84, 0.49], [1, 0.56, 0.25]);

const tail = new THREE.Group();
tail.position.set(-0.88, 2.88, 0);
for (let i = -1; i <= 1; i += 1) {
  const plume = shapeMesh(tail, (s) => {
    s.moveTo(0, 0.12);
    s.quadraticCurveTo(-0.35, 0.15, -0.68, 0.29 + i * 0.11);
    s.quadraticCurveTo(-0.5, -0.1 + i * 0.1, 0.02, -0.11);
    s.closePath();
  }, i === 0 ? feather : featherShadow, 0.1, 0.03);
  plume.position.z = i * 0.11;
}
pelican.add(tail);

const farWing = new THREE.Group();
farWing.position.set(-0.42, 2.85, -0.43);
farWing.scale.set(-0.92, 0.92, 0.8);
shapeMesh(farWing, (s) => {
  s.moveTo(0, 0.12);
  s.bezierCurveTo(-0.15, 0.62, -0.6, 0.86, -1.0, 0.46);
  s.bezierCurveTo(-1.29, 0.19, -1.04, -0.14, -0.86, -0.42);
  s.bezierCurveTo(-0.44, -0.51, -0.12, -0.3, 0, 0.12);
}, featherShadow, 0.09, 0.035);
pelican.add(farWing);

const nearWingPivot = new THREE.Group();
nearWingPivot.position.set(-0.44, 2.88, 0.43);
shapeMesh(nearWingPivot, (s) => {
  s.moveTo(0, 0.08);
  s.bezierCurveTo(-0.1, 0.62, -0.52, 0.86, -0.9, 0.55);
  s.bezierCurveTo(-1.19, 0.34, -1.11, 0.1, -0.91, -0.33);
  s.bezierCurveTo(-0.58, -0.5, -0.16, -0.3, 0, 0.08);
}, feather, 0.12, 0.04);
for (let i = 0; i < 4; i += 1) {
  const featherLine = shapeMesh(nearWingPivot, (s) => {
    const x = -0.16 - i * 0.16;
    s.moveTo(-0.06, 0.05);
    s.quadraticCurveTo(x - 0.12, 0.42, x - 0.2, 0.55 - i * 0.03);
    s.quadraticCurveTo(x + 0.01, 0.35, 0.05, 0.02);
    s.closePath();
  }, i % 2 === 0 ? jacketLight : featherShadow, 0.035, 0.008);
  featherLine.position.z = 0.075 + i * 0.006;
}
pelican.add(nearWingPivot);

const neckCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.05, 2.94, 0), new THREE.Vector3(0.12, 3.2, 0),
  new THREE.Vector3(0.36, 3.43, 0), new THREE.Vector3(0.38, 3.72, 0),
]);
const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 26, 0.205, 16, false), feather);
neck.castShadow = true;
neck.receiveShadow = true;
pelican.add(neck);
addMesh(pelican, new THREE.SphereGeometry(0.345, 28, 20), feather, [0.38, 3.72, 0], [1, 0.97, 0.9]);

const headGroup = new THREE.Group();
headGroup.position.set(0.54, 3.69, 0);
shapeMesh(headGroup, (s) => {
  s.moveTo(0.02, 0.17); s.lineTo(0.31, 0.22); s.lineTo(1.42, 0.12);
  s.quadraticCurveTo(1.54, 0.1, 1.43, 0.015); s.lineTo(0.16, -0.005); s.closePath();
}, beakLight, 0.2, 0.045);
shapeMesh(headGroup, (s) => {
  s.moveTo(0.12, 0.015); s.quadraticCurveTo(0.48, -0.015, 1.41, 0.035);
  s.quadraticCurveTo(1.44, -0.16, 1.21, -0.35); s.quadraticCurveTo(0.84, -0.59, 0.44, -0.48);
  s.quadraticCurveTo(0.18, -0.4, 0.1, -0.12); s.closePath();
}, beakMaterial, 0.19, 0.06);
const mouthCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.15, -0.02, 0.112), new THREE.Vector3(0.63, -0.06, 0.115), new THREE.Vector3(1.25, -0.02, 0.12),
]);
headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 16, 0.012, 6, false), standard("#985b46", 0.72)));
addMesh(headGroup, new THREE.SphereGeometry(0.035, 10, 8), standard("#9e553e", 0.7), [0.31, 0.2, 0.14]);
addMesh(headGroup, new THREE.SphereGeometry(0.032, 10, 8), standard("#9e553e", 0.7), [0.31, 0.2, -0.14]);
pelican.add(headGroup);
addMesh(pelican, new THREE.SphereGeometry(0.095, 16, 12), new THREE.MeshStandardMaterial({ color: "#fff8e9", roughness: 0.28 }), [0.52, 3.77, 0.27]);
addMesh(pelican, new THREE.SphereGeometry(0.052, 14, 10), standard("#1e4144", 0.26), [0.56, 3.77, 0.338]);
addMesh(pelican, new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff9ec" }), [0.58, 3.8, 0.372]);
link(pelican, [0.43, 3.88, 0.26], [0.61, 3.9, 0.24], 0.028, featherShadow, 7);

const helmet = new THREE.Mesh(
  new THREE.SphereGeometry(0.36, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
  standard("#2b6e70", 0.5, 0.07),
);
helmet.position.set(0.34, 3.94, 0);
helmet.scale.set(1.1, 0.82, 0.95);
helmet.castShadow = true;
pelican.add(helmet);
const helmetStripe = shapeMesh(pelican, (s) => {
  s.moveTo(0.1, 3.96); s.quadraticCurveTo(0.37, 4.26, 0.65, 4.07);
  s.lineTo(0.63, 4.01); s.quadraticCurveTo(0.38, 4.16, 0.14, 3.93); s.closePath();
}, standard("#e5bd79", 0.48, 0.12), 0.045, 0.008);
helmetStripe.position.z = 0.2;
link(pelican, [0.18, 3.68, 0.25], [0.5, 3.62, 0.24], 0.018, jacketLight, 6);

const scarfLoop = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.075, 12, 36), standard("#de7659", 0.72));
scarfLoop.position.set(0.12, 3.27, 0);
scarfLoop.rotation.x = Math.PI / 2;
pelican.add(scarfLoop);
const scarfTail = new THREE.Group();
scarfTail.position.set(0.02, 3.3, -0.08);
shapeMesh(scarfTail, (s) => {
  s.moveTo(0, 0); s.quadraticCurveTo(-0.45, 0.1, -1.05, 0.49);
  s.lineTo(-0.9, 0.15); s.quadraticCurveTo(-0.61, -0.12, -0.08, -0.14); s.closePath();
}, standard("#e17b5b", 0.72), 0.09, 0.02);
pelican.add(scarfTail);
link(pelican, [-0.6, 3.49, 0.5], [-0.88, 3.56, 0.48], 0.017, frameHighlight, 6);

const hipPoints = [new THREE.Vector3(-0.22, 2.34, 0.36), new THREE.Vector3(-0.22, 2.34, -0.36)];
const legs = [];
for (let i = 0; i < 2; i += 1) {
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 1, 10), orangeLeg);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.052, 1, 9), orangeLeg);
  const knee = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), orangeLeg);
  bike.add(upper, lower, knee);
  const foot = new THREE.Group();
  addMesh(foot, new THREE.SphereGeometry(0.12, 12, 8), beakMaterial, [0.11, 0, 0], [1.6, 0.5, 0.85]);
  for (let toe = -1; toe <= 1; toe += 1) link(foot, [0.12, toe * 0.045, 0], [0.3, toe * 0.095, 0], 0.024, beakMaterial, 6);
  bike.add(foot);
  legs.push({ upper, lower, knee, foot, hip: hipPoints[i] });
}

function placeLimb(mesh, from, to) {
  const delta = new THREE.Vector3().subVectors(to, from);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
  mesh.scale.y = delta.length();
}

const pedalArmGroups = crankGroup.children.filter((child) => child.userData.side !== undefined);
function updatePedalPose(phase) {
  for (let i = 0; i < pedalArmGroups.length; i += 1) {
    const arm = pedalArmGroups[i];
    const sideAngle = phase + i * Math.PI;
    arm.rotation.z = sideAngle;
    const ankle = new THREE.Vector3(crank.x + Math.cos(sideAngle) * 0.48, crank.y + Math.sin(sideAngle) * 0.48, i === 0 ? 0.44 : -0.44);
    const leg = legs[i];
    const knee = leg.hip.clone().lerp(ankle, 0.58).add(new THREE.Vector3(-0.12, -0.14, 0));
    placeLimb(leg.upper, leg.hip, knee);
    placeLimb(leg.lower, knee, ankle);
    leg.knee.position.copy(knee);
    leg.foot.position.copy(ankle);
    leg.foot.rotation.z = sideAngle * 0.23;
  }
}
updatePedalPose(pedalPhase);

const compass = new THREE.Group();
addMesh(compass, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 32), standard("#e4bd7a", 0.36, 0.46), [0, 0, 0]);
compass.rotation.x = Math.PI / 2;
shapeMesh(compass, (s) => {
  s.moveTo(0, 0.25); s.lineTo(0.08, 0); s.lineTo(0, -0.25); s.lineTo(-0.08, 0); s.closePath();
}, standard("#d86c50", 0.42, 0.1), 0.055, 0.008).position.z = 0.08;
compass.position.set(0.43, 2.48, 0.58);
pelican.add(compass);

const dustMotes = [];
for (let i = 0; i < 18; i += 1) {
  const mote = addMesh(
    bike,
    new THREE.SphereGeometry(0.025 + random() * 0.035, 8, 6),
    new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? "#ffda95" : "#c7ebce", transparent: true, opacity: 0.76 }),
    [-2.7 + random() * 5.3, 0.6 + random() * 4.7, -1.8 + random() * 3.6],
  );
  mote.userData.phase = random() * Math.PI * 2;
  dustMotes.push(mote);
}

function applyMood(index) {
  activeMood = index % palette.length;
  const mood = palette[activeMood];
  moodTarget = moodTargets[activeMood];
  const isMoonpost = mood.id === "moonpost";
  sunVisual.visible = !isMoonpost;
  moonVisual.visible = isMoonpost;
  sceneShell.dataset.mood = mood.id;
  themeColorMeta?.setAttribute("content", mood.chrome);
  tideButton.querySelector("span").textContent = mood.name;
  tideButton.setAttribute("aria-label", "Change the light of day; current mood: " + mood.name.toLowerCase());
  showToast("LIGHT CHANGED — " + mood.name);
}

function syncRideButton() {
  rideLabel.textContent = riding ? "PAUSE THE RIDE" : "START THE RIDE";
}
function syncDriftButton() {
  controls.autoRotate = autoDrift;
  controls.autoRotateSpeed = 0.42;
  driftButton.setAttribute("aria-pressed", String(autoDrift));
}
function toggleDrift() {
  autoDrift = !autoDrift;
  syncDriftButton();
  showToast(autoDrift ? "THE POSTCARD IS TAKING THE SCENIC ROUTE" : "CAMERA BACK IN YOUR HANDS");
}
function updateSpeedReadout() {
  if (rideSpeed < 0.18) {
    speedReadout.textContent = "SNAIL MAIL";
    windReadout.textContent = "SOFT BREEZE";
  } else if (rideSpeed < 0.56) {
    speedReadout.textContent = "LEISURELY";
    windReadout.textContent = "GENTLE, MOSTLY";
  } else if (rideSpeed < 0.82) {
    speedReadout.textContent = "TAILWIND";
    windReadout.textContent = "PUSH FROM BEHIND";
  } else {
    speedReadout.textContent = "EXPRESS";
    windReadout.textContent = "BEAK IN THE WIND";
  }
  speedSlider.setAttribute("aria-valuetext", speedReadout.textContent.toLowerCase() + " pace");
}
function downloadSceneView() {
  renderer.render(scene, camera);
  const download = document.createElement("a");
  download.download = "the-long-way-home-" + palette[activeMood].id + ".png";
  download.href = canvas.toDataURL("image/png");
  download.click();
  showToast("A LITTLE BIT OF THE HARBOR, SAVED");
}
function resetCamera() {
  const isNarrow = mobileLayout === "narrow";
  const isMobile = mobileLayout !== "desktop";
  camera.position.set(4.4, isNarrow ? 6.9 : isMobile ? 6.65 : 5.8, 16.2);
  controls.target.set(1.5, isNarrow ? 3.35 : isMobile ? 3.1 : 2.25, 0);
  controls.saveState();
  controls.reset();
}
function nudgeCamera(key) {
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  const step = 0.09;
  switch (key) {
    case "ArrowLeft": spherical.theta -= step; break;
    case "ArrowRight": spherical.theta += step; break;
    case "ArrowUp": spherical.phi = Math.max(controls.minPolarAngle, spherical.phi - step); break;
    case "ArrowDown": spherical.phi = Math.min(controls.maxPolarAngle, spherical.phi + step); break;
    case "PageUp": spherical.radius = Math.max(controls.minDistance, spherical.radius * 0.9); break;
    case "PageDown": spherical.radius = Math.min(controls.maxDistance, spherical.radius / 0.9); break;
    default: return false;
  }
  if (autoDrift) {
    autoDrift = false;
    syncDriftButton();
  }
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
  controls.saveState();
  controls.reset();
  return true;
}
function returnToPostcard() {
  autoDrift = false;
  syncDriftButton();
  resetCamera();
  showToast("BACK TO THE POSTCARD");
}
function toggleSceneFullscreen() {
  if (document.fullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => showToast("FULL SCREEN IS UNAVAILABLE HERE"));
    return;
  }
  if (!document.fullscreenEnabled || !sceneShell.requestFullscreen) {
    showToast("FULL SCREEN IS UNAVAILABLE HERE");
    return;
  }
  sceneShell.requestFullscreen().catch(() => showToast("FULL SCREEN IS UNAVAILABLE HERE"));
}
function syncFullscreenButton() {
  const isFullscreen = Boolean(document.fullscreenElement);
  fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
  fullscreenButton.title = isFullscreen ? "Exit full-screen scene" : "Enter full-screen scene";
  fullscreenButton.querySelector("span").textContent = isFullscreen ? "EXIT FULL SCREEN" : "FULL SCREEN";
}
function openLetter() {
  if (!letterDialog.open) letterDialog.showModal();
}
rideButton.addEventListener("click", () => {
  riding = !riding;
  syncRideButton();
  showToast(riding ? "DELIVERY RESUMED" : "A SMALL TEA BREAK");
});
speedSlider.addEventListener("input", () => {
  rideSpeed = Number(speedSlider.value) / 100;
  updateSpeedReadout();
});
tideButton.addEventListener("click", () => applyMood(activeMood + 1));
driftButton.addEventListener("click", toggleDrift);
saveViewButton.addEventListener("click", downloadSceneView);
resetViewButton.addEventListener("click", returnToPostcard);
fullscreenButton.addEventListener("click", toggleSceneFullscreen);
openLetterButton.addEventListener("click", openLetter);
closeLetterButton.addEventListener("click", () => letterDialog.close());
controls.addEventListener("start", () => {
  if (autoDrift) {
    autoDrift = false;
    syncDriftButton();
  }
});
window.addEventListener("keydown", (event) => {
  if (letterDialog.open) return;
  if (event.code === "Escape" && document.fullscreenElement) {
    event.preventDefault();
    toggleSceneFullscreen();
    return;
  }
  const interactiveFocus = ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(document.activeElement.tagName);
  if (document.activeElement === canvas && nudgeCamera(event.code)) event.preventDefault();
  if ((!interactiveFocus || document.activeElement === driftButton) && !event.repeat && event.code === "KeyT") toggleDrift();
  if ((!interactiveFocus || document.activeElement === tideButton) && !event.repeat && event.code === "KeyM") applyMood(activeMood + 1);
  if (!interactiveFocus && !event.repeat && event.code === "KeyR") sendGuidedRipple();
  if (document.activeElement === canvas && !event.repeat && event.code === "KeyF") {
    event.preventDefault();
    toggleSceneFullscreen();
  }
  if ((!interactiveFocus || document.activeElement === resetViewButton) && !event.repeat && (event.code === "Digit0" || event.code === "Numpad0")) {
    event.preventDefault();
    returnToPostcard();
  }
  if (event.code === "Space" && !event.repeat && !interactiveFocus) {
    event.preventDefault();
    riding = !riding;
    syncRideButton();
    showToast(riding ? "DELIVERY RESUMED" : "A SMALL TEA BREAK");
  }
});
document.addEventListener("fullscreenchange", () => {
  syncFullscreenButton();
  showToast(document.fullscreenElement ? "THE HARBOR, FULL SCREEN" : "BACK TO THE POSTCARD");
});
const onMotionPreferenceChange = (event) => {
  reducedMotion = event.matches;
  if (reducedMotion) {
    riding = false;
    syncRideButton();
    autoDrift = false;
    syncDriftButton();
    speedReadout.textContent = "STILL POST";
    windReadout.textContent = "SOFT BREEZE";
    speedSlider.setAttribute("aria-valuetext", "still post pace");
  } else {
    updateSpeedReadout();
  }
  showToast(reducedMotion ? "THE WORLD IS MOVING MORE GENTLY" : "FULL BREEZE RESTORED");
};
if (motionPreference.addEventListener) motionPreference.addEventListener("change", onMotionPreferenceChange);
else motionPreference.addListener(onMotionPreferenceChange);

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isNarrow = width <= 360;
  const isMobile = width < 760;
  const nextLayout = isNarrow ? "narrow" : isMobile ? "mobile" : "desktop";
  if (mobileLayout !== nextLayout) {
    mobileLayout = nextLayout;
    resetCamera();
  }
  camera.aspect = width / height;
  camera.fov = isNarrow ? 58 : isMobile ? 54 : 34;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
window.addEventListener("resize", resize, { passive: true });
resize();

if (reducedMotion) {
  riding = false;
  syncRideButton();
  speedReadout.textContent = "STILL POST";
  windReadout.textContent = "SOFT BREEZE";
  speedSlider.setAttribute("aria-valuetext", "still post pace");
} else {
  updateSpeedReadout();
}

function animate() {
  if (document.hidden) {
    animationFrameId = null;
    return;
  }
  animationFrameId = requestAnimationFrame(animate);
  const frameDelta = clock.getDelta();
  const delta = Math.min(frameDelta, 0.04);
  elapsed += delta;
  const moodBlend = reducedMotion ? 1 : 1 - Math.exp(-Math.min(frameDelta, 0.8) * 3.1);
  skyUniforms.uTop.value.lerp(moodTarget.top, moodBlend);
  skyUniforms.uMiddle.value.lerp(moodTarget.middle, moodBlend);
  skyUniforms.uHorizon.value.lerp(moodTarget.horizon, moodBlend);
  skyUniforms.uSunColor.value.lerp(moodTarget.sun, moodBlend);
  skyUniforms.uSunIntensity.value += (moodTarget.sunIntensity - skyUniforms.uSunIntensity.value) * moodBlend;
  skyUniforms.uSunDirection.value.lerp(moodTarget.sunDirection, moodBlend).normalize();
  scene.fog.color.lerp(moodTarget.fog, moodBlend);
  keyLight.color.lerp(moodTarget.key, moodBlend);
  fillLight.color.lerp(moodTarget.fill, moodBlend);
  waterMaterial.color.lerp(moodTarget.water, moodBlend);
  rimLight.color.lerp(moodTarget.sun, moodBlend);
  sunVisual.position.lerp(moodTarget.sunPosition, moodBlend);
  moonVisual.position.copy(sunVisual.position);
  sunGlow.material.color.lerp(moodTarget.sun, moodBlend);
  sunDisk.material.color.lerp(moodTarget.sun, moodBlend);
  sunHaloRing.material.color.lerp(moodTarget.sun, moodBlend);
  const motion = reducedMotion ? 0.12 : 1;
  const pace = riding ? rideSpeed : 0;
  const travel = delta * pace * 1.45 * motion;
  // Keep the deck's instanced transforms on the GPU while the courier is stopped.
  if (travel > 0) {
    pedalPhase += delta * pace * 3.1 * motion;
    boardwalkDrift = (boardwalkDrift + travel) % 0.83;
    for (const plank of planks) {
      let x = plank.baseX - boardwalkDrift;
      if (x < -15.2) x += 29.88;
      plankTransform.position.set(x, 0.025, 0);
      plankTransform.updateMatrix();
      plank.batch.setMatrixAt(plank.instanceIndex, plankTransform.matrix);
      if (plank.nailIndex !== -1) {
        nailTransform.position.set(x + 0.2, 0.104, 1.48);
        nailTransform.updateMatrix();
        nailBatch.setMatrixAt(plank.nailIndex, nailTransform.matrix);
      }
    }
    for (const batch of deckBatches) batch.instanceMatrix.needsUpdate = true;
    nailBatch.instanceMatrix.needsUpdate = true;
    for (const wheel of wheelGroups) wheel.rotation.z -= travel / wheelRadius;
    updatePedalPose(pedalPhase);
  }
  nearWingPivot.rotation.z = Math.sin(elapsed * 2.3) * 0.055 * motion + 0.03;
  farWing.rotation.z = -nearWingPivot.rotation.z * 0.7;
  scarfTail.rotation.z = Math.sin(elapsed * 3.2) * 0.06 * motion;
  bike.position.y = Math.sin(elapsed * 2.2) * 0.018 * motion;
  headGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.018 * motion;
  for (const cloud of clouds) cloud.position.x = cloud.userData.initialX + Math.sin(elapsed * cloud.userData.speed) * 0.4 * motion;
  for (const kite of kites) kite.rotation.z = Math.sin(elapsed * 1.2 + kite.userData.phase) * 0.08 * motion;
  for (const bird of birds) {
    const flap = Math.sin(elapsed * 4.2 + bird.userData.phase) * 0.22 * motion;
    bird.userData.wings[0].rotation.z = flap;
    bird.userData.wings[1].rotation.z = -flap;
  }
  for (const sweep of beaconSweeps) {
    sweep.rotation.y = Math.sin(elapsed * 0.22 + sweep.userData.phase) * 0.58 * motion;
  }
  archGroup.rotation.y = Math.sin(elapsed * 0.12) * 0.08 * motion;
  archGroup.rotation.z = Math.sin(elapsed * 0.09) * 0.025 * motion;
  deliveryProgress = (deliveryProgress + delta * 0.018 * pace * motion) % 1;
  const deliveryPoint = routeCurve.getPointAt(deliveryProgress);
  courierEnvelope.position.copy(deliveryPoint);
  courierEnvelope.position.y += Math.sin(elapsed * 2.1) * 0.08 * motion;
  courierEnvelope.quaternion.copy(camera.quaternion);
  courierEnvelope.rotateZ(Math.sin(elapsed * 2.4) * 0.08 * motion);
  courierLight.position.copy(courierEnvelope.position);
  mailProgressMeter.style.transform = "scaleX(" + deliveryProgress.toFixed(3) + ")";
  const progressBucket = Math.floor(deliveryProgress * 20);
  if (progressBucket !== lastProgressBucket) {
    const percent = Math.round(deliveryProgress * 100);
    const leg = deliveryLegs[Math.min(deliveryLegs.length - 1, Math.floor(deliveryProgress * deliveryLegs.length))];
    mailProgress.setAttribute("aria-valuenow", String(percent));
    mailProgress.setAttribute("aria-valuetext", "Delivery is " + percent + " percent complete, " + leg.phrase);
    mailProgressLabel.textContent = String(percent).padStart(2, "0") + "%";
    if (routeStop.textContent !== leg.label) routeStop.textContent = leg.label;
    const nextWaypoint = Math.ceil(deliveryProgress * (routeDots.length - 1));
    highlightedWaypoint = nextWaypoint;
    for (const dot of routeDots) {
      const isNext = dot.userData.waypointIndex === nextWaypoint;
      dot.scale.setScalar(isNext ? 1.65 : 1);
      dot.material.color.set(isNext ? "#fff4ce" : dot.userData.baseColor);
      dot.material.opacity = isNext ? 1 : 0.72;
    }
    lastProgressBucket = progressBucket;
  }
  routeDots[highlightedWaypoint]?.scale.setScalar(1.65 + Math.sin(elapsed * 2.2) * 0.08 * motion);
  const routeTraceCount = routeTraceVertexCount(deliveryProgress);
  if (routeTraceGeometry.drawRange.count !== routeTraceCount) routeTraceGeometry.setDrawRange(0, routeTraceCount);

  waterFrame += 1;
  if (waterFrame % 2 === 0) {
    const positions = waterGeometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
      const x = waterBase[i * 3];
      const z = waterBase[i * 3 + 2];
      const wave = Math.sin(x * 0.17 + elapsed * 0.56) * 0.035 +
        Math.cos(z * 0.22 - elapsed * 0.44) * 0.026 +
        Math.sin((x + z) * 0.095 + elapsed * 0.31) * 0.024;
      positions.setY(i, wave * motion);
    }
    positions.needsUpdate = true;
    waterGeometry.computeVertexNormals();
  }
  reflections.children.forEach((shard, index) => {
    shard.position.x += Math.sin(elapsed * 0.3 + index) * 0.0008 * motion;
    shard.material.opacity = 0.07 + (Math.sin(elapsed * 1.2 + index * 0.7) * 0.5 + 0.5) * 0.11;
  });

  for (let i = 0; i < particleCount; i += 1) {
    const j = i * 3;
    particlePositions[j] = particleSeeds[j] + Math.sin(elapsed * 0.2 + particleSeeds[j + 1]) * 0.16 * motion;
    particlePositions[j + 1] = particleSeeds[j + 1] + Math.sin(elapsed * 0.5 + particleSeeds[j]) * 0.12 * motion;
    particlePositions[j + 2] = particleSeeds[j + 2];
  }
  particleGeometry.attributes.position.needsUpdate = true;
  for (const mote of dustMotes) {
    mote.position.y += Math.sin(elapsed * 1.7 + mote.userData.phase) * 0.0008 * motion;
    mote.material.opacity = 0.5 + (Math.sin(elapsed * 2.1 + mote.userData.phase) + 1) * 0.2;
  }
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const ripple = ripples[i];
    ripple.userData.age += delta * (reducedMotion ? 0.42 : 1);
    const progress = Math.min(ripple.userData.age / 1.25, 1);
    ripple.scale.setScalar(1 + progress * 4.6);
    ripple.material.opacity = (1 - progress) * 0.9;
    if (progress >= 1) {
      scene.remove(ripple);
      ripple.material.dispose();
      ripples.splice(i, 1);
    }
  }
  controls.update();
  renderer.render(scene, camera);
  if (!sceneHasRendered) {
    sceneHasRendered = true;
    window.markSceneAvailable?.();
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  } else if (animationFrameId === null) {
    clock.getDelta();
    animate();
  }
});

syncRideButton();
syncDriftButton();
syncFullscreenButton();
animate();
