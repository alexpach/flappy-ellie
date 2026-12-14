import * as THREE from 'three';

let cachedGradient3 = null;
let cachedGradient4 = null;

/**
 * Creates a crisp nearest-filtered DataTexture for MeshToonMaterial cel-shading.
 */
export function getToonGradient(bands = 4) {
  if (bands === 3 && cachedGradient3) return cachedGradient3;
  if (bands === 4 && cachedGradient4) return cachedGradient4;

  const data = new Uint8Array(bands * 4);
  const values =
    bands === 3 ? [95, 185, 255] : [80, 145, 210, 255];

  for (let i = 0; i < bands; i++) {
    const v = values[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, bands, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  if (bands === 3) cachedGradient3 = tex;
  if (bands === 4) cachedGradient4 = tex;
  return tex;
}

export const OUTLINE_COLOR = 0x1e1933;

const sharedOutlineMaterials = new Map();

export function getOutlineMaterial(color = OUTLINE_COLOR) {
  if (!sharedOutlineMaterials.has(color)) {
    sharedOutlineMaterials.set(
      color,
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.BackSide,
      })
    );
  }
  return sharedOutlineMaterials.get(color);
}

/**
 * Helper to create a vibrant cel-shaded MeshToonMaterial.
 */
export function makeToonMaterial(color, options = {}) {
  const { bands = 4, emissive = 0x000000, emissiveIntensity = 0, ...rest } = options;
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(bands),
    emissive,
    emissiveIntensity,
    ...rest,
  });
}

/**
 * Adds a crisp inverted-hull cartoon ink outline to a mesh.
 */
export function addCartoonOutline(mesh, scale = 1.06, color = OUTLINE_COLOR) {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial(color));
  if (typeof scale === 'number') {
    outline.scale.setScalar(scale);
  } else {
    outline.scale.set(scale[0], scale[1], scale[2]);
  }
  outline.renderOrder = -1;
  mesh.add(outline);
  return outline;
}
