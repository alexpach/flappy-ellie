import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';

const sphere = new THREE.SphereGeometry(1, 24, 16);
const snow = makeToonMaterial(0xdedbed, { emissive: 0xfff4ff, emissiveIntensity: 0.5 });
const charcoal = makeToonMaterial(0x373141);
const cocoa = makeToonMaterial(0x795954);
const blush = new THREE.MeshBasicMaterial({ color: 0xffafb6 });
const ink = new THREE.MeshBasicMaterial({ color: 0x201b28 });
const white = new THREE.MeshBasicMaterial({ color: 0xffffff });

function oval(parent, material, position, scale, outline = false) {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  if (outline) addCartoonOutline(mesh, outline);
  parent.add(mesh);
  return mesh;
}

// Shape the down as a single scalloped surface so there's no ink between tufts.
function makePlumage() {
  const geo = new THREE.SphereGeometry(1, 96, 56);
  const vertices = geo.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);
    const angle = Math.atan2(x, z);
    const fluff = Math.sin(13 * angle + 3 * y) * Math.sin(16 * y) +
      0.7 * Math.cos(19 * angle - 5 * y) * Math.cos(12 * y);
    const radius = 1 + 0.019 * fluff * (1 - y * y) * THREE.MathUtils.smoothstep(z, -0.85, -0.2);
    const width = 1 - 0.07 * y;
    vertices.setXYZ(i, x * width * radius, y * radius, z * width * radius);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeWing(side) {
  const pivot = new THREE.Group();
  // Dark flight feathers with a white trailing edge and warm shoulder patch.
  for (let i = 0; i < 4; i++) {
    const tip = oval(pivot, i === 3 ? snow : charcoal,
      [side * (0.48 - i * 0.044), -0.015, -0.11 + i * 0.12],
      [0.33 - i * 0.024, 0.053, 0.098], [1.06, 1.32, 1.14]);
    tip.rotation.y = side * (0.05 - i * 0.18);
  }
  const wing = oval(pivot, cocoa, [side * 0.225, 0.02, 0.04],
    [0.36, 0.103, 0.27], [1.05, 1.16, 1.07]);
  wing.castShadow = true;
  oval(pivot, snow, [side * 0.13, 0.048, 0.01], [0.29, 0.11, 0.24]);
  return pivot;
}

function makeBeak() {
  const beak = new THREE.Group();
  for (const upper of [true, false]) {
    const geo = new THREE.ConeGeometry(0.095, upper ? 0.21 : 0.17, 12);
    geo.rotateX(-Math.PI / 2);
    const bill = new THREE.Mesh(geo, upper ? charcoal : ink);
    bill.position.set(0, upper ? 0.014 : -0.018, -0.06);
    bill.scale.y = upper ? 0.63 : 0.4;
    beak.add(bill);
  }
  return beak;
}

export class CartoonBird {
  constructor() {
    this.flapAnim = 0;
    this.exploded = false;
    this.cameraMode = '3rd';
    this.fpRig = new THREE.Group();
    this.bodyGroup = new THREE.Group();

    this.fpBeak = makeBeak();
    this.fpBeak.position.set(0, -0.46, -0.82);
    this.fpBeak.scale.set(0.94, 1, 1.45);
    this.fpRig.add(this.fpBeak);
    oval(this.fpBeak, snow, [0, -0.1, 0.075], [0.147, 0.152, 0.084], 1.05);
    this.fpWings = new THREE.Group();
    this.fpRig.add(this.fpWings);

    const body = new THREE.Mesh(makePlumage(), snow);
    body.scale.set(0.64, 0.635, 0.7);
    body.castShadow = true;
    addCartoonOutline(body, 1.047);
    this.bodyGroup.add(body);

    // A little windswept crown, tucked into the round white head.
    for (const side of [-1, 1]) {
      const tuft = oval(this.bodyGroup, snow, [side * 0.077, 0.578, -0.04],
        [0.102, 0.122, 0.18], 1.1);
      tuft.rotation.set(-0.52, side * 0.24, -0.32);
    }

    this.beak = makeBeak();
    this.beak.position.set(0, 0.045, -0.683);
    this.bodyGroup.add(this.beak);
    this.eyes = [];
    this.wings = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.386, 0.139, -0.524);
      eye.rotation.y = -side * 0.72;
      this.bodyGroup.add(eye);
      oval(eye, ink, [0, 0, 0], [0.094, 0.107, 0.072]);
      oval(eye, white, [0.024, 0.038, -0.063], [0.03, 0.03, 0.02]);
      oval(eye, white, [-0.027, -0.028, -0.068], [0.013, 0.013, 0.009]);
      this.eyes.push(eye);

