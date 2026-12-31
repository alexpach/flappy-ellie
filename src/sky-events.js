import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';

const { randFloat, randInt, smoothstep } = THREE.MathUtils;
const DURATION = 5;
const colors = [0xff557e, 0xff9543, 0xffe452, 0x5ce1a0, 0x49caff, 0xac85ff];

function rainbow() {
  const group = new THREE.Group();
  const bands = colors.map((color, i) => {
    const radius = 21 - i * 1.12;
    const band = new THREE.Mesh(
      new THREE.RingGeometry(radius - 1.13, radius, 80, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color })
    );
    group.add(band);
    return band;
  });

  const puff = new THREE.SphereGeometry(1, 16, 12);
  const cloud = makeToonMaterial(0xffffff);
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const lobe = new THREE.Mesh(puff, cloud);
      lobe.position.set(side * 17.5 + i * 2.6, i === 0 ? 1.5 : 0.3, 1);
      lobe.scale.set(2.8, i === 0 ? 2.8 : 1.9, 2);
      addCartoonOutline(lobe, 1.055, 0x98b5dd);
      group.add(lobe);
    }
  }
  return { group, animate(t) {
    group.position.y = 6 + Math.sin(t * 1.5) * 0.55;
    group.scale.y = 0.82;
    const start = Math.floor(80 * smoothstep(t, 3.65, DURATION));
    const end = Math.ceil(80 * smoothstep(t, 0, 1.35));
    for (const band of bands) band.geometry.setDrawRange(start * 6, (end - start) * 6);
  } };
}

function lanterns() {
  const group = new THREE.Group();
  const paper = new THREE.SphereGeometry(1, 16, 12);
  const cap = new THREE.CylinderGeometry(0.54, 0.54, 0.23, 12);
  const trim = makeToonMaterial(0x392842);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffec8a });
  const cord = new THREE.CylinderGeometry(0.06, 0.15, 0.75, 8);
  const belt = new THREE.CylinderGeometry(1.01, 1.01, 0.27, 16);
  const shades = [0xff493d, 0xff9445, 0xff6089].map(color =>
    makeToonMaterial(color, { emissive: color, emissiveIntensity: 0.55 })
  );
  for (let i = 0; i < 16; i++) {
    const lamp = new THREE.Group();
    const bulb = new THREE.Mesh(paper, shades[i % shades.length]);
    bulb.scale.y = 1.28;
    addCartoonOutline(bulb, 1.06);
    lamp.add(bulb, new THREE.Mesh(belt, gold));
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(cap, trim);
      rim.position.y = side * 1.16;
      lamp.add(rim);
    }
    const tassel = new THREE.Mesh(cord, gold);
    tassel.position.y = -1.61;
    lamp.add(tassel);
    lamp.scale.setScalar(randFloat(0.68, 1.28));
    lamp.position.z = randFloat(-7, 8);
    group.add(lamp);
  }
  return { group, animate(t) {
    group.children.forEach((lamp, i) => {
      const side = i % 2 ? 1 : -1;
      lamp.position.x = side * (6 + (i * 7) % 18) + 1.6 * Math.sin(t * 1.5 + i);
      lamp.position.y = 2 + 5.7 * t - (i * 5) % 14;
      lamp.rotation.z = 0.16 * Math.sin(t * 2 + i);
    });
  } };
}

// A single draw call for the whole shower, including the different colors.
function shower(fireworks) {
  const group = new THREE.Group();
  const geometry = fireworks ? new THREE.OctahedronGeometry() : new THREE.SphereGeometry(1, 8, 6);
  const count = fireworks ? 180 : 150;
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);
  const item = new THREE.Object3D();
  const petals = [0xff78a8, 0xffb4cf, 0xffd8eb, 0xfff6fa];
  const seeds = Array.from({ length: count }, (_, i) => {
    const burst = Math.floor(i / 36);
    const color = fireworks ? (i % 4 ? colors[burst] : 0xfffac2) : petals[i % 4];
    mesh.setColorAt(i, new THREE.Color(color));
    return { burst, angle: i * 2.4, radius: randFloat(0.5, 1), z: randFloat(-9, 12) };
  });

  return { group, animate(t) {
    seeds.forEach(({ burst, angle, radius, z }, i) => {
      if (fireworks) {
        const age = THREE.MathUtils.clamp((t - burst * 0.81) / 1.52, 0, 1);
        const distance = radius * 8 * (1 - (1 - age) ** 3);
        const x = (burst % 2 ? -1 : 1) * (11 + (burst * 3) % 8);
        item.position.set(x + distance * Math.cos(angle),
          16 + (burst * 5) % 6 + distance * Math.sin(angle) - 4 * age ** 2, z * 0.35);
        item.rotation.set(0, 0, angle);
        const s = (1 - age) * smoothstep(age, 0, 0.08);
        item.scale.set(1.65 * s, 0.38 * s, 0.38 * s);
      } else {
        item.position.set((i * 17) % 62 - 42 + t * 6 + Math.sin(angle + t * 3),
          (i * 31) % 33 + 3 - t * 3.2 + Math.cos(angle + t * 2), z);
        item.rotation.set(t * 4 + angle, angle + t, t * 2 + angle);
        item.scale.set(0.64 * radius, 0.37 * radius, 0.14 * radius);
      }
      item.updateMatrix();
      mesh.setMatrixAt(i, item.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  } };
}

export class SkyEvents {
  constructor(scene) {
    this.root = new THREE.Group();
    scene.add(this.root);
    this.effects = [rainbow(), lanterns(), shower(true), shower(false)];
    for (const effect of this.effects) this.root.add(effect.group);
    this.reset();
  }

  reset() {
    this.nextScore = randInt(8, 15);
    this.active = null;
    for (const effect of this.effects) effect.group.visible = false;
  }

  setScore(score) {
    if (score < this.nextScore) return;
    const choices = this.effects.filter(effect => effect !== this.active);
    this.active = choices[randInt(0, choices.length - 1)];
    this.active.group.visible = true;
    this.time = 0;
    this.nextScore = score + randInt(8, 15);
  }

  update(dt, playerZ, cameraMode, aspect) {
    if (!this.active?.group.visible) return;
    this.time += dt;
    const { group, animate } = this.active;
    if (this.time >= DURATION) {
      group.visible = false;
      return;
    }

    // Keep the spectacle in the background, broadside to either flight direction.
    const side = cameraMode === 'side';
    this.root.position.z = playerZ - (side ? 6 : 0);
    this.root.rotation.y = side ? Math.PI / 2 : 0;
    group.position.z = -42 + this.time * 2;
    group.scale.x = THREE.MathUtils.clamp(aspect * 1.15, 0.48, 1);
    const reveal = smoothstep(this.time, 0, 0.4) * (1 - smoothstep(this.time, 4.5, DURATION));
    this.root.scale.set(reveal, reveal, 1);
    animate(this.time);
  }
}
