import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';

/**
 * Ellie the Cartoon Bird:
 * - High-detail cel-shaded 3D exterior bird (shown in 3rd-person & side view)
 * - First-person POV rig (chirping beak + flapping wings attached to camera)
 * - Supports exploding into feathers on impact (hiding the bird instantly)
 */
export class CartoonBird {
  constructor() {
    this.flapAnim = 0;
    this.chirpAnim = 0;
    this.exploded = false;
    this.cameraMode = '3rd'; // '3rd' | '1st' | 'side'

    // 1) First-person POV rig (attached to camera)
    this.fpRig = new THREE.Group();
    this._buildFirstPersonRig();

    // 2) Full 3D bird (shown in 3rd-person and side view)
    this.bodyGroup = new THREE.Group();
    this._buildThirdPersonBird();

    this._syncVisibility();
  }

  _buildFirstPersonRig() {
    const beakTopMat = makeToonMaterial(0xff8c1a, { bands: 4 });
    const beakBotMat = makeToonMaterial(0xe66a00, { bands: 4 });
    const wingMainMat = makeToonMaterial(0xffd43b, { bands: 4 });
    const wingTipMat = makeToonMaterial(0xff9f1c, { bands: 4 });

    this.fpBeakGroup = new THREE.Group();
    this.fpBeakGroup.position.set(0, -0.46, -0.82);

    const upperGeo = new THREE.ConeGeometry(0.145, 0.44, 12);
    upperGeo.rotateX(-Math.PI / 2);
    this.fpUpperBeak = new THREE.Mesh(upperGeo, beakTopMat);
    this.fpUpperBeak.scale.set(1.15, 0.55, 1.0);
    this.fpUpperBeak.position.set(0, 0.03, -0.14);
    addCartoonOutline(this.fpUpperBeak, 1.1);
    this.fpBeakGroup.add(this.fpUpperBeak);

    const lowerGeo = new THREE.ConeGeometry(0.115, 0.34, 12);
    lowerGeo.rotateX(-Math.PI / 2);
    this.fpLowerBeak = new THREE.Mesh(lowerGeo, beakBotMat);
    this.fpLowerBeak.scale.set(1.05, 0.42, 1.0);
    this.fpLowerBeak.position.set(0, -0.025, -0.1);
    addCartoonOutline(this.fpLowerBeak, 1.1);
    this.fpBeakGroup.add(this.fpLowerBeak);

    this.fpRig.add(this.fpBeakGroup);

    this.fpLeftWing = this._createWingMesh(wingMainMat, wingTipMat, -1, false);
    this.fpLeftWing.position.set(-0.68, -0.34, -0.82);
    this.fpRig.add(this.fpLeftWing);

    this.fpRightWing = this._createWingMesh(wingMainMat, wingTipMat, 1, false);
    this.fpRightWing.position.set(0.68, -0.34, -0.82);
    this.fpRig.add(this.fpRightWing);
  }

  _createWingMesh(mainMat, tipMat, side, castShadow = true) {
    const pivot = new THREE.Group();

    // Sculpted rounded cartoon wing base
    const mainGeo = new THREE.SphereGeometry(0.32, 16, 12);
    const main = new THREE.Mesh(mainGeo, mainMat);
    main.scale.set(1.2, 0.24, 0.85);
    main.position.set(side * 0.26, 0, 0.02);
    main.castShadow = castShadow;
    addCartoonOutline(main, [1.08, 1.32, 1.09]);
    pivot.add(main);

    // Layered stepped cartoon feather tips
    for (let i = 0; i < 4; i++) {
      const fGeo = new THREE.SphereGeometry(0.14 - i * 0.012, 12, 10);
      const feather = new THREE.Mesh(fGeo, i % 2 === 0 ? tipMat : mainMat);
      feather.scale.set(1.45, 0.24, 0.56);
      feather.position.set(
        side * (0.52 - i * 0.045),
        -0.01,
        -0.12 + i * 0.095
      );
      feather.rotation.y = side * (-0.18 + i * 0.14);
      feather.castShadow = castShadow;
      addCartoonOutline(feather, [1.1, 1.35, 1.14]);
      pivot.add(feather);
    }

    return pivot;
  }

