import * as THREE from "three";
import { buildCubePet, CUBE_PET_NAMES } from "/cube-pets.js";

// The line, far to near: [across 0-1, up from bottom 0-1, pet height].
// It comes in from above the stage and snakes down to the goat, lower left.
const ROUTE = [
  [0.90, 1.08, 0.042],
  [0.87, 0.90, 0.052],
  [0.74, 0.76, 0.065],
  [0.50, 0.71, 0.078],
  [0.30, 0.63, 0.092],
  [0.44, 0.54, 0.108],
  [0.78, 0.46, 0.128],
  [0.88, 0.33, 0.155],
  [0.70, 0.25, 0.185],
];
const SPACING = 1.6; // gap between pets, in pet heights
const TALL_SPACING = 1.25;
const LEAD = 0.9; // open space between the goat and the first pet
const TILT = 0.34; // look slightly down on the pets

const host = document.getElementById("kvParade");

// Wide screens: the title stands inside the scene. A pet smaller (farther) than
// a word's depth passes behind it; a bigger one passes in front.
const WORD_DEPTH = [0.06, 0.125]; // KIDS, VILLAGE, as pet heights
const title = document.querySelector(".kv-title");

// Wide route: in from the top, slanting down through the gap between the words
// (behind VILLAGE, in front of KIDS), then round to the goat.
// x and y are the middle of the gap, as fractions of the stage.
function wideRoute(x, y) {
  return [
    [0.97, 1.16, 0.042],
    [0.955, y + 0.18, 0.05],
    // Run along behind VILLAGE, high enough for heads to peek over the letters.
    [x + 0.43, y + 0.085, 0.062],
    [x + 0.3, y + 0.075, 0.07],
    [x + 0.14, y + 0.045, 0.076],
    [x, y, 0.082],
    [x - 0.12, y - 0.1, 0.095],
    [0.3, y - 0.23, 0.108],
    [0.46, y - 0.34, 0.124],
    [0.76, y - 0.34, 0.142],
    [0.89, 0.26, 0.16],
    [0.7, 0.16, 0.185],
  ];
}

// Tall screens: KIDS over VILLAGE, left aligned. The line weaves down beside
// KIDS, walks the top of VILLAGE like a ledge, then goes over the edge in front.
const TALL_DEPTH = [0.09, 0.058]; // KIDS, VILLAGE, as pet heights

// k is where KIDS ends across the stage; y is the ledge (top of VILLAGE).
function tallRoute(k, y) {
  return [
    [0.92, 1.12, 0.04],
    [0.82, y + 0.17, 0.047],
    [k - 0.05, y + 0.085, 0.055],
    // The ledge: dead flat along the top of VILLAGE, then straight over at the E.
    [k + 0.02, y + 0.006, 0.062],
    [k + 0.1, y, 0.065],
    [0.72, y, 0.068],
    [0.86, y, 0.072],
    [0.89, y - 0.035, 0.078],
    [0.85, y - 0.095, 0.09],
    [0.68, y - 0.17, 0.11],
    [0.47, y - 0.25, 0.128],
    [0.66, 0.41, 0.15],
    [0.86, 0.3, 0.178],
  ];
}

const SPIN_SECONDS = 1.1;
const rand = (min, max) => min + Math.random() * (max - min);
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

function play(pet, name) {
  const next = pet.actions[name];
  if (pet.current === next) return;
  next.reset().setEffectiveWeight(1).fadeIn(0.25).play();
  pet.current?.fadeOut(0.25);
  pet.current = next;
}

function setAct(pet, act, seconds, clip = "idle") {
  pet.act = act;
  pet.timer = seconds;
  play(pet, clip);
}

// Something to do while waiting. Most of the time: just stand there.
function nextAct(pet, behind) {
  const roll = Math.random();
  if (pet.act === "camera" && roll < 0.4) {
    // Spin while still facing the camera, then go back to waiting.
    setAct(pet, "spin", SPIN_SECONDS);
    pet.atCamera = true;
    return;
  }
  if (pet.act !== "ahead") {
    setAct(pet, "ahead", rand(3, 9));
  } else if (roll < 0.34) {
    setAct(pet, "camera", rand(2.2, 3.8), Math.random() < 0.5 ? "wave" : "idle");
  } else if (roll < 0.72 && behind?.act === "ahead") {
    const seconds = rand(3, 5);
    setAct(pet, "chat", seconds, "positive");
    setAct(behind, "listen", seconds, "tilt");
  } else if (roll < 0.9) {
    setAct(pet, "spin", SPIN_SECONDS);
    pet.atCamera = false;
  } else {
    setAct(pet, "ahead", rand(2, 5));
  }
}

