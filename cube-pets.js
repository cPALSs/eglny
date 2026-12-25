import * as THREE from "three";
import { GLTFLoader } from "/vendor/three/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "/vendor/three/utils/SkeletonUtils.js";

const PETS = [
  "animal-axolotl",
  "animal-beaver",
  "animal-bee",
  "animal-beetle",
  "animal-buffalo",
  "animal-bunny",
  "animal-cat",
  "animal-caterpillar",
  "animal-chick",
  "animal-cow",
  "animal-crab",
  "animal-crystal-golem",
  "animal-deer",
  "animal-dog",
  "animal-donkey",
  "animal-dragon",
  "animal-eagle",
  "animal-elephant",
  "animal-fish",
  "animal-fox",
  "animal-giraffe",
  "animal-goat",
  "animal-hamster",
  "animal-hog",
  "animal-hyena",
  "animal-jackalope",
  "animal-koala",
  "animal-lion",
  "animal-mallard",
  "animal-monkey",
  "animal-mouse",
  "animal-panda",
  "animal-parrot",
  "animal-penguin",
  "animal-pig",
  "animal-platypus",
  "animal-polar",
  "animal-raccoon",
  "animal-skunk",
  "animal-squirrel",
  "animal-tapir",
  "animal-tiger",
  "animal-unicorn",
  "animal-yeti",
  "animal-zebra",
];

export const CUBE_PET_NAMES = PETS;

const BAG_KEY = "eglny-cube-pet-bag-v3";
const loader = new GLTFLoader();
const modelCache = new Map();
let bag = [];
let lastPicked = null;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pickCount() {
  return 1 + Math.floor(Math.random() * 3);
}

function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function readBag() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(BAG_KEY) || "[]");
    if (Array.isArray(stored)) bag = stored.filter((name) => PETS.includes(name));
  } catch {
    bag = [];
  }
}

function writeBag() {
  try {
    sessionStorage.setItem(BAG_KEY, JSON.stringify(bag));
  } catch {
    /* ignore quota / private mode */
  }
}

function drawPetName() {
  if (!bag.length) {
    readBag();
  }
  if (!bag.length) {
    bag = shuffle(PETS);
    if (bag.length > 1 && bag[bag.length - 1] === lastPicked) {
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
  }
  lastPicked = bag.pop();
  writeBag();
  return lastPicked;
}

function loadPet(name) {
  if (!modelCache.has(name)) {
    modelCache.set(name, loader.loadAsync(`/assets/cube-pets/${name}.glb`));
  }
  return modelCache.get(name);
}

function clip(gltf, name) {
  return gltf.animations.find((item) => item.name === name) ?? gltf.animations[0];
}

function fitPet(root, targetHeight) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const scale = targetHeight / Math.max(size.y, 0.001);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= fitted.min.y;
  return new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
}

function createStage(section, className = "home-rule-pets") {
  const layer = document.createElement("div");
  layer.className = className;
  layer.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  layer.appendChild(canvas);
  section.appendChild(layer);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  // Straight-on camera so a Z detour stays on the rule instead of climbing the canvas.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(0, 0, 4);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x3a2218, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(1.4, 2.4, 2.2);
  scene.add(key);

  return { layer, canvas, renderer, scene, camera, pets: [], width: 1, height: 1 };
}

