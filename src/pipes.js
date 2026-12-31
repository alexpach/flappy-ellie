import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';

export const PIPE_RADIUS = 2.05;
export const PIPE_COLLAR_RADIUS = 2.46;
export const PIPE_SPACING = 26;
export const PIPE_POOL_SIZE = 7;

export class PipeManager {
  constructor(scene) {
    this.scene = scene;
    this.pipes = [];
    this.nextSpawnZ = -34;
    this.spawnCount = 0;
    this.lastGapY = 8.0;

    // Glossy high-quality cel-shaded materials
    this.pipeMat = makeToonMaterial(0x2ecc40, { bands: 4 });
    this.collarMat = makeToonMaterial(0x24b436, { bands: 4 });
    this.rimBandMat = makeToonMaterial(0x1f9e30, { bands: 4 });
    this.rivetMat = makeToonMaterial(0xa4ff9e, { bands: 3 });
    this.highlightMat = new THREE.MeshBasicMaterial({
      color: 0xbaffb0,
      transparent: true,
      opacity: 0.58,
    });
    this.ringMat = makeToonMaterial(0xffd43b, {
      bands: 4,
      emissive: 0xffa000,
      emissiveIntensity: 0.45,
    });

    // High-resolution smooth geometries
    this.shaftGeo = new THREE.CylinderGeometry(PIPE_RADIUS, PIPE_RADIUS, 40, 32);
    this.collarGeo = new THREE.CylinderGeometry(
      PIPE_COLLAR_RADIUS,
      PIPE_COLLAR_RADIUS,
      1.35,
      32
    );
    this.rimLipGeo = new THREE.TorusGeometry(PIPE_COLLAR_RADIUS - 0.04, 0.16, 12, 32);
    this.rivetGeo = new THREE.SphereGeometry(0.12, 10, 8);
    this.highlightGeo = new THREE.BoxGeometry(0.46, 39.5, 0.14);
    this.highlightThinGeo = new THREE.BoxGeometry(0.18, 39.5, 0.14);
    this.ringGeo = new THREE.TorusGeometry(1.55, 0.21, 14, 32);
    this.starGeo = new THREE.OctahedronGeometry(0.44, 0);

    for (let i = 0; i < PIPE_POOL_SIZE; i++) {
      const pipe = this._createPipePair();
      this.scene.add(pipe.group);
      this.pipes.push(pipe);
    }

    this.reset();
  }