function buildRoute(width, height, front, words) {
  // Wide screens bring the camera in a little, so the pets grow with the goat.
  const base = Math.min(height, width * 1.25) * (words?.wide ? 0.96 : 1);
  // Aim the pets' middles, not their feet, at the gap between the words.
  let line = ROUTE;
  if (words?.wide) line = wideRoute(words.x / width, (words.y - base * 0.04) / height);
  else if (words) line = tallRoute(words.kidsEnd / width, words.ledge / height);
  // The line ends just behind the goat, wherever its width puts that.
  const end = [
    [front + 0.24, 0.14, 0.215],
    [front, 0.075, 0.24],
  ];
  const curve = new THREE.CatmullRomCurve3(
    [...line, ...end].map(([u, v, s]) => new THREE.Vector3(u * width, v * height, s * base)),
  );
  // Measure the path in pet heights, so far pets bunch and slow down on screen.
  const points = curve.getSpacedPoints(600);
  const marks = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    marks.push(marks[i - 1] + Math.hypot(b.x - a.x, b.y - a.y) / ((a.z + b.z) / 2));
  }
  return { points, marks, length: marks[marks.length - 1] };
}

function sample(route, distance) {
  const { points, marks } = route;
  let i = 1;
  while (i < marks.length - 1 && marks[i] < distance) i += 1;
  const t = (distance - marks[i - 1]) / (marks[i] - marks[i - 1] || 1);
  const a = points[i - 1];
  const b = points[i];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    size: a.z + (b.z - a.z) * t,
    // Pets face +Z; screen "up" means walking away from the viewer.
    yaw: Math.atan2(b.x - a.x, -(b.y - a.y) * 1.8),
  };
}

// Push the pets' colour up to sit with the rich background (1 = as modelled).
const SATURATION = 1.6;