function resizeStage(stage) {
  const width = Math.max(1, stage.layer.clientWidth);
  const height = Math.max(1, stage.layer.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  stage.renderer.setPixelRatio(dpr);
  stage.renderer.setSize(width, height, false);
  const aspect = width / height;
  const viewH = 1;
  stage.camera.left = (-viewH * aspect) / 2;
  stage.camera.right = (viewH * aspect) / 2;
  stage.camera.top = viewH;
  stage.camera.bottom = 0;
  stage.camera.updateProjectionMatrix();
  stage.width = width;
  stage.height = height;
  stage.worldHalf = (viewH * aspect) / 2;
}

function setAction(pet, name) {
  const next = pet.actions[name];
  if (!next || pet.current === next) return;
  next.reset().setEffectiveWeight(1).fadeIn(0.15).play();
  if (pet.current) pet.current.fadeOut(0.15);
  pet.current = next;
}

function shortestAngle(from, to) {
  let delta = to - from;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

function facingViewer(pet) {
  return pet.mode === "rest" && Math.abs(pet.z) < 0.08 && Math.abs(shortestAngle(pet.yaw, 0)) < 0.2;
}

function targetYaw(pet) {
  // Kenney cube pets face +Z. Resting pets turn toward the viewer.
  if (pet.mode === "rest" && Math.abs(pet.zTarget) < 0.04 && Math.abs(pet.z) < 0.08) {
    return 0;
  }
  const vx = pet.mode === "run" ? pet.dir : 0;
  const vz = pet.zTarget - pet.z;
  if (Math.abs(vx) < 0.02 && Math.abs(vz) < 0.02) {
    return pet.mode === "rest" ? 0 : pet.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  return Math.atan2(vx, vz);
}

function clearFlourish(pet) {
  pet.flourish = null;
  pet.flourishT = 0;
  pet.hop = 0;
  pet.roll = 0;
}

function travelYaw(pet) {
  return pet.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
}

function syncAction(pet) {
  if (pet.mode === "rest") {
    if (pet.flourish) return;
    setAction(pet, "idle");
    return;
  }
  // Run only after turning away from the viewer onto the travel heading.
  const facingTravel = Math.abs(shortestAngle(pet.yaw, travelYaw(pet))) < 0.4;
  const facingViewerNow = Math.abs(shortestAngle(pet.yaw, 0)) < 0.45;
  setAction(pet, facingTravel && !facingViewerNow ? "run" : "idle");
}

function startRun(pet) {
  pet.mode = "run";
  pet.timer = rand(1.4, 3.8);
  if (Math.random() < 0.35) pet.dir *= -1;
  pet.runLeapWait = rand(0.45, 1.3);
  clearFlourish(pet);
  setAction(pet, "idle");
}

function stepRunLeap(pet, dt) {
  if (pet.flourish === "run-leap") {
    pet.flourishT += dt;
    const t = Math.min(1, pet.flourishT / pet.flourishDur);
    pet.hop = Math.sin(Math.PI * t) * 0.16;
    pet.roll = 0;
    if (t >= 1) {
      pet.flourish = null;
      pet.flourishT = 0;
      pet.hop = 0;
      pet.runLeapWait = rand(1.1, 2.6);
    }
    return;
  }
  if (pet.flourish) return;
  pet.runLeapWait -= dt;
  const facingTravel = Math.abs(shortestAngle(pet.yaw, travelYaw(pet))) < 0.4;
  const facingViewerNow = Math.abs(shortestAngle(pet.yaw, 0)) < 0.45;
  if (pet.runLeapWait <= 0 && facingTravel && !facingViewerNow && pet.timer > 0.45) {
    pet.flourish = "run-leap";
    pet.flourishT = 0;
    pet.flourishDur = 0.5;
  }
}

function startRest(pet) {
  pet.mode = "rest";
  pet.timer = rand(2.4, 4.2);
  pet.zTarget = 0;
  pet.flourishWait = rand(0.35, 0.9);
  clearFlourish(pet);
  setAction(pet, "idle");
}

function rollRadius(pet) {
  return Math.max(pet.centerY || 0.32, 0.28) * 0.5;
}

function rollTravel(pet) {
  return Math.PI * 2 * rollRadius(pet);
}

function rollInset(pet) {
  const halfW = (pet.sizeX || 0.7) / 2;
  const halfH = (pet.sizeY || 0.82) / 2;
  return Math.max(pet.margin, Math.hypot(halfW, halfH) + 0.04);
}

function canRoll(pet, half, rollDir) {
  const limit = half - rollInset(pet);
  if (limit <= 0) return false;
  const endX = pet.x - rollDir * rollTravel(pet);
  return endX >= -limit && endX <= limit;
}

function chooseRollDir(pet, half) {
  const preferred = Math.random() < 0.5 ? -1 : 1;
  if (canRoll(pet, half, preferred)) return preferred;
  if (canRoll(pet, half, -preferred)) return -preferred;
  return 0;
}

function startFlourish(pet, half) {
  const rollDir = Math.random() < 0.55 ? 0 : chooseRollDir(pet, half);
  pet.flourish = rollDir ? "roll" : "leap";
  pet.flourishT = 0;
  pet.flourishDur = pet.flourish === "leap" ? 0.62 : 1.15;
  pet.rollDir = rollDir || 1;
  setAction(pet, pet.flourish === "leap" ? "positive" : "dance");
}

function stepFlourish(pet, dt, half) {
  if (pet.mode !== "rest" || Math.abs(pet.z) > 0.08) {
    if (pet.flourish) clearFlourish(pet);
    return;
  }
  if (!pet.flourish) {
    pet.flourishWait -= dt;
    if (pet.flourishWait <= 0 && facingViewer(pet) && pet.timer > 1.4) {
      startFlourish(pet, half);
    }
    return;
  }
  pet.flourishT += dt;
  const t = Math.min(1, pet.flourishT / pet.flourishDur);
  if (pet.flourish === "leap") {
    pet.hop = Math.sin(Math.PI * t) * 0.12;
    pet.roll = 0;
  } else {
    // Full turn: side, back, other side, then feet, rolling along the rule.
    const prevRoll = pet.roll;
    pet.hop = 0;
    pet.roll = pet.rollDir * t * Math.PI * 2;
    pet.x -= (pet.roll - prevRoll) * rollRadius(pet);
  }
  if (t >= 1) {
    clearFlourish(pet);
    pet.flourishWait = rand(0.8, 1.8);
    setAction(pet, "idle");
  }
}

export async function buildCubePet(name, pose = null) {
  const gltf = await loadPet(name);
  const root = cloneSkinned(gltf.scene);
  root.rotation.order = "YXZ";
  const size = fitPet(root, 0.82);
  root.updateMatrixWorld(true);
  const fittedBox = new THREE.Box3().setFromObject(root);
  const centerY = (fittedBox.min.y + fittedBox.max.y) / 2;
  const fitX = root.position.x;
  const fitY = root.position.y;
  const fitZ = root.position.z;
  const pivot = new THREE.Group();
  pivot.rotation.order = "YXZ";
  pivot.add(root);
  root.position.y -= centerY;
  let bodyMesh = null;
  const legs = [];
  const headMeshes = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name === "body") bodyMesh = obj;
    if (obj.name.startsWith("leg")) legs.push(obj);
    if (obj.name !== "body" && !obj.name.startsWith("leg") && !obj.name.includes("wing") && obj.name !== "tail") {
      headMeshes.push(obj);
    }
  });
  const mixer = new THREE.AnimationMixer(root);
  const actions = {
    static: mixer.clipAction(clip(gltf, "static")),
    idle: mixer.clipAction(clip(gltf, "idle")),
    run: mixer.clipAction(clip(gltf, "run")),
    eat: mixer.clipAction(clip(gltf, "eat")),
    dance: mixer.clipAction(clip(gltf, "dance")),
    positive: mixer.clipAction(clip(gltf, "positive")),
    wave: mixer.clipAction(clip(gltf, "wave")),
    tilt: mixer.clipAction(clip(gltf, "head-tilt")),
  };
  Object.values(actions).forEach((action) => {
    action.enabled = true;
    action.setLoop(THREE.LoopRepeat, Infinity);
  });
  const pet = {
    name,
    root,
    pivot,
    bodyMesh,
    bodyCore: null,
    headMeshes,
    torsoBox: null,
    legs,
    centerY,
    sizeX: size.x,
    sizeY: size.y,
    mixer,
    actions,
    current: null,
    dir: 1,
    x: 0,
    z: 0,
    zTarget: 0,
    fitX,
    fitY,
    fitZ,
    yaw: 0,
    hop: 0,
    roll: 0,
    flourish: null,
    flourishT: 0,
    flourishDur: 0,
    flourishWait: rand(0.4, 1.2),
    runLeapWait: rand(0.6, 1.8),
    rollDir: 1,
    radius: Math.max(size.x, size.z) * 0.42,
    margin: Math.max(size.x, 0.45) * 0.55,
    mode: "rest",
    timer: 0,
    speed: rand(0.55, 0.85),
    stayBias: Math.random(),
  };
  root.position.set(pet.fitX, pet.fitY - pet.centerY, pet.fitZ);
  if (pose && actions[pose]) {
    actions[pose].reset().play();
    pet.current = actions[pose];
    mixer.update(0);
  }
  if (bodyMesh) {
    const torso = fitTorso(pet);
    pet.torsoBox = torso.box;
    pet.bodyCore = torso.mask;
  }
  return pet;
}

