import * as THREE from 'three';
import { addCartoonOutline, makeToonMaterial } from './toon.js';

/**
 * Cartoon particle system:
 * - Dramatic Feather Puff Explosion when Ellie hits a pipe or ground
 *   (sculpted fluttering feathers + expanding white comic puff clouds + dizzy stars)
 * - Golden sparkle burst when flying through a pipe ring
 */
export class CartoonParticles {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];

    this.starGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.puffGeo = new THREE.SphereGeometry(0.42, 12, 10);

    // Tapered curved cartoon feather geometry
    this.featherGeo = this._createFeatherGeometry();

    this.goldMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    this.whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.puffMat = makeToonMaterial(0xffffff, { bands: 3 });

    this.featherMats = [
      makeToonMaterial(0xffd43b, { bands: 3 }),
      makeToonMaterial(0xff9f1c, { bands: 3 }),
      makeToonMaterial(0xff5e78, { bands: 3 }),
      makeToonMaterial(0xfff5c2, { bands: 3 }),
      makeToonMaterial(0xffffff, { bands: 3 }),
    ];
  }

  _createFeatherGeometry() {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.22);
    shape.quadraticCurveTo(0.13, -0.05, 0.08, 0.16);
    shape.quadraticCurveTo(0, 0.25, -0.08, 0.16);
    shape.quadraticCurveTo(-0.13, -0.05, 0, -0.22);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: false,
    });
    geo.center();
    return geo;
  }

  burstScore(x, y, z) {
    for (let i = 0; i < 18; i++) {
      const mat = i % 3 === 0 ? this.whiteMat : this.goldMat;
      const mesh = new THREE.Mesh(this.starGeo, mat);
      mesh.position.set(x, y, z);

      const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const speed = 3.5 + Math.random() * 5.8;

      this.scene.add(mesh);
      this.particles.push({
        type: 'star',
        mesh,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 1.5,
        vz: (Math.random() - 0.5) * 6 - 3,
        rotSpeed: 6 + Math.random() * 6,
        gravity: 8,
        drag: 0.5,
        life: 0.72 + Math.random() * 0.35,
        maxLife: 1.07,
        flutterPhase: 0,
      });
    }
  }

  /**
   * Big comical cartoon explosion: cloud puff + fluttering feathers + dizzy stars!
   */
  burstFeatherExplosion(x, y, z) {
    // 1. Expanding white comic-book impact puff clouds
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(this.puffGeo, this.puffMat);
      addCartoonOutline(mesh, 1.1, 0xd4d0e6);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.6,
        y + (Math.random() - 0.5) * 0.6,
        z + (Math.random() - 0.5) * 0.6
      );

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const speed = 2.4 + Math.random() * 4.2;

      this.scene.add(mesh);
      this.particles.push({
        type: 'puff',
        mesh,
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy: Math.sin(phi) * speed + 1.2,
        vz: Math.sin(theta) * Math.cos(phi) * speed,
        rotSpeed: 1.5,
        gravity: -0.8, // Puffs float gently upward!
        drag: 3.4,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        baseScale: 0.9 + Math.random() * 0.85,
        flutterPhase: 0,
      });
    }

    // 2. Big burst of 52 fluttering cartoon feathers
    for (let i = 0; i < 52; i++) {
      const mat = this.featherMats[i % this.featherMats.length];
      const mesh = new THREE.Mesh(this.featherGeo, mat);
      const s = 0.85 + Math.random() * 0.75;
      mesh.scale.setScalar(s);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + (Math.random() - 0.5) * 0.5,
        z + (Math.random() - 0.5) * 0.5
      );
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI;
      const speed = 4.5 + Math.random() * 9.5;

      this.scene.add(mesh);
      this.particles.push({
        type: 'feather',
        mesh,
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy: Math.abs(Math.sin(phi)) * speed * 0.85 + 2.2,
        vz: Math.sin(theta) * Math.cos(phi) * speed,
        rotSpeed: 4 + Math.random() * 7,
        gravity: 3.2, // Light airy feather fall
        drag: 2.3,    // High air resistance so feathers burst fast then float!
        life: 1.4 + Math.random() * 0.9,
        maxLife: 2.3,
        baseScale: s,
        flutterPhase: Math.random() * Math.PI * 2,
      });
    }

    // 3. Cartoon golden dizzy stars
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(this.starGeo, this.goldMat);
      mesh.position.set(x, y, z);
      const angle = (i / 10) * Math.PI * 2;
      const speed = 6 + Math.random() * 4;
      this.scene.add(mesh);
      this.particles.push({
        type: 'star',
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.5 + Math.random() * 3.5,
        vz: Math.sin(angle) * speed,
        rotSpeed: 9,
        gravity: 11,
        drag: 0.4,
        life: 0.8 + Math.random() * 0.3,
        maxLife: 1.1,
        baseScale: 1.1,
        flutterPhase: 0,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      // Apply air drag & gravity
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy = p.vy * damp - p.gravity * dt;

      // Airy side-to-side flutter for feathers
      if (p.type === 'feather') {
        p.flutterPhase += dt * 7.5;
        p.mesh.position.x += (p.vx + Math.sin(p.flutterPhase) * 1.4) * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += (p.vz + Math.cos(p.flutterPhase * 0.8) * 1.1) * dt;
        p.mesh.rotation.x += p.rotSpeed * dt;
        p.mesh.rotation.z += Math.sin(p.flutterPhase) * 4.5 * dt;

        // Fade out smoothly at the end of life
        const ratio = Math.min(1, p.life / 0.45);
        p.mesh.scale.setScalar(Math.max(0.01, p.baseScale * ratio));
      } else if (p.type === 'puff') {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const progress = 1 - p.life / p.maxLife;
        // Pop up quickly then shrink smoothly away
        const curve = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
        p.mesh.scale.setScalar(Math.max(0.01, p.baseScale * (0.4 + curve * 1.15)));
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rotSpeed * dt;
        p.mesh.rotation.y += p.rotSpeed * 0.8 * dt;
        const s = Math.max(0.01, p.life / p.maxLife);
        p.mesh.scale.setScalar(s * (p.baseScale || 1));
      }
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
  }
}