      const cheek = oval(this.bodyGroup, blush, [side * 0.473, -0.027, -0.469],
        [0.104, 0.055, 0.024]);
      cheek.rotation.y = -side * 0.87;
      oval(this.bodyGroup, charcoal, [side * 0.153, -0.596, 0.075], [0.067, 0.05, 0.115]);

      const wing = makeWing(side);
      wing.position.set(side * 0.51, -0.022, 0.08);
      this.bodyGroup.add(wing);
      const fpWing = wing.clone();
      fpWing.position.set(side * 0.6, -0.36, -0.86);
      fpWing.traverse((part) => { part.castShadow = false; });
      this.fpWings.add(fpWing);
      this.wings.push({ side, wing, fpWing });
    }

    // The Shima-enaga's long black tail has white outer feathers.
    this.tail = new THREE.Group();
    this.tail.position.set(0, -0.12, 0.49);
    for (const side of [-1, 1]) {
      const edge = oval(this.tail, snow, [side * 0.113, -0.016, 0.515],
        [0.078, 0.048, 0.567], [1.16, 1.28, 1.03]);
      edge.rotation.y = side * 0.075;
    }
    oval(this.tail, charcoal, [0, 0.005, 0.59], [0.113, 0.056, 0.66], [1.1, 1.2, 1.025]);
    this.bodyGroup.add(this.tail);
    this._syncVisibility();
  }

  _syncVisibility() {
    this.fpRig.visible = !this.exploded && this.cameraMode === '1st';
    this.bodyGroup.visible = !this.exploded && this.cameraMode !== '1st';
  }

  setExploded(exploded) {
    this.exploded = exploded;
    this._syncVisibility();
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    this._syncVisibility();
  }

  triggerFlap() {
    this.flapAnim = 1;
  }

  update(dt, elapsed, velocityY, isIdle) {
    if (this.exploded) return;
    this.flapAnim = Math.max(0, this.flapAnim - dt * 4.2);

    let wingAngle;
    if (isIdle) {
      wingAngle = Math.sin(elapsed * 7.5) * 0.44;
    } else if (this.flapAnim > 0) {
      wingAngle = Math.sin((1 - this.flapAnim) * Math.PI * 1.45) * 1.02 - 0.15;
    } else {
      wingAngle = THREE.MathUtils.clamp(-velocityY * 0.036, -0.32, 0.48) +
        Math.sin(elapsed * 9) * 0.045;
    }

    for (const { side, wing, fpWing } of this.wings) {
      wing.rotation.z = side * wingAngle * 1.18;
      fpWing.rotation.z = side * (wingAngle * 0.85 + 0.15);
      fpWing.rotation.y = -side * (0.28 + Math.max(0, wingAngle) * 0.15);
      fpWing.position.y = -0.36 + wingAngle * 0.14;
    }

    const chirp = Math.sin(this.flapAnim * Math.PI);
    for (const beak of [this.beak, this.fpBeak]) {
      beak.children[0].rotation.x = chirp * 0.16;
      beak.children[1].rotation.x = -chirp * 0.32;
    }
    this.fpBeak.position.y = -0.46 + Math.sin(elapsed * 5) * 0.008 - this.flapAnim * 0.03;
    this.tail.rotation.x = 0.21 + 0.12 * wingAngle;
    const blink = THREE.MathUtils.smoothstep(Math.abs(elapsed % 3.7 - 3.5), 0, 0.09);
    for (const eye of this.eyes) eye.scale.y = 0.08 + 0.92 * blink;
  }
}