export function poseCubePet(pet, roll) {
  pet.mode = "rest";
  pet.yaw = 0;
  pet.z = 0;
  pet.zTarget = 0;
  pet.hop = 0;
  pet.x = 0;
  pet.roll = roll;
  applyPose(pet, 1, true);
}

async function addPets(stage, reduceMotion) {
  const count = pickCount();
  const span = stage.worldHalf * 2;
  for (let i = 0; i < count; i += 1) {
    const name = drawPetName();
    const pet = await buildCubePet(name);
    const slot = span / count;
    const x = -stage.worldHalf + slot * (i + 0.5) + rand(-slot * 0.18, slot * 0.18);
    pet.dir = Math.random() < 0.5 ? -1 : 1;
    pet.x = THREE.MathUtils.clamp(x, -stage.worldHalf + pet.margin, stage.worldHalf - pet.margin);
    pet.yaw = pet.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    pet.pivot.rotation.y = pet.yaw;
    pet.pivot.position.set(pet.x, pet.centerY, pet.z);
    stage.scene.add(pet.pivot);
    stage.pets.push(pet);
    if (reduceMotion) {
      pet.mode = "rest";
      pet.timer = Infinity;
      pet.yaw = 0;
      pet.pivot.rotation.y = 0;
      setAction(pet, "idle");
      pet.mixer.update(0);
    } else if (Math.random() < 0.45) {
      startRest(pet);
    } else {
      startRun(pet);
    }
  }
}