  _buildThirdPersonBird() {
    const bodyMat = makeToonMaterial(0xffd43b, { bands: 4 });
    const bellyMat = makeToonMaterial(0xfff6cc, { bands: 4 });
    const beakTopMat = makeToonMaterial(0xff8c1a, { bands: 4 });
    const beakBotMat = makeToonMaterial(0xe66a00, { bands: 4 });
    const wingMat = makeToonMaterial(0xffc226, { bands: 4 });
    const wingTipMat = makeToonMaterial(0xff5e78, { bands: 4 });
    const crestMat = makeToonMaterial(0xff5e78, { bands: 4 });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff8fab });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1e1933 });
    const browMat = makeToonMaterial(0x523121, { bands: 3 });

    // Plump smooth cel-shaded body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 28, 22), bodyMat);
    body.scale.set(0.96, 0.92, 1.14);
    body.castShadow = true;
    addCartoonOutline(body, 1.075);
    this.bodyGroup.add(body);

    // Soft cream belly
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.49, 20, 16), bellyMat);
    belly.position.set(0, -0.17, -0.13);
    belly.scale.set(0.95, 0.82, 1.02);
    this.bodyGroup.add(belly);

    // Expressive 3-tuft coral head crest
    const crestOffsets = [
      { pos: [0, 0.65, -0.12], rot: -0.25, s: 1.0 },
      { pos: [0, 0.63, 0.06], rot: -0.52, s: 0.85 },
      { pos: [0, 0.56, 0.22], rot: -0.78, s: 0.68 },
    ];
    for (const c of crestOffsets) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.38, 12), crestMat);
      crest.position.set(...c.pos);
      crest.rotation.x = c.rot;
      crest.scale.setScalar(c.s);
      crest.castShadow = true;
      addCartoonOutline(crest, 1.13);
      this.bodyGroup.add(crest);
    }

    // Two-part animated beak (opens on flap/chirp!)
    this.tpBeakGroup = new THREE.Group();
    this.tpBeakGroup.position.set(0, 0.0, -0.66);

    const tpUpperGeo = new THREE.ConeGeometry(0.19, 0.48, 14);
    tpUpperGeo.rotateX(-Math.PI / 2);
    this.tpUpperBeak = new THREE.Mesh(tpUpperGeo, beakTopMat);
    this.tpUpperBeak.scale.set(1.1, 0.62, 1.0);
    this.tpUpperBeak.position.set(0, 0.04, -0.16);
    this.tpUpperBeak.castShadow = true;
    addCartoonOutline(this.tpUpperBeak, 1.1);
    this.tpBeakGroup.add(this.tpUpperBeak);

    const tpLowerGeo = new THREE.ConeGeometry(0.15, 0.36, 14);
    tpLowerGeo.rotateX(-Math.PI / 2);
    this.tpLowerBeak = new THREE.Mesh(tpLowerGeo, beakBotMat);
    this.tpLowerBeak.scale.set(1.0, 0.45, 1.0);
    this.tpLowerBeak.position.set(0, -0.04, -0.11);
    addCartoonOutline(this.tpLowerBeak, 1.1);
    this.tpBeakGroup.add(this.tpLowerBeak);

    this.bodyGroup.add(this.tpBeakGroup);

    // Big glossy cartoon eyes + catchlights + rosy cheeks + eyebrows
    this.tpBrows = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), eyeWhiteMat);
      eye.position.set(side * 0.33, 0.21, -0.46);
      eye.scale.set(0.95, 1.1, 0.9);
      addCartoonOutline(eye, 1.12);
      this.bodyGroup.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), pupilMat);
      pupil.position.set(side * 0.38, 0.21, -0.6);
      this.bodyGroup.add(pupil);

      // Glossy specular eye sparkle
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), eyeWhiteMat);
      glint.position.set(side * 0.41, 0.255, -0.665);
      this.bodyGroup.add(glint);

      // Cute rosy cheek
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), cheekMat);
      cheek.scale.set(1.15, 0.65, 0.5);
      cheek.position.set(side * 0.45, 0.02, -0.45);
      this.bodyGroup.add(cheek);

      // Expressive eyebrow
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.07), browMat);
      brow.position.set(side * 0.33, 0.42, -0.52);
      brow.rotation.z = side * -0.18;
      this.bodyGroup.add(brow);
      this.tpBrows.push({ mesh: brow, side });
    }

    // Layered 3-feather cartoon tail fan
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.06, 0.68);
    for (let i = -1; i <= 1; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), i === 0 ? crestMat : wingMat);
      f.scale.set(0.65, 0.22, 1.65);
      f.position.set(i * 0.16, Math.abs(i) * -0.02, 0.14);
      f.rotation.y = i * -0.26;
      f.rotation.x = 0.24;
      f.castShadow = true;
      addCartoonOutline(f, [1.14, 1.35, 1.08]);
      tailGroup.add(f);
    }
    this.bodyGroup.add(tailGroup);

    // Cute tucked orange bird feet underneath
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), beakTopMat);
      foot.scale.set(0.85, 0.45, 1.35);
      foot.position.set(side * 0.2, -0.56, 0.05);
      addCartoonOutline(foot, 1.14);
      this.bodyGroup.add(foot);
    }

    // Exterior flapping wings
    this.tpLeftWing = this._createWingMesh(wingMat, wingTipMat, -1, true);
    this.tpLeftWing.position.set(-0.54, 0.04, 0.02);
    this.bodyGroup.add(this.tpLeftWing);

    this.tpRightWing = this._createWingMesh(wingMat, wingTipMat, 1, true);
    this.tpRightWing.position.set(0.54, 0.04, 0.02);
    this.bodyGroup.add(this.tpRightWing);
  }

  _syncVisibility() {
    if (this.exploded) {
      this.fpRig.visible = false;
      this.bodyGroup.visible = false;
      return;
    }
    const isFP = this.cameraMode === '1st';
    this.fpRig.visible = isFP;
    this.bodyGroup.visible = !isFP;
  }

  setExploded(exploded) {
    this.exploded = exploded;
    this._syncVisibility();
  }

  setCameraMode(mode) {
    this.cameraMode = mode; // '3rd' | '1st' | 'side'
    this._syncVisibility();
  }

  triggerFlap() {
    this.flapAnim = 1.0;
    this.chirpAnim = 1.0;
  }

  update(dt, elapsed, velocityY, isIdle) {
    if (this.exploded) return;

    this.flapAnim = Math.max(0, this.flapAnim - dt * 4.2);
    this.chirpAnim = Math.max(0, this.chirpAnim - dt * 5.0);

    let wingAngle;
    if (isIdle) {
      wingAngle = Math.sin(elapsed * 7.5) * 0.44;
    } else if (this.flapAnim > 0) {
      const p = 1 - this.flapAnim;
      wingAngle = Math.sin(p * Math.PI * 1.45) * 1.02 - 0.15;
    } else {
      wingAngle =
        THREE.MathUtils.clamp(-velocityY * 0.036, -0.32, 0.48) +
        Math.sin(elapsed * 9) * 0.045;
    }

    // First-person POV wings & beak
    this.fpLeftWing.rotation.z = -wingAngle * 0.85 - 0.15;
    this.fpLeftWing.rotation.y = 0.28 + Math.max(0, wingAngle) * 0.15;
    this.fpLeftWing.position.y = -0.36 + wingAngle * 0.14;

    this.fpRightWing.rotation.z = wingAngle * 0.85 + 0.15;
    this.fpRightWing.rotation.y = -0.28 - Math.max(0, wingAngle) * 0.15;
    this.fpRightWing.position.y = -0.36 + wingAngle * 0.14;

    const chirp = Math.sin(this.chirpAnim * Math.PI) * 0.26;
    this.fpUpperBeak.rotation.x = chirp * 0.65;
    this.fpLowerBeak.rotation.x = -chirp * 1.1;
    this.fpBeakGroup.position.y =
      -0.46 + Math.sin(elapsed * 5) * 0.008 - this.flapAnim * 0.03;

    // Third-person / side-view exterior wings, beak & eyebrows
    this.tpLeftWing.rotation.z = -wingAngle * 1.18;
    this.tpRightWing.rotation.z = wingAngle * 1.18;
    this.tpUpperBeak.rotation.x = chirp * 0.55;
    this.tpLowerBeak.rotation.x = -chirp * 0.95;

    for (const b of this.tpBrows) {
      b.mesh.position.y = 0.42 + this.flapAnim * 0.04;
    }
  }
}
