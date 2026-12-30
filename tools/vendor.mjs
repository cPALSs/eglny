// Copies the browser libraries this site serves from node_modules into vendor/ (committed, so Pages needs no build).
// After changing a version in package.json: pnpm install && pnpm run vendor, then commit vendor/.
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const copy = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(join("node_modules", from), to, { recursive: true });
};

copy("three/build/three.module.js", "vendor/three/three.module.js");
copy("three/examples/jsm/loaders/GLTFLoader.js", "vendor/three/loaders/GLTFLoader.js");
copy("three/examples/jsm/utils/BufferGeometryUtils.js", "vendor/three/utils/BufferGeometryUtils.js");
copy("three/examples/jsm/utils/SkeletonUtils.js", "vendor/three/utils/SkeletonUtils.js");
copy("three/examples/jsm/libs/draco/gltf", "vendor/three/draco/gltf");
copy("three/LICENSE", "vendor/three/LICENSE");
copy("maplibre-gl/dist/maplibre-gl.js", "vendor/maplibre-gl/maplibre-gl.js");
copy("maplibre-gl/dist/maplibre-gl.css", "vendor/maplibre-gl/maplibre-gl.css");
copy("maplibre-gl/LICENSE.txt", "vendor/maplibre-gl/LICENSE.txt");
copy("canvas-confetti/dist/confetti.browser.js", "vendor/canvas-confetti/confetti.browser.js");

// Google 3D tiles for /map and /layout. three stays external so the page and the renderer share one copy.
await build({
  stdin: {
    contents: `
      export { TilesRenderer } from "3d-tiles-renderer";
      export * as plugins from "3d-tiles-renderer/plugins";
      export { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  minify: true,
  legalComments: "eof",
  outfile: "vendor/3d-tiles/3d-tiles.js",
  plugins: [{
    name: "shared-three",
    setup(b) {
      b.onResolve({ filter: /^three$/ }, () => ({ path: "/vendor/three/three.module.js", external: true }));
    },
  }],
});