function advancePet(pet, dt, half) {
  pet.timer -= dt;
  if (pet.mode === "run") {
    pet.x += pet.dir * pet.speed * dt;
    const limit = half - pet.margin;
    if (pet.x > limit) {
      pet.x = limit;
      pet.dir = -1;
    } else if (pet.x < -limit) {
      pet.x = -limit;
      pet.dir = 1;
    }
    if (pet.timer <= 0) startRest(pet);
    else stepRunLeap(pet, dt);
  } else if (pet.timer <= 0) {
    startRun(pet);
  } else {
    stepFlourish(pet, dt, half);
  }
}

function stayScore(pet) {
  let score = pet.stayBias * 0.01;
  score += (1 - Math.min(1, Math.abs(pet.z))) * 10;
  if (pet.mode === "rest") score += 2;
  return score;
}

function resolveCollisions(pets) {
  for (const pet of pets) pet.zTarget = 0;
  if (pets.length < 2) return;

  const parent = pets.map((_, index) => index);
  const find = (index) => {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]];
      index = parent[index];
    }
    return index;
  };
  const join = (a, b) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent[rootB] = rootA;
  };

  for (let i = 0; i < pets.length; i += 1) {
    for (let j = i + 1; j < pets.length; j += 1) {
      const a = pets[i];
      const b = pets[j];
      const gap = Math.abs(a.x - b.x);
      const reach = a.radius + b.radius + 0.28;
      if (gap < reach) join(i, j);
    }
  }

  const groups = new Map();
  pets.forEach((pet, index) => {
    const root = find(index);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(pet);
  });

  for (const group of groups.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => stayScore(b) - stayScore(a));
    group[0].zTarget = 0;
    // Step around on Z only: toward the viewer, then farther lanes if needed.
    const lanes = [0.72, -0.72, 1.15, -1.15];
    for (let i = 1; i < group.length; i += 1) {
      group[i].zTarget = lanes[i - 1] ?? 0.72 * i;
    }
  }
}