  _buildPipeHalf(isTop) {
    const dir = isTop ? 1 : -1;
    const half = new THREE.Group();

    const shaft = new THREE.Mesh(this.shaftGeo, this.pipeMat);
    shaft.position.y = dir * 20.65;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    addCartoonOutline(shaft, [1.055, 1.0, 1.055]);
    half.add(shaft);

    const collar = new THREE.Mesh(this.collarGeo, this.collarMat);
    collar.position.y = dir * 0.675;
    collar.castShadow = true;
    collar.receiveShadow = true;
    addCartoonOutline(collar, [1.05, 1.09, 1.05]);
    half.add(collar);

    // Beveled cartoon torus lip at the mouth of the pipe
    const lip = new THREE.Mesh(this.rimLipGeo, this.rimBandMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = dir * 0.08;
    addCartoonOutline(lip, 1.06);
    half.add(lip);

    // Cute cartoon rivets around the collar
    const rivetCount = 6;
    for (let r = 0; r < rivetCount; r++) {
      const a = (r / rivetCount) * Math.PI * 2 + 0.3;
      const rivet = new THREE.Mesh(this.rivetGeo, this.rivetMat);
      rivet.position.set(
        Math.cos(a) * (PIPE_COLLAR_RADIUS + 0.02),
        dir * 0.72,
        Math.sin(a) * (PIPE_COLLAR_RADIUS + 0.02)
      );
      half.add(rivet);
    }

    // Dual glossy specular cartoon stripes (visible from both chase/FP and side views)
    for (const angle of [0.45, Math.PI / 2 - 0.35]) {
      const shine = new THREE.Mesh(this.highlightGeo, this.highlightMat);
      shine.position.set(
        -Math.sin(angle) * (PIPE_RADIUS - 0.02),
        dir * 20.65,
        Math.cos(angle) * (PIPE_RADIUS - 0.02)
      );
      shine.rotation.y = -angle;
      half.add(shine);

      const shineThin = new THREE.Mesh(this.highlightThinGeo, this.highlightMat);
      shineThin.position.set(
        -Math.sin(angle + 0.28) * (PIPE_RADIUS - 0.02),
        dir * 20.65,
        Math.cos(angle + 0.28) * (PIPE_RADIUS - 0.02)
      );
      shineThin.rotation.y = -(angle + 0.28);
      half.add(shineThin);
    }

    return half;
  }

  _createPipePair() {
    const group = new THREE.Group();

    const bottomGroup = this._buildPipeHalf(false);
    group.add(bottomGroup);

    const topGroup = this._buildPipeHalf(true);
    group.add(topGroup);

    // Glowing golden score ring floating inside the gap
    const ringGroup = new THREE.Group();
    const ringMesh = new THREE.Mesh(this.ringGeo, this.ringMat);
    addCartoonOutline(ringMesh, 1.1, 0x8a4b00);
    ringGroup.add(ringMesh);

    const starMesh = new THREE.Mesh(this.starGeo, this.ringMat);
    addCartoonOutline(starMesh, 1.15, 0x8a4b00);
    ringGroup.add(starMesh);

    group.add(ringGroup);

    return {
      group,
      bottomGroup,
      topGroup,
      ringGroup,
      starMesh,
      z: 0,
      gapY: 8,
      gapHeight: 5.5,
      scored: false,
      ringCollectAnim: 0,
    };
  }

  _configurePipe(pipe, zPos) {
    this.spawnCount++;

    const gapHeight = Math.max(4.5, 5.6 - this.spawnCount * 0.035);
    const minY = 4.6;
    const maxY = 12.6;
    const maxDelta = 4.0;
    let gapY;
    if (this.spawnCount === 1) {
      gapY = 8.2;
    } else {
      const low = Math.max(minY, this.lastGapY - maxDelta);
      const high = Math.min(maxY, this.lastGapY + maxDelta);
      gapY = low + Math.random() * (high - low);
    }
    this.lastGapY = gapY;

    pipe.z = zPos;
    pipe.gapY = gapY;
    pipe.gapHeight = gapHeight;
    pipe.scored = false;
    pipe.ringCollectAnim = 0;

    pipe.group.position.set(0, 0, zPos);
    pipe.bottomGroup.position.y = gapY - gapHeight / 2;
    pipe.topGroup.visible = true;
    pipe.topGroup.position.y = gapY + gapHeight / 2;

    pipe.ringGroup.visible = true;
    pipe.ringGroup.position.set(0, gapY, 0);
    pipe.ringGroup.scale.setScalar(1);
    pipe.starMesh.scale.setScalar(1);
  }

  reset() {
    this.nextSpawnZ = -34;
    this.spawnCount = 0;
    this.lastGapY = 8.2;

    for (const pipe of this.pipes) {
      this._configurePipe(pipe, this.nextSpawnZ);
      this.nextSpawnZ -= PIPE_SPACING;
    }
  }

  update(dt, playerZ, elapsed, cameraMode) {
    for (const pipe of this.pipes) {
      if (pipe.z > playerZ + 18) {
        this._configurePipe(pipe, this.nextSpawnZ);
        this.nextSpawnZ -= PIPE_SPACING;
      }

      // Clear the view just before the camera reaches the rim. Physics stays intact.
      const distance = Math.abs(playerZ - pipe.z);
      const entering = cameraMode === '1st' && distance <= PIPE_COLLAR_RADIUS + 0.5;
      pipe.topGroup.visible = !entering;

      // Let collection finish even when the camera is passing through the ring.
      if (pipe.ringCollectAnim > 0 && pipe.ringCollectAnim < 1) {
        pipe.ringCollectAnim += dt * 5;
        pipe.ringGroup.scale.setScalar(1 + pipe.ringCollectAnim * 1.25);
      }
      pipe.ringGroup.visible = !entering && pipe.ringCollectAnim < 1;
      if (!pipe.ringGroup.visible) continue;

      pipe.ringGroup.position.y =
        pipe.gapY + Math.sin(elapsed * 3.0 + pipe.z * 0.2) * 0.16;
      pipe.starMesh.rotation.y = elapsed * 2.6;
      pipe.starMesh.rotation.x = elapsed * 1.4;
      pipe.starMesh.scale.setScalar(cameraMode === '1st'
        ? THREE.MathUtils.smoothstep(distance, 3, 8) : 1);
    }
  }

  checkPlayer(playerY, playerZ, birdRadius = 0.52) {
    let scoredPipe = null;

    for (const pipe of this.pipes) {
      const dz = Math.abs(playerZ - pipe.z);

      if (!pipe.scored && playerZ < pipe.z - 0.2) {
        pipe.scored = true;
        pipe.ringCollectAnim = 0.01;
        scoredPipe = pipe;
      }

      const hitZ = PIPE_RADIUS + birdRadius * 0.65;
      if (dz < hitZ) {
        const bottomLip = pipe.gapY - pipe.gapHeight / 2;
        const topLip = pipe.gapY + pipe.gapHeight / 2;

        if (playerY - birdRadius < bottomLip || playerY + birdRadius > topLip) {
          return { hit: true, scoredPipe };
        }
      }
    }

    return { hit: false, scoredPipe };
  }
}