function enrich(material) {
  if (material.userData.enriched) return;
  material.userData.enriched = true;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
      float grey = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      gl_FragColor.rgb = clamp(mix(vec3(grey), gl_FragColor.rgb, ${SATURATION.toFixed(2)}), 0.0, 1.0);`,
    );
  };
  material.needsUpdate = true;
}

async function start() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.prepend(canvas);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x8a3420, 1.6));
  const key = new THREE.DirectionalLight(0xfff1e0, 1.7);
  key.position.set(1.4, 2.4, 2.2);
  scene.add(key);
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 40000);
  camera.position.z = 20000;

  await document.fonts.ready;
  const words = [...title.querySelectorAll("span")];
  let signs = [];

  // Paint each word where the page laid it out, onto a flat card in the scene.
  const hangTitle = (width, height, base) => {
    for (const sign of signs) {
      scene.remove(sign);
      sign.material.map.dispose();
      sign.material.dispose();
      sign.geometry.dispose();
    }
    signs = [];
    const wide = window.matchMedia("(orientation: landscape)").matches;
    const depth = wide ? WORD_DEPTH : TALL_DEPTH;
    title.classList.add("is-in-scene");
    let capRise = 0; // from a word's middle up to the top of its letters
    const origin = host.getBoundingClientRect();
    const boxes = words.map((word) => word.getBoundingClientRect());
    words.forEach((word, i) => {
      const box = boxes[i];
      const style = getComputedStyle(word);
      const size = parseFloat(style.fontSize);
      const pad = size * 0.25;
      const w = box.width + pad * 2;
      const h = box.height + pad * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const card = document.createElement("canvas");
      card.width = Math.ceil(w * dpr);
      card.height = Math.ceil(h * dpr);
      const ink = card.getContext("2d");
      ink.scale(dpr, dpr);
      ink.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      ink.fillStyle = "#fff3e0";
      ink.shadowColor = "rgba(90, 10, 14, 0.55)";
      ink.shadowBlur = 18 * dpr;
      ink.shadowOffsetY = 3 * dpr;
      ink.fillText(word.textContent.toUpperCase(), w / 2, h / 2);
      capRise = ink.measureText(word.textContent.toUpperCase()).actualBoundingBoxAscent;
      const map = new THREE.CanvasTexture(card);
      map.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02 }),
      );
      sign.position.set(
        box.left - origin.left + box.width / 2,
        height - (box.top - origin.top + box.height / 2),
        depth[i] * base * 40,
      );
      scene.add(sign);
      signs.push(sign);
    });
    // Measured from the stage's lower left.
    const up = (pageY) => height - (pageY - origin.top);
    return {
      wide,
      // Wide: the middle of the gap between the words.
      x: (boxes[0].right + boxes[1].left) / 2 - origin.left,
      y: up((boxes[0].top + boxes[0].bottom) / 2),
      // Tall: where KIDS ends, and the top of VILLAGE.
      kidsEnd: boxes[0].right - origin.left,
      ledge: up((boxes[1].top + boxes[1].bottom) / 2) + capRise,
    };
  };

  let route;
  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.right = width;
    camera.top = height;
    camera.updateProjectionMatrix();
    const goat = host.querySelector(".kv-parade-goat");
    const goatWidth = goat.offsetWidth || Math.min(height * 0.43, width * 0.55);
    const wide = window.matchMedia("(orientation: landscape)").matches;
    const base = Math.min(height, width * 1.25) * (wide ? 0.96 : 1);
    const words = hangTitle(width, height, base);
    route = buildRoute(width, height, (goat.offsetLeft + goatWidth * 0.98) / width, words);
  };
  resize();

  const names = CUBE_PET_NAMES.filter((name) => name !== "animal-goat")
    .map((name) => [Math.random(), name])
    .sort((a, b) => a[0] - b[0])
    .map(([, name]) => name);
  const pets = await Promise.all(names.map((name) => buildCubePet(name)));
  pets.forEach((pet) => {
    pet.pivot.traverse((node) => {
      if (node.isMesh) [node.material].flat().forEach(enrich);
    });
    pet.holder = new THREE.Group();
    pet.holder.rotation.x = TILT;
    pet.holder.add(pet.pivot);
    pet.pivot.position.set(0, pet.centerY, 0);
    // Waiting in line: everyone idles, each at its own moment in the loop.
    const idle = pet.actions.idle.reset().play();
    idle.time = Math.random() * idle.getClip().duration;
    pet.current = idle;
    pet.act = "ahead";
    pet.timer = rand(0.5, 9);
    pet.turn = 0; // yaw away from facing up the line
    scene.add(pet.holder);
  });

  const draw = (dt) => {
    const gap = window.matchMedia("(orientation: landscape)").matches ? SPACING : TALL_SPACING;
    // A resize changes how long the route is, so it changes how many pets fit.
    const count = Math.min(pets.length, Math.floor((route.length - LEAD) / gap));
    pets.forEach((pet, i) => {
      pet.holder.visible = i < count;
      if (i >= count) return;
      // Pet 0 is first in line, a little way behind the goat.
      const at = sample(route, route.length - LEAD - i * gap);
      // Nearer (bigger) pets draw in front.
      pet.holder.position.set(at.x, at.y, at.size * 40);
      pet.holder.scale.setScalar(at.size / 0.82);
      if (!still) {
        pet.timer -= dt;
        if (pet.timer <= 0) nextAct(pet, i + 1 < count ? pets[i + 1] : null);
      }
      let turn = 0;
      if (pet.act === "camera" || (pet.act === "spin" && pet.atCamera)) turn = wrap(-at.yaw);
      if (pet.act === "chat") turn = Math.PI;
      const ease = 1 - Math.exp(-dt * 5);
      pet.turn += (turn - pet.turn) * ease;
      // One full turn on the spot, easing in and out.
      let spin = 0;
      if (pet.act === "spin") {
        const t = Math.min(1, Math.max(0, 1 - pet.timer / SPIN_SECONDS));
        spin = Math.PI * 2 * t * t * (3 - 2 * t);
      }
      pet.pivot.rotation.set(0, at.yaw + pet.turn + spin, 0);
      pet.mixer.update(dt);
    });
    renderer.render(scene, camera);
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  new ResizeObserver(() => {
    resize();
    draw(0);
  }).observe(host);
  draw(0);
  if (still) return;

  const clock = new THREE.Clock();
  let frame = 0;
  const tick = () => {
    frame = requestAnimationFrame(tick);
    draw(Math.min(clock.getDelta(), 0.05));
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      clock.getDelta();
      tick();
    }
  }).observe(host);
}

if (host && window.WebGLRenderingContext) {
  start().catch((err) => console.warn("Parade could not start", err));
}