function meshMinY(mesh, mask) {
  const pos = mesh.geometry.attributes.position;
  const v = new THREE.Vector3();
  let minY = Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    if (mask && !mask[i]) continue;
    mesh.getVertexPosition(i, v);
    mesh.localToWorld(v);
    if (v.y < minY) minY = v.y;
  }
  return minY;
}

function torsoAxisRange(pts, count, axis, step) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const value = pts[i * 3 + axis];
    if (value < min) min = value;
    if (value > max) max = value;
  }

  const crossAxis = axis === 1 ? 0 : 1;
  const slices = [];
  for (let a = min; a < max - 1e-6; a += step) {
    let n = 0;
    let crossMin = Infinity;
    let crossMax = -Infinity;
    let depthMin = Infinity;
    let depthMax = -Infinity;
    for (let i = 0; i < count; i += 1) {
      const value = pts[i * 3 + axis];
      if (value < a || value >= a + step) continue;
      n += 1;
      const cross = pts[i * 3 + crossAxis];
      const depth = pts[i * 3 + 2];
      if (cross < crossMin) crossMin = cross;
      if (cross > crossMax) crossMax = cross;
      if (depth < depthMin) depthMin = depth;
      if (depth > depthMax) depthMax = depth;
    }
    slices.push({
      a,
      n,
      cross: n ? crossMax - crossMin : 0,
      depth: n ? depthMax - depthMin : 0,
    });
  }

  // Side slices of claws and large ears stay tall in Y but shallow in Z.
  const minDepth = axis === 0 ? 0.46 : 0.32;
  const solid = (slice) => slice.n > 0 && slice.cross >= 0.4 && slice.depth >= minDepth;
  let lo = -1;
  let hi = -1;
  for (let i = 0; i < slices.length; i += 1) {
    if (!solid(slices[i])) continue;
    if (lo < 0) lo = i;
    hi = i;
  }
  if (hi < 0) return { lo: min, hi: max };

  const extend = (start, dir, solidSlice) => {
    let edge = dir > 0 ? solidSlice.a + step : solidSlice.a;
    let i = start + dir;
    const wideEnough = (slice) => slice.cross >= Math.max(0.36, solidSlice.cross * 0.62);

    // Keep the thin outer face of the solid torso. If that thin slice continues
    // upward or outward, it is an ear, horn, antenna, or crown, so stop.
    if (i >= 0 && i < slices.length && slices[i].n > 0 && wideEnough(slices[i])) {
      const slice = slices[i];
      const next = i + dir;
      const continues = next >= 0 && next < slices.length && slices[next].n > 0;
      const thin = slice.depth < Math.max(0.28, solidSlice.depth * 0.55);
      const narrow = slice.cross < 0.58;
      const wideShell = slice.cross >= 1.15 && slice.cross >= solidSlice.cross * 0.8;
      const shallowSide = axis === 0 && slice.depth < 0.46 && !wideShell;
      if (!shallowSide && (wideShell || ((!thin || !narrow) && (!thin || !continues)))) {
        edge = dir > 0 ? slice.a + step : slice.a;
        i += dir;
      }
    }

    // A wide shell can stay thin for a few slices and still be the torso.
    while (i >= 0 && i < slices.length) {
      const slice = slices[i];
      if (!(slice.n > 0 && slice.cross >= 1.15 && slice.cross >= solidSlice.cross * 0.8 && slice.depth >= 0.16)) break;
      edge = dir > 0 ? slice.a + step : slice.a;
      i += dir;
    }
    if (i >= 0 && i < slices.length && slices[i].n > 0 && slices[i].cross >= 1.15 && slices[i].cross >= solidSlice.cross * 0.72) {
      edge = dir > 0 ? slices[i].a + step : slices[i].a;
    }
    return edge;
  };

  return {
    lo: extend(lo, -1, slices[lo]),
    hi: extend(hi, 1, slices[hi]),
  };
}

