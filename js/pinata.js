import * as THREE from '../vendor/three.module.min.js';
import { FLOOR_Y, ANCHOR_Y } from './terrace.js?v=2';

const ROPE_LEN = 2.68;

// Build Smooth Inflated Metallic Gold 3D Tube-Balloon Digits ("2027") rising out of the shattered Piñata!
function build2027BalloonSculpture(goldMat, pinkMat) {
  const group = new THREE.Group();
  const v = (x, y) => new THREE.Vector3(x, y, 0);

  const digitCurves = {
    '2': [
      new THREE.CatmullRomCurve3([v(-0.40, 0.46), v(-0.10, 0.70), v(0.28, 0.62), v(0.38, 0.26), v(0.04, -0.10), v(-0.42, -0.66), v(0.44, -0.66)]),
    ],
    '0': [
      new THREE.CatmullRomCurve3([v(0, 0.70), v(0.38, 0.42), v(0.40, -0.42), v(0, -0.70), v(-0.40, -0.42), v(-0.38, 0.42)], true),
    ],
    '7': [
      new THREE.CatmullRomCurve3([v(-0.42, 0.66), v(0.42, 0.66), v(0.08, 0.02), v(-0.16, -0.66)]),
    ],
  };

  const digits = ['2', '0', '2', '7'];
  const spacing = 1.06;
  const startX = -((digits.length - 1) * spacing) * 0.5;

  digits.forEach((d, idx) => {
    const dg = new THREE.Group();
    dg.position.x = startX + idx * spacing;
    const mat = idx === 3 ? pinkMat : goldMat;
    for (const curve of digitCurves[d]) {
      const geo = new THREE.TubeGeometry(curve, 36, 0.155, 14, curve.closed);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      dg.add(mesh);
      if (!curve.closed) {
        const cap0 = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), mat);
        cap0.position.copy(curve.getPoint(0));
        const cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), mat);
        cap1.position.copy(curve.getPoint(1));
        dg.add(cap0, cap1);
      }
    }
    group.add(dg);
  });

  // Glowing golden halo cleanly encircling the "2027" balloon centerpiece
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.042, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#ffe458', transparent: true, opacity: 0.72 })
  );
  ring.position.z = -0.35;
  group.add(ring);

  group.scale.setScalar(0.001);
  group.visible = false;
  return group;
}

export class StarPinata {
  constructor(parent, tex, terrace) {
    this.parent = parent;
    this.t = tex;
    this.terrace = terrace;
    this.root = new THREE.Group();
    parent.add(this.root);

    this.time = 0;
    this.shattered = false;
    this.damage = 0; // 0 .. 1

    // 2D Spherical Pendulum State!
    this.ang = new THREE.Vector2(0, 0);
    this.vel = new THREE.Vector2(0, 0);
    this.spinY = 0;
    this.spinVel = 0;
    this.squash = 0;
    this.hitFlash = 0;
    this.sweetAngle = 0;

    this.streamers = [];
    this.shards = [];
    this.luckyOrbs = [];
    this.revealT = 0;

    this._initMaterials();
    this._buildPinata();
    this._build2027Reveal();
  }

