import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';
import { SkyEvents } from './sky-events.js';

const CHUNK_LENGTH = 36;
const NUM_CHUNKS = 7;

const SKY_PALETTES = [
  {
    top: new THREE.Color(0x2292ff),
    mid: new THREE.Color(0x70d6ff),
    horizon: new THREE.Color(0xfff4c4),
    fog: new THREE.Color(0x9be2ff),
    light: new THREE.Color(0xfff8e7),
  },
  {
    top: new THREE.Color(0x1e88e5),
    mid: new THREE.Color(0x64b5f6),
    horizon: new THREE.Color(0xffd39a),
    fog: new THREE.Color(0xffd9a8),
    light: new THREE.Color(0xffe7c2),
  },
  {
    top: new THREE.Color(0x5d3fd3),
    mid: new THREE.Color(0xe95b8b),
    horizon: new THREE.Color(0xffa45b),
    fog: new THREE.Color(0xf5997d),
    light: new THREE.Color(0xffc19e),
  },
  {
    top: new THREE.Color(0x161942),
    mid: new THREE.Color(0x3a2f78),
    horizon: new THREE.Color(0xb85fa6),
    fog: new THREE.Color(0x523c84),
    light: new THREE.Color(0xd2c4ff),
  },
];

export class CartoonWorld {
  constructor(scene) {
    this.scene = scene;
    this.chunks = [];
    this.clouds = [];
    this.balloons = [];
    this.windStreaks = [];
    this.paletteIndex = 0;

    this.currentTop = SKY_PALETTES[0].top.clone();
    this.currentMid = SKY_PALETTES[0].mid.clone();
    this.currentHorizon = SKY_PALETTES[0].horizon.clone();
    this.currentFog = SKY_PALETTES[0].fog.clone();

    this._initLights();
    this._initSky();
    this._initChunks();
    this._initClouds();
    this._initBalloons();
    this._initButterflies();
    this._initWindStreaks();
    this.skyEvents = new SkyEvents(scene);
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xe0f5ff, 0x4ca64c, 1.0);
    this.scene.add(this.hemiLight);

    // Real-time soft directional shadow light that tracks Ellie
    this.dirLight = new THREE.DirectionalLight(0xfff8e7, 1.6);
    this.dirLight.position.set(16, 36, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 120;
    const d = 38;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;

    this.dirLightTarget = new THREE.Object3D();
    this.scene.add(this.dirLightTarget);
    this.dirLight.target = this.dirLightTarget;
    this.scene.add(this.dirLight);
  }