function trimTorsoTop(pts, count, yHi) {
  let hi = yHi;
  for (let n = 0; n < 10; n += 1) {
    let crossMin = Infinity;
    let crossMax = -Infinity;
    let depthMin = Infinity;
    let depthMax = -Infinity;
    let found = 0;
    for (let i = 0; i < count; i += 1) {
      const y = pts[i * 3 + 1];
      if (y < hi - 0.03 || y > hi + 0.002) continue;
      found += 1;
      const x = pts[i * 3];
      const z = pts[i * 3 + 2];
      if (x < crossMin) crossMin = x;
      if (x > crossMax) crossMax = x;
      if (z < depthMin) depthMin = z;
      if (z > depthMax) depthMax = z;
    }
    if (!found) {
      hi -= 0.02;
      continue;
    }
    if (crossMax - crossMin >= 0.56 && depthMax - depthMin >= 0.3) break;
    hi -= 0.02;
  }
  // A shallow cap can still sit on the head. Drop it when the top band is
  // narrower than the torso and not deep enough to be the head itself.
  for (let n = 0; n < 4; n += 1) {
    let crossMin = Infinity;
    let crossMax = -Infinity;
    let depthMin = Infinity;
    let depthMax = -Infinity;
    let found = 0;
    for (let i = 0; i < count; i += 1) {
      const y = pts[i * 3 + 1];
      if (y < hi - 0.03 || y > hi + 0.002) continue;
      found += 1;
      const x = pts[i * 3];
      const z = pts[i * 3 + 2];
      if (x < crossMin) crossMin = x;
      if (x > crossMax) crossMax = x;
      if (z < depthMin) depthMin = z;
      if (z > depthMax) depthMax = z;
    }
    if (!found || (crossMax - crossMin >= 0.7 && depthMax - depthMin >= 0.72)) break;
    if (crossMax - crossMin >= 0.7 || depthMax - depthMin >= 0.72) break;
    hi -= 0.02;
  }

  // Ear bases can share the head-top band and hold the face a little high.
  let topMinX = Infinity;
  let topMaxX = -Infinity;
  let topMinZ = Infinity;
  let topMaxZ = -Infinity;
  let topN = 0;
  for (let i = 0; i < count; i += 1) {
    const y = pts[i * 3 + 1];
    if (y < hi - 0.02 || y > hi + 0.002) continue;
    topN += 1;
    topMinX = Math.min(topMinX, pts[i * 3]);
    topMaxX = Math.max(topMaxX, pts[i * 3]);
    topMinZ = Math.min(topMinZ, pts[i * 3 + 2]);
    topMaxZ = Math.max(topMaxZ, pts[i * 3 + 2]);
  }
  if (topN && topMaxX - topMinX >= 0.78 && topMaxZ - topMinZ >= 0.55 && topMaxZ - topMinZ < 0.8) {
    hi -= 0.03;
  }
  return hi;
}

function trimTorsoSides(pts, count, xLo, xHi, yLo, yHi) {
  const pull = (edge, dir) => {
    let next = edge;
    for (let n = 0; n < 14; n += 1) {
      let depthMin = Infinity;
      let depthMax = -Infinity;
      let found = 0;
      for (let i = 0; i < count; i += 1) {
        const x = pts[i * 3];
        const y = pts[i * 3 + 1];
        if (y < yLo - 0.01 || y > yHi + 0.01) continue;
        if (dir < 0) {
          if (x < next - 0.002 || x > next + 0.045) continue;
        } else if (x > next + 0.002 || x < next - 0.045) {
          continue;
        }
        found += 1;
        const z = pts[i * 3 + 2];
        if (z < depthMin) depthMin = z;
        if (z > depthMax) depthMax = z;
      }
      if (found && depthMax - depthMin >= 0.46) break;
      next += dir < 0 ? 0.03 : -0.03;
      if ((dir < 0 && next > xHi - 0.22) || (dir > 0 && next < xLo + 0.22)) break;
    }
    return next;
  };
  return { lo: pull(xLo, -1), hi: pull(xHi, 1) };
}