  _initMaterials() {
    const t = this.t;
    this.m = {
      body: new THREE.MeshPhysicalMaterial({
        map: t.fringe.map,
        bumpMap: t.fringe.bumpMap,
        bumpScale: 0.032,
        roughness: 0.34,
        clearcoat: 0.52,
        clearcoatRoughness: 0.24,
        emissive: '#ffaa18',
        emissiveIntensity: 0.0,
        envMapIntensity: 0.92,
      }),
      horn: new THREE.MeshPhysicalMaterial({
        map: t.horn,
        roughness: 0.28,
        clearcoat: 0.65,
        emissive: '#ff9620',
        emissiveIntensity: 0.0,
        envMapIntensity: 0.95,
      }),
      goldCap: new THREE.MeshPhysicalMaterial({
        color: '#ffcf3c',
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1.0,
        emissive: '#884e04',
        emissiveIntensity: 0.25,
        envMapIntensity: 1.4,
      }),
      gold2027: new THREE.MeshPhysicalMaterial({
        color: '#ffd844',
        metalness: 0.82,
        roughness: 0.14,
        clearcoat: 1.0,
        emissive: '#945a08',
        emissiveIntensity: 0.38,
        envMapIntensity: 1.5,
      }),
      coral2027: new THREE.MeshPhysicalMaterial({
        color: '#ff5278',
        metalness: 0.55,
        roughness: 0.14,
        clearcoat: 1.0,
        emissive: '#9a143c',
        emissiveIntensity: 0.42,
        envMapIntensity: 1.4,
      }),
      badge: new THREE.MeshPhysicalMaterial({
        map: t.badge2026,
        transparent: true,
        roughness: 0.20,
        clearcoat: 0.9,
        side: THREE.DoubleSide,
      }),
      rope: new THREE.MeshStandardMaterial({ color: '#f8d268', roughness: 0.48, metalness: 0.35 }),
      crackGlow: new THREE.MeshBasicMaterial({ color: '#fff2a4', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }),
      sweetRing: new THREE.MeshBasicMaterial({ color: '#ffe44d', transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      luckyOrb: new THREE.MeshPhysicalMaterial({ map: t.luckyOrb, roughness: 0.16, clearcoat: 1.0, emissive: '#ff5c38', emissiveIntensity: 0.38, envMapIntensity: 1.25 }),
    };
  }

  _buildPinata() {
    // Dynamic Braided Golden Hanging Rope stretching from (0, ANCHOR_Y, 0) to the Piñata crown!
    this.ropeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1, 10), this.m.rope);
    this.root.add(this.ropeMesh);

    this.pivot = new THREE.Group();
    this.root.add(this.pivot);

    this.bodyGroup = new THREE.Group();
    this.pivot.add(this.bodyGroup);

    // 1. Plump Glossy Scalloped Central Sphere Core
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.94, 32, 24), this.m.body);
    core.castShadow = true;
    this.bodyGroup.add(core);
    this.hitMesh = core;

    // 2. Radiant Golden Crack Halo Seams glowing brighter as 2026 cracks open!
    this.crackRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.032, 8, 32), this.m.crackGlow);
    this.crackRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.028, 8, 32), this.m.crackGlow);
    this.crackRing2.rotation.set(Math.PI * 0.42, Math.PI * 0.34, 0);
    this.bodyGroup.add(this.crackRing1, this.crackRing2);

    // 3. 6 Sculpted Fiesta Star Horns with Metallic Gold Caps & Fluttering Silk Streamer Tassels!
    const hornGeo = new THREE.ConeGeometry(0.38, 0.96, 18);
    const capGeo = new THREE.ConeGeometry(0.14, 0.30, 14);
    const ribbonGeo = new THREE.PlaneGeometry(0.09, 0.72, 1, 4);
    ribbonGeo.translate(0, -0.36, 0);
    const ribbonCols = ['#ff4268', '#ffe04a', '#24dfd0', '#ff8c38', '#48a4ff', '#e062ff'];

    const hornDirs = [
      new THREE.Vector3(1.0, 0.38, 0.15),
      new THREE.Vector3(-1.0, 0.38, 0.15),
      new THREE.Vector3(0.68, -0.78, 0.12),
      new THREE.Vector3(-0.68, -0.78, 0.12),
      new THREE.Vector3(0.0, 0.98, -0.18),
      new THREE.Vector3(0.0, -0.25, -1.0),
    ];

    this.hornTips = [];
    hornDirs.forEach((dir, idx) => {
      dir.normalize();
      const hg = new THREE.Group();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      hg.quaternion.copy(q);
      hg.position.copy(dir).multiplyScalar(0.76);

      const cone = new THREE.Mesh(hornGeo, this.m.horn);
      cone.position.y = 0.42;
      cone.castShadow = true;
      hg.add(cone);

      const cap = new THREE.Mesh(capGeo, this.m.goldCap);
      cap.position.y = 0.84;
      hg.add(cap);

      // 2 Fluttering colorful silk ribbons hanging from each star tip!
      for (let r = 0; r < 2; r++) {
        const rbMat = new THREE.MeshStandardMaterial({
          color: ribbonCols[(idx * 2 + r) % ribbonCols.length],
          roughness: 0.42,
          side: THREE.DoubleSide,
        });
        const rb = new THREE.Mesh(ribbonGeo, rbMat);
        rb.position.set((r - 0.5) * 0.08, 0.94, 0);
        hg.add(rb);
        this.streamers.push({ mesh: rb, ph: idx * 1.3 + r * 2.1 });
      }

      this.bodyGroup.add(hg);
    });

    // 4. Crisp Glossy Front "BYE-BYE 2026" Rosette Seal Medallion!
    this.badgeMesh = new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), this.m.badge);
    this.badgeMesh.position.set(0, 0.04, 0.96);
    this.bodyGroup.add(this.badgeMesh);

    // 5. Orbiting Golden "SWEET-SPOT" Crit Star Target!
    this.sweetGroup = new THREE.Group();
    const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.048, 10, 24), this.m.sweetRing);
    const sHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.t.glow, color: '#ffe04d', transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sHalo.scale.setScalar(0.95);
    this.sweetGroup.add(sRing, sHalo);
    this.bodyGroup.add(this.sweetGroup);
  }

  _build2027Reveal() {
    this.sculpture2027 = build2027BalloonSculpture(this.m.gold2027, this.m.coral2027);
    this.root.add(this.sculpture2027);
  }

  reset() {
    this.shattered = false;
    this.damage = 0;
    this.ang.set(0.06, 0);
    this.vel.set(0, 0);
    this.spinY = 0;
    this.spinVel = 0;
    this.squash = 0;
    this.hitFlash = 0;
    this.revealT = 0;

    this.pivot.visible = true;
    this.ropeMesh.visible = true;
    this.sculpture2027.visible = false;
    this.sculpture2027.scale.setScalar(0.001);
    this.m.body.emissiveIntensity = 0;
    this.m.horn.emissiveIntensity = 0;
    this.m.crackGlow.opacity = 0;

    for (const s of this.shards) this.root.remove(s.mesh);
    this.shards = [];
    for (const o of this.luckyOrbs) this.root.remove(o.group);
    this.luckyOrbs = [];

    this._syncPendulumTransform();
  }

  getWorldCenter() {
    return this.pivot.position.clone();
  }

  getSweetSpotWorldPos() {
    const wp = new THREE.Vector3();
    this.sweetGroup.getWorldPosition(wp);
    return wp;
  }

  // Spawn a slow-motion glowing mid-air Bonus Lucky Orb ("★ 2027 ★") for the player to slash/catch!
  spawnLuckyOrb() {
    if (this.shattered || this.luckyOrbs.length >= 2) return;
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), this.m.luckyOrb);
    g.add(mesh);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.t.glow, color: '#ffe458', transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    halo.scale.setScalar(1.35);
    g.add(halo);

    const side = Math.random() < 0.5 ? -1 : 1;
    const start = this.getWorldCenter().add(new THREE.Vector3(side * 0.4, 0.2, 0.8));
    g.position.copy(start);
    this.root.add(g);

    const orb = {
      group: g,
      mesh,
      vel: new THREE.Vector3(side * (1.2 + Math.random() * 0.9), 2.8 + Math.random() * 0.8, 0.75),
      life: 0,
      ttl: 3.1,
    };
    mesh.userData.luckyOrb = orb;
    this.luckyOrbs.push(orb);
  }

  popLuckyOrb(orb) {
    const idx = this.luckyOrbs.indexOf(orb);
    if (idx === -1) return null;
    const pos = orb.group.position.clone();
    this.root.remove(orb.group);
    this.luckyOrbs.splice(idx, 1);
    return pos;
  }

  getLuckyOrbMeshes() {
    return this.luckyOrbs.map((o) => o.mesh);
  }

  // Apply crisp directional bash physics & glowing crack damage!
  applySlashImpact(swipeDirX, swipeDirY, isCrit = false, damageDelta = 0.065) {
    if (this.shattered) return;
    const power = isCrit ? 6.2 : 4.2;
    this.vel.x = THREE.MathUtils.clamp(this.vel.x + swipeDirX * power, -7.5, 7.5);
    this.vel.y = THREE.MathUtils.clamp(this.vel.y + (Math.random() - 0.5) * 2.4 - swipeDirY * 1.5, -5.0, 5.0);
    this.spinVel = THREE.MathUtils.clamp(this.spinVel + swipeDirX * (isCrit ? 11 : 7), -14, 14);
    this.squash = isCrit ? 1.0 : 0.72;
    this.hitFlash = 1.0;
    this.damage = Math.min(1.0, this.damage + damageDelta);
  }

  // GRAND FINALE SHATTER! Explodes the 2026 Piñata into 18 tumbling 3D shards + reveals the GIANT 3D Gold "2027" Sculpture!
  shatterInto2027() {
    if (this.shattered) return;
    this.shattered = true;
    const center = this.getWorldCenter();
    this.pivot.visible = false;
    this.ropeMesh.visible = false;

    for (const o of this.luckyOrbs) this.root.remove(o.group);
    this.luckyOrbs = [];

    // 18 Glossy Flying Star-Horn & Crepe-Paper Shell Shards tumbling across the terrace!
    const shardGeos = [
      new THREE.ConeGeometry(0.34, 0.86, 12),
      new THREE.DodecahedronGeometry(0.32, 0),
    ];
    for (let i = 0; i < 18; i++) {
      const mat = i % 3 === 0 ? this.m.goldCap : (i % 2 === 0 ? this.m.horn : this.m.body);
      const mesh = new THREE.Mesh(shardGeos[i % 2], mat);
      mesh.position.copy(center).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6));
      mesh.castShadow = true;
      this.root.add(mesh);

      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const sp = 2.8 + Math.random() * 4.2;
      this.shards.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * sp, 2.5 + Math.random() * 4.2, Math.sin(a) * sp * 0.75 + 0.6),
        rv: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
      });
    }

    // Massive golden candy, coin & confetti explosion!
    this.terrace.candyPool.burst(center, 64, 6.8);
    this.terrace.confetti.burst(center, 150, 6.6);
    this.terrace.spawnShockwave(center, '#ffe458', 5.2);

    // Reveal the gleaming 3D Gold "2027" Balloon Sculpture!
    this.sculpture2027.visible = true;
    this.sculpture2027.position.set(0, 1.35, 0.25);
    this.revealT = 0;
  }

  _syncPendulumTransform() {
    const px = Math.sin(this.ang.x) * ROPE_LEN;
    const pz = Math.sin(this.ang.y) * ROPE_LEN * 0.65;
    const py = ANCHOR_Y - Math.cos(this.ang.x) * Math.cos(this.ang.y * 0.65) * ROPE_LEN;
    this.pivot.position.set(px, py, pz);
    this.pivot.rotation.set(this.ang.y * 0.8, this.spinY, this.ang.x * 0.95);

    // Stretch braided rope cleanly from (0, ANCHOR_Y, 0) to the piñata's top anchor!
    const topPos = new THREE.Vector3(px, py + 0.88, pz);
    const anchor = new THREE.Vector3(0, ANCHOR_Y - 0.14, 0);
    const diff = topPos.clone().sub(anchor);
    const len = Math.max(0.2, diff.length());
    this.ropeMesh.position.copy(anchor).addScaledVector(diff, 0.5);
    this.ropeMesh.scale.set(1, len, 1);
    this.ropeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  }

  update(dt) {
    this.time += dt;
    const t = this.time;

    if (this.shattered) {
      // Animate flying piñata shards bouncing off the sunlit terrace!
      for (const s of this.shards) {
        s.vel.y -= 16.5 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += s.rv.x * dt;
        s.mesh.rotation.y += s.rv.y * dt;
        s.mesh.rotation.z += s.rv.z * dt;
        if (s.mesh.position.y < FLOOR_Y + 0.26 && s.vel.y < 0) {
          s.mesh.position.y = FLOOR_Y + 0.26;
          s.vel.y = -s.vel.y * 0.42;
          s.vel.x *= 0.76;
          s.vel.z *= 0.76;
          s.rv.multiplyScalar(0.75);
        }
      }

      // Majestic spring pop-in & gentle celebratory hover of the Giant 3D Metallic Gold "2027" Sculpture!
      this.revealT = Math.min(1, this.revealT + dt * 1.45);
      const back = 1 + 2.2 * Math.pow(this.revealT - 1, 3) + 1.2 * Math.pow(this.revealT - 1, 2);
      const sc = Math.max(0.001, Math.min(1.12, back) * 0.72);
      this.sculpture2027.scale.setScalar(sc);
      this.sculpture2027.position.y = 1.52 + Math.sin(t * 2.4) * 0.12;
      this.sculpture2027.rotation.y = Math.sin(t * 1.2) * 0.15;
      return;
    }

    // Smooth 2D Spherical Pendulum Spring-Damper Physics!
    const kGrav = 15.5;
    this.vel.x += (-kGrav * Math.sin(this.ang.x) + Math.sin(t * 1.7) * 0.28) * dt;
    this.vel.y += (-kGrav * Math.sin(this.ang.y)) * dt;
    this.vel.multiplyScalar(Math.exp(-2.1 * dt));
    this.ang.addScaledVector(this.vel, dt);
    this.ang.x = THREE.MathUtils.clamp(this.ang.x, -0.78, 0.78);
    this.ang.y = THREE.MathUtils.clamp(this.ang.y, -0.45, 0.45);

    // Elastic rotational twist springs gently back toward front so the "2026" badge stays readable!
    this.spinVel += (-11.5 * this.spinY) * dt;
    this.spinVel *= Math.exp(-3.4 * dt);
    this.spinY += this.spinVel * dt;

    // Crisp squash-and-stretch recoil + glowing golden internal cracks!
    this.squash = Math.max(0, this.squash - dt * 5.8);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 6.0);
    const sq = Math.sin(this.squash * Math.PI);
    const baseS = 0.86;
    this.bodyGroup.scale.set(baseS * (1 + sq * 0.24), baseS * Math.max(0.76, 1 - sq * 0.22), baseS * (1 + sq * 0.24));

    const glowAmt = Math.pow(this.damage, 1.5) * 1.45 + this.hitFlash * 0.95;
    this.m.body.emissiveIntensity = glowAmt * 0.45;
    this.m.horn.emissiveIntensity = glowAmt * 0.42;
    this.m.crackGlow.opacity = Math.min(0.95, Math.max(0, (this.damage - 0.18) * 1.25));
    this.crackRing1.rotation.z += dt * (0.4 + this.damage * 2.2);

    // Emit glowing sparkles from cracking seams once damage > 35%!
    if (this.damage > 0.35 && Math.random() < dt * (12 + this.damage * 28)) {
      const p = this.getWorldCenter().add(new THREE.Vector3((Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.3, 0.4));
      this.terrace.sparkPool.spawn(p, new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.8 + Math.random(), 0.5), {
        ttl: 0.35, grav: -2, size0: 0.24, size1: 0.03, color: '#ffe458', alpha: 0.95,
      });
    }

    // Orbiting Golden Sweet-Spot Target Ring around the piñata's front face!
    this.sweetAngle += dt * (2.1 + this.damage * 1.1);
    this.sweetGroup.position.set(
      Math.cos(this.sweetAngle) * 0.78,
      Math.sin(this.sweetAngle) * 0.62,
      1.06
    );
    this.sweetGroup.scale.setScalar(0.92 + Math.sin(t * 9) * 0.12);

    // Fluttering silk streamer tassels trailing the swing!
    for (const s of this.streamers) {
      s.mesh.rotation.z = Math.sin(t * 7.5 + s.ph) * 0.22 - this.vel.x * 0.12;
      s.mesh.rotation.x = Math.cos(t * 6.0 + s.ph) * 0.16;
    }

    // Update Floating Mid-Air Bonus Lucky Orbs ("★ 2027 ★")!
    for (let i = this.luckyOrbs.length - 1; i >= 0; i--) {
      const o = this.luckyOrbs[i];
      o.life += dt;
      o.vel.y -= 3.2 * dt; // Dreamy floaty gravity so players have joyful time to slash/catch it!
      o.group.position.addScaledVector(o.vel, dt);
      // Bounce softly inside portrait frame bounds so it stays easily catchable!
      if (o.group.position.x < -2.1) { o.group.position.x = -2.1; o.vel.x = Math.abs(o.vel.x) * 0.8; }
      if (o.group.position.x > 2.1) { o.group.position.x = 2.1; o.vel.x = -Math.abs(o.vel.x) * 0.8; }
      if (o.group.position.y < -0.6) { o.group.position.y = -0.6; o.vel.y = Math.abs(o.vel.y) * 0.65; }
      o.mesh.rotation.y += dt * 3.8;
      o.mesh.rotation.x += dt * 1.4;
      const sc = o.life > o.ttl - 0.35 ? Math.max(0.01, (o.ttl - o.life) / 0.35) : 1 + Math.sin(t * 10) * 0.08;
      o.group.scale.setScalar(sc);
      if (o.life >= o.ttl) {
        this.root.remove(o.group);
        this.luckyOrbs.splice(i, 1);
      }
    }

    this._syncPendulumTransform();
  }
}