  _initSky() {
    const skyGeo = new THREE.SphereGeometry(280, 32, 20);
    this.skyUniforms = {
      uTopColor: { value: this.currentTop.clone() },
      uMidColor: { value: this.currentMid.clone() },
      uHorizonColor: { value: this.currentHorizon.clone() },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(vWorldPos.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Cheerful cartoon sun with rotating rays
    this.sunGroup = new THREE.Group();
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(12, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe45e, fog: false })
    );
    addCartoonOutline(sunCore, 1.07, 0xff9f1c);
    this.sunGroup.add(sunCore);

    this.sunRays = new THREE.Group();
    const rayGeo = new THREE.ConeGeometry(2.7, 9, 6);
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xfff08a, fog: false });
    const rayCount = 12;
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2;
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(Math.cos(angle) * 17.5, Math.sin(angle) * 17.5, 0);
      ray.rotation.z = angle - Math.PI / 2;
      this.sunRays.add(ray);
    }
    this.sunGroup.add(this.sunRays);
    this.scene.add(this.sunGroup);
  }

  _createGrassTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#5bd149';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#4ec43d';
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillRect(256, 256, 256, 256);

    // Crisp cartoon grass tufts & tiny daisies
    ctx.fillStyle = '#3da332';
    for (let i = 0; i < 65; i++) {
      const x = (i * 73) % 480 + 16;
      const y = (i * 119) % 480 + 16;
      ctx.fillRect(x, y, 5, 14);
      ctx.fillRect(x + 7, y + 4, 4, 10);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _initChunks() {
    const grassTex = this._createGrassTexture();
    const grassMat = new THREE.MeshToonMaterial({
      map: grassTex,
      gradientMap: makeToonMaterial(0xffffff).gradientMap,
    });
    const pathMat = makeToonMaterial(0xf7d88b);
    const pathBorderMat = makeToonMaterial(0xe3b95d);
    const hillMatA = makeToonMaterial(0x4bc847);
    const hillMatB = makeToonMaterial(0x3ab54a);
    const mountainMat = makeToonMaterial(0x6fa8dc);
    const snowMat = makeToonMaterial(0xffffff, { bands: 3 });
    const trunkMat = makeToonMaterial(0x8d5524);
    const foliageMats = [
      makeToonMaterial(0x2ecc71),
      makeToonMaterial(0x45d95b),
      makeToonMaterial(0x24b47e),
    ];
    const blossomMat = makeToonMaterial(0xffabc9);
    const pineMat = makeToonMaterial(0x1f9e55);
    const fenceMat = makeToonMaterial(0xfff5dc);
    const flowerColors = [0xff5e8a, 0xffd93d, 0x6ecbff, 0xffffff];

    const groundGeo = new THREE.PlaneGeometry(220, CHUNK_LENGTH);
    const pathGeo = new THREE.PlaneGeometry(6.8, CHUNK_LENGTH);
    const borderGeo = new THREE.BoxGeometry(0.45, 0.22, CHUNK_LENGTH);
    const hillGeo = new THREE.SphereGeometry(1, 20, 14);
    const mountainGeo = new THREE.ConeGeometry(16, 28, 7);
    const snowGeo = new THREE.ConeGeometry(5.8, 10, 7);
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.6, 3.4, 10);
    const crownGeo = new THREE.SphereGeometry(2.1, 16, 14);
    const pineGeo = new THREE.ConeGeometry(2.3, 4.4, 10);
    const fencePostGeo = new THREE.BoxGeometry(0.32, 1.55, 0.32);
    const fenceRailGeo = new THREE.BoxGeometry(0.16, 0.2, 4.5);
    const flowerGeo = new THREE.SphereGeometry(0.28, 10, 8);

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = -i * CHUNK_LENGTH;
      chunk.userData.crowns = [];

      const ground = new THREE.Mesh(groundGeo, grassMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      chunk.add(ground);

      const path = new THREE.Mesh(pathGeo, pathMat);
      path.rotation.x = -Math.PI / 2;
      path.position.y = 0.03;
      path.receiveShadow = true;
      chunk.add(path);

      for (const side of [-1, 1]) {
        const border = new THREE.Mesh(borderGeo, pathBorderMat);
        border.position.set(side * 3.5, 0.09, 0);
        border.receiveShadow = true;
        chunk.add(border);

        // White cartoon picket fences
        for (let f = -CHUNK_LENGTH / 2 + 2; f < CHUNK_LENGTH / 2; f += 4.5) {
          const post = new THREE.Mesh(fencePostGeo, fenceMat);
          post.position.set(side * 8.4, 0.77, f);
          post.castShadow = true;
          addCartoonOutline(post, 1.12);
          chunk.add(post);

          for (const ry of [0.55, 1.12]) {
            const rail = new THREE.Mesh(fenceRailGeo, fenceMat);
            rail.position.set(side * 8.4, ry, f + 2.2);
            rail.castShadow = true;
            chunk.add(rail);
          }
        }

        // Rolling hills
        for (let h = 0; h < 2; h++) {
          const hill = new THREE.Mesh(hillGeo, (i + h) % 2 === 0 ? hillMatA : hillMatB);
          const rx = 10 + ((i * 7 + h * 13) % 8);
          const ry = 4.5 + ((i * 5 + h * 9) % 7);
          const rz = 12 + ((i * 11 + h * 3) % 7);
          hill.scale.set(rx, ry, rz);
          hill.position.set(
            side * (25 + ((i * 9 + h * 11) % 20)),
            -0.5,
            (h === 0 ? -9 : 9) + ((i % 3) - 1) * 3
          );
          hill.receiveShadow = true;
          addCartoonOutline(hill, 1.028);
          chunk.add(hill);
        }

        // Distant stylized snow-capped cartoon mountains
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const mGroup = new THREE.Group();
          const mtn = new THREE.Mesh(mountainGeo, mountainMat);
          mtn.position.y = 13;
          addCartoonOutline(mtn, 1.03);
          mGroup.add(mtn);

          const cap = new THREE.Mesh(snowGeo, snowMat);
          cap.position.y = 22.1;
          mGroup.add(cap);

          const s = 0.85 + (i % 3) * 0.25;
          mGroup.scale.setScalar(s);
          mGroup.position.set(side * (64 + (i % 3) * 10), 0, -4 + (i % 2) * 10);
          chunk.add(mGroup);
        }

        // Mix of puffy oak & layered cartoon pine trees
        for (let t = 0; t < 3; t++) {
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 1.65;
          trunk.castShadow = true;
          addCartoonOutline(trunk, 1.1);
          tree.add(trunk);

          if ((i + t) % 2 === 0) {
            const crownMat = foliageMats[(i + t) % foliageMats.length];
            const crown1 = new THREE.Mesh(crownGeo, crownMat);
            crown1.position.y = 4.3;
            crown1.castShadow = true;
            addCartoonOutline(crown1, 1.07);
            tree.add(crown1);

            const crown2 = new THREE.Mesh(crownGeo, crownMat);
            crown2.scale.setScalar(0.68);
            crown2.position.set(0.75 * side, 5.65, 0.25);
            crown2.castShadow = true;
            addCartoonOutline(crown2, 1.07);
            tree.add(crown2);
            chunk.userData.crowns.push({ crown1, crown2, crownMat, blossomMat });
          } else {
            // Layered cartoon pine
            for (let l = 0; l < 2; l++) {
              const cone = new THREE.Mesh(pineGeo, pineMat);
              cone.scale.setScalar(1 - l * 0.26);
              cone.position.y = 3.8 + l * 2.1;
              cone.castShadow = true;
              addCartoonOutline(cone, 1.06);
              tree.add(cone);
            }
          }

          const scale = 0.88 + ((i * 3 + t * 7) % 5) * 0.14;
          tree.scale.setScalar(scale);
          tree.position.set(
            side * (12.0 + ((i * 5 + t * 11) % 16)),
            0,
            -CHUNK_LENGTH / 2 + 5 + t * 11.5
          );
          tree.rotation.y = (i + t) * 1.1;
          chunk.add(tree);
        }

        // Little colorful flowers near the path
        for (let fl = 0; fl < 4; fl++) {
          const flMat = makeToonMaterial(flowerColors[(i + fl) % flowerColors.length]);
          const flower = new THREE.Mesh(flowerGeo, flMat);
          flower.position.set(
            side * (5.2 + ((fl * 1.7 + i) % 2.4)),
            0.24,
            -CHUNK_LENGTH / 2 + 3 + fl * 8.5
          );
          chunk.add(flower);
        }
      }

      this._randomizeTrees(chunk);
      this.scene.add(chunk);
      this.chunks.push(chunk);
    }
  }

  _randomizeTrees(chunk) {
    const spring = Math.random() < 0.28;
    for (const { crown1, crown2, crownMat, blossomMat } of chunk.userData.crowns) {
      crown1.material = crown2.material = spring ? blossomMat : crownMat;
    }
  }

  _initButterflies() {
    this.butterflies = [];
    const wing = new THREE.SphereGeometry(1, 10, 8);
    const shades = [0xffbf30, 0xff6299, 0x7f88ff].map(color =>
      new THREE.MeshBasicMaterial({ color })
    );
    for (let i = 0; i < 14; i++) {
      const butterfly = new THREE.Group();
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        const lobe = new THREE.Mesh(wing, shades[i % shades.length]);
        lobe.scale.set(0.23, 0.04, 0.15);
        lobe.position.x = side * 0.21;
        addCartoonOutline(lobe, [1.1, 1.35, 1.14]);
        pivot.add(lobe);
        butterfly.add(pivot);
      }
      this._placeButterfly(butterfly, -i * 13);
      this.scene.add(butterfly);
      this.butterflies.push(butterfly);
    }
  }

  _placeButterfly(butterfly, z) {
    butterfly.position.z = z - Math.random() * 9;
    butterfly.userData = {
      x: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 2),
      y: 1.5 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
    };
  }

  _initClouds() {
    const cloudMat = makeToonMaterial(0xffffff, { bands: 3 });
    const puffGeo = new THREE.SphereGeometry(1, 16, 14);

    for (let i = 0; i < 22; i++) {
      const cloud = new THREE.Group();
      const puffs = [
        { pos: [0, 0, 0], s: [2.4, 1.5, 1.7] },
        { pos: [-1.8, -0.25, 0.2], s: [1.6, 1.15, 1.3] },
        { pos: [1.8, -0.2, -0.1], s: [1.7, 1.2, 1.35] },
        { pos: [0.3, 0.78, 0], s: [1.5, 1.1, 1.2] },
      ];
      for (const p of puffs) {
        const mesh = new THREE.Mesh(puffGeo, cloudMat);
        mesh.position.set(...p.pos);
        mesh.scale.set(...p.s);
        addCartoonOutline(mesh, 1.06, 0x9ec5e8);
        cloud.add(mesh);
      }

      const side = i % 2 === 0 ? -1 : 1;
      const spreadX = side * (11 + (i * 17) % 42);
      const y = 17 + (i * 7) % 16;
      const z = -i * 13 - 10;
      cloud.position.set(spreadX, y, z);
      cloud.scale.setScalar(1.0 + (i % 4) * 0.35);
      cloud.userData = { bobOffset: i * 0.9, baseY: y };
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  _initBalloons() {
    const colors = [0xff5e78, 0x4ec5ff, 0xffd43b, 0xa86bff];
    const envelopeGeo = new THREE.SphereGeometry(2.6, 18, 16);
    const basketGeo = new THREE.BoxGeometry(1.1, 0.9, 1.1);
    const basketMat = makeToonMaterial(0x9c6644);

    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const mat = makeToonMaterial(colors[i % colors.length], { bands: 4 });
      const env = new THREE.Mesh(envelopeGeo, mat);
      env.scale.set(1, 1.2, 1);
      addCartoonOutline(env, 1.05);
      group.add(env);

      const basket = new THREE.Mesh(basketGeo, basketMat);
      basket.position.y = -4.2;
      addCartoonOutline(basket, 1.1);
      group.add(basket);

      const side = i % 2 === 0 ? -1 : 1;
      const baseY = 16 + (i % 3) * 5;
      group.position.set(side * (32 + i * 7), baseY, -45 - i * 62);
      group.userData = { baseY, phase: i * 1.7 };
      this.scene.add(group);
      this.balloons.push(group);
    }
  }

  _initWindStreaks() {
    const streakGeo = new THREE.BoxGeometry(0.06, 0.06, 2.8);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
    });

    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(streakGeo, streakMat);
      this._resetWindStreak(mesh, -Math.random() * 60);
      this.scene.add(mesh);
      this.windStreaks.push(mesh);
    }
  }

  _resetWindStreak(mesh, zPos) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.2 + Math.random() * 6.5;
    mesh.position.set(
      Math.cos(angle) * radius,
      3.5 + Math.random() * 11,
      zPos
    );
  }

  setScore(score) {
    this.paletteIndex = Math.floor(score / 10) % SKY_PALETTES.length;
    this.skyEvents.setScore(score);
  }

  reset() {
    this.paletteIndex = 0;
    this.skyEvents.reset();
    this.butterflies.forEach((butterfly, i) => this._placeButterfly(butterfly, -i * 13));
    this.chunks.forEach((chunk, i) => {
      chunk.position.z = -i * CHUNK_LENGTH;
      this._randomizeTrees(chunk);
    });
    this.clouds.forEach((cloud, i) => {
      cloud.position.z = -i * 13 - 10;
    });
    this.balloons.forEach((b, i) => {
      b.position.z = -45 - i * 62;
    });
    this.windStreaks.forEach((streak) => {
      this._resetWindStreak(streak, -Math.random() * 60);
    });
  }

  update(dt, playerZ, elapsed, cameraMode, aspect) {
    this.skyEvents.update(dt, playerZ, cameraMode, aspect);
    for (const butterfly of this.butterflies) {
      if (butterfly.position.z > playerZ + 14) this._placeButterfly(butterfly, playerZ - 160);
      const { x, y, phase } = butterfly.userData;
      const t = elapsed + phase;
      butterfly.position.x = x + Math.sin(t * 1.7);
      butterfly.position.y = y + Math.sin(t * 3) * 0.5;
      butterfly.rotation.y = Math.sin(t);
      butterfly.children[0].rotation.z = -(0.45 + 0.82 * Math.sin(t * 22));
      butterfly.children[1].rotation.z = -butterfly.children[0].rotation.z;
    }

    // Track player with directional shadow frustum
    this.dirLight.position.set(16, 36, playerZ + 14);
    this.dirLightTarget.position.set(0, 0, playerZ - 14);
    this.dirLightTarget.updateMatrixWorld();

    this.skyDome.position.set(0, 0, playerZ);
    this.sunGroup.position.set(36, 44, playerZ - 175);
    this.sunRays.rotation.z = elapsed * 0.25;

    // Smooth sky palette transition
    const target = SKY_PALETTES[this.paletteIndex];
    const t = Math.min(1, dt * 1.2);
    this.currentTop.lerp(target.top, t);
    this.currentMid.lerp(target.mid, t);
    this.currentHorizon.lerp(target.horizon, t);
    this.currentFog.lerp(target.fog, t);

    this.skyUniforms.uTopColor.value.copy(this.currentTop);
    this.skyUniforms.uMidColor.value.copy(this.currentMid);
    this.skyUniforms.uHorizonColor.value.copy(this.currentHorizon);
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.currentFog);
    }
    this.dirLight.color.lerp(target.light, t);

    // Recycle chunks
    const totalLen = CHUNK_LENGTH * NUM_CHUNKS;
    for (const chunk of this.chunks) {
      if (chunk.position.z > playerZ + CHUNK_LENGTH) {
        chunk.position.z -= totalLen;
        this._randomizeTrees(chunk);
      }
    }

    // Recycle clouds
    for (const cloud of this.clouds) {
      cloud.position.y =
        cloud.userData.baseY + Math.sin(elapsed * 0.8 + cloud.userData.bobOffset) * 0.55;
      if (cloud.position.z > playerZ + 25) {
        cloud.position.z -= 286;
      }
    }

    // Recycle hot-air balloons
    for (const b of this.balloons) {
      b.position.y = b.userData.baseY + Math.sin(elapsed * 0.7 + b.userData.phase) * 1.1;
      b.rotation.y = Math.sin(elapsed * 0.4 + b.userData.phase) * 0.3;
      if (b.position.z > playerZ + 30) {
        b.position.z -= 260;
      }
    }

    // Recycle wind streaks
    for (const streak of this.windStreaks) {
      if (streak.position.z > playerZ + 4) {
        this._resetWindStreak(streak, playerZ - 45 - Math.random() * 25);
      }
    }
  }
}