function meshPointsInBodySpace(pet, mesh, bodyInv, out) {
  const v = new THREE.Vector3();
  const count = mesh.geometry.attributes.position.count;
  for (let i = 0; i < count; i += 1) {
    mesh.getVertexPosition(i, v);
    if (mesh !== pet.bodyMesh) {
      mesh.localToWorld(v);
      v.applyMatrix4(bodyInv);
    }
    out.push(v.x, v.y, v.z);
  }
}

function fitTorso(pet) {
  const mesh = pet.bodyMesh;
  const count = mesh.geometry.attributes.position.count;
  const mask = new Uint8Array(count);
  mask.fill(1);
  if (!count) return { mask, box: null };

  pet.root.updateMatrixWorld(true);
  const bodyInv = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const bodyPts = [];
  meshPointsInBodySpace(pet, mesh, bodyInv, bodyPts);
  const torsoPts = bodyPts.slice();
  for (const head of pet.headMeshes) meshPointsInBodySpace(pet, head, bodyInv, torsoPts);

  const torsoCount = torsoPts.length / 3;
  const pts = Float32Array.from(torsoPts);
  const yRange = torsoAxisRange(pts, torsoCount, 1, 0.05);
  const xRange = torsoAxisRange(pts, torsoCount, 0, 0.06);
  let yHi = trimTorsoTop(pts, torsoCount, yRange.hi);
  // Horns, antlers, crowns, and large ears can sit in a wide top band and
  // hold the back pose above the rule. Keep the head itself as the contact.
  const topCap = {
    "animal-buffalo": 1.34,
    "animal-jackalope": 1.28,
    "animal-mouse": 1.26,
    "animal-yeti": 1.3,
  }[pet.name];
  if (topCap) yHi = Math.min(yHi, topCap);
  const xTrim = trimTorsoSides(pts, torsoCount, xRange.lo, xRange.hi, yRange.lo, yHi);
  const box = {
    xLo: xTrim.lo,
    xHi: xTrim.hi,
    yLo: yRange.lo,
    yHi,
  };

  let kept = 0;
  for (let i = 0; i < count; i += 1) {
    const x = bodyPts[i * 3];
    const y = bodyPts[i * 3 + 1];
    if (x < box.xLo - 0.004 || x > box.xHi + 0.004 || y < box.yLo - 0.004 || y > box.yHi + 0.004) {
      mask[i] = 0;
    } else {
      kept += 1;
    }
  }
  if (!kept) mask.fill(1);
  return { mask, box };
}

function torsoMinY(pet) {
  let minY = meshMinY(pet.bodyMesh, pet.bodyCore);
  if (!pet.torsoBox || !pet.headMeshes.length) return minY;

  const bodyInv = new THREE.Matrix4().copy(pet.bodyMesh.matrixWorld).invert();
  const local = new THREE.Vector3();
  const world = new THREE.Vector3();
  const box = pet.torsoBox;
  for (const mesh of pet.headMeshes) {
    const count = mesh.geometry.attributes.position.count;
    for (let i = 0; i < count; i += 1) {
      mesh.getVertexPosition(i, local);
      mesh.localToWorld(local);
      world.copy(local);
      local.applyMatrix4(bodyInv);
      if (local.x < box.xLo - 0.004 || local.x > box.xHi + 0.004 || local.y < box.yLo - 0.004 || local.y > box.yHi + 0.004) {
        continue;
      }
      if (world.y < minY) minY = world.y;
    }
  }
  return minY;
}

function feetMinY(pet) {
  let minY = Infinity;
  for (const leg of pet.legs) minY = Math.min(minY, meshMinY(leg));
  if (Number.isFinite(minY)) return minY;
  return torsoMinY(pet);
}

function applyPose(pet, dt, snap = false) {
  const follow = snap ? 1 : 1 - Math.exp(-dt * 7);
  pet.z += (pet.zTarget - pet.z) * follow;
  pet.yaw += shortestAngle(pet.yaw, targetYaw(pet)) * follow;
  pet.yaw = Math.atan2(Math.sin(pet.yaw), Math.cos(pet.yaw));
  pet.pivot.rotation.y = pet.yaw;
  pet.pivot.rotation.z = pet.roll;
  pet.pivot.position.set(pet.x, pet.centerY + pet.hop, pet.z);
  pet.root.position.set(pet.fitX, pet.fitY - pet.centerY, pet.fitZ);
  pet.pivot.updateMatrixWorld(true);

  if (Math.abs(pet.roll) > 0.001) {
    // On the feet the body stays high. Once the torso meets the rule it
    // settles down, and it rises again as the feet come back under it.
    // Ears, antlers, wings, claws, and tails may clip through the ground.
    const feetMin = feetMinY(pet);
    const bodyMin = torsoMinY(pet);
    const footWeight = Math.max(0, Math.cos(pet.roll));
    const eased = footWeight * footWeight * (3 - 2 * footWeight);
    const support = bodyMin + (Math.min(feetMin, bodyMin) - bodyMin) * eased;
    pet.pivot.position.y -= support;
    return;
  }

  const box = new THREE.Box3().setFromObject(pet.pivot);
  if (box.min.y < 0) pet.pivot.position.y -= box.min.y;
}

function stepStage(stage, dt, reduceMotion) {
  for (const pet of stage.pets) {
    pet.mixer.update(dt);
    if (!reduceMotion) advancePet(pet, dt, stage.worldHalf);
  }
  if (!reduceMotion) resolveCollisions(stage.pets);
  for (const pet of stage.pets) {
    applyPose(pet, reduceMotion ? 1 : dt);
    if (!reduceMotion) syncAction(pet);
  }
}

export async function initHomeRulePets(selector = ".home-below > .content-section") {
  const sections = [...document.querySelectorAll(selector)];
  const footer = document.querySelector(".page-wrap--festival-home ~ #site-footer .ls-footer, #site-footer .ls-footer");
  const hosts = sections.filter((section) => getComputedStyle(section).borderTopWidth !== "0px");
  if (footer && getComputedStyle(footer).borderTopWidth !== "0px") hosts.push(footer);
  const hero = document.querySelector(".festival-hero");
  const food = document.querySelector("#food");
  if (!hosts.length && !hero && !food) return;
  if (!window.WebGLRenderingContext) return;

  readBag();
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const stages = [];

  const startStage = async (host, className) => {
    try {
      const stage = createStage(host, className);
      resizeStage(stage);
      await addPets(stage, reduceMotion);
      stages.push(stage);
    } catch (err) {
      console.warn("Cube pets could not start", err);
    }
  };

  if (hero) await startStage(hero, "home-hero-pets");
  if (food) await startStage(food, "home-food-pets");
  for (const host of hosts) {
    await startStage(host);
  }

  if (!stages.length) return;

  const clock = new THREE.Clock();
  let frame = 0;
  const tick = () => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    for (const stage of stages) {
      if (stage.hidden) continue;
      stepStage(stage, dt, reduceMotion);
      stage.renderer.render(stage.scene, stage.camera);
    }
  };

  const onResize = () => {
    for (const stage of stages) resizeStage(stage);
  };
  window.addEventListener("resize", onResize);

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const stage = stages.find((item) => item.layer === entry.target);
      if (stage) stage.hidden = !entry.isIntersecting;
    }
  });
  stages.forEach((stage) => observer.observe(stage.layer));

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clock.getDelta();
  });

  tick();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", onResize);
  };
}
