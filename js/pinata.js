import * as THREE from '../vendor/three.module.min.js';
import { FLOOR_Y, ANCHOR_Y } from './terrace.js?v=3';

const ROPE_LEN = 2.68;

// Build Smooth Sculpted 3D Fiesta Party Bat via LatheGeometry!
function createPartyBat(batTex, goldMat) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.075, 0.14),
    new THREE.Vector2(0.070, 0.68),
    new THREE.Vector2(0.115, 1.15),
    new THREE.Vector2(0.165, 1.68),
    new THREE.Vector2(0.155, 1.98),
    new THREE.Vector2(0.08, 2.08),
    new THREE.Vector2(0.01, 2.10),
  ];
  const batGeo = new THREE.LatheGeometry(pts, 20);
  const batMat = new THREE.MeshPhysicalMaterial({ map: batTex, roughness: 0.22, clearcoat: 0.92, envMapIntensity: 1.05 });
  const batMesh = new THREE.Mesh(batGeo, batMat);
  batMesh.castShadow = true;
  g.add(batMesh);

  // Gleaming Gold Pommel Ring & Star Tip Cap
  const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.026, 8, 16), goldMat);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.y = 0.06;
  g.add(pommel);

  const starBand = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.024, 8, 20), goldMat);
  starBand.rotation.x = Math.PI / 2;
  starBand.position.y = 1.72;
  g.add(starBand);

  g.visible = false;
  return g;
}

// Sculpted 3D Metallic Gold 5-Point Crown perched jauntily atop the brand-new "7"!
function buildGoldCrown(goldMat, pinkMat) {
  const cg = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.20, 20), goldMat);
  cg.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 8), goldMat);
    spike.position.set(Math.cos(a) * 0.25, 0.18, Math.sin(a) * 0.25);
    cg.add(spike);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), i % 2 === 0 ? pinkMat : goldMat);
    gem.position.set(Math.cos(a) * 0.25, 0.32, Math.sin(a) * 0.25);
    cg.add(gem);
  }
  return cg;
}

// Smooth Inflated Metallic Gold 3D Tube-Balloon Digits ("2027") + Gold Crown + Orbiting Star Gems!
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
    // Jaunty 3D Gold Crown perched right atop the brand-new "7"!
    if (idx === 3) {
      const crown = buildGoldCrown(goldMat, pinkMat);
      crown.position.set(0.18, 0.94, 0.04);
      crown.rotation.z = -0.22;
      dg.add(crown);
    }
    group.add(dg);
  });

  // Glowing golden halo + 6 orbiting 3D diamond stars encircling "2027"!
  const haloGroup = new THREE.Group();
  haloGroup.position.z = -0.35;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.042, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#ffe458', transparent: true, opacity: 0.78 })
  );
  haloGroup.add(ring);

  const gemGeo = new THREE.OctahedronGeometry(0.15, 0);
  const gemMat = new THREE.MeshBasicMaterial({ color: '#fff8b8' });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0.08);
    haloGroup.add(gem);
  }
  group.add(haloGroup);
  group.userData.haloGroup = haloGroup;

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
    this.damage = 0;

    this.ang = new THREE.Vector2(0, 0);
    this.vel = new THREE.Vector2(0, 0);
    this.spinY = 0;
    this.spinVel = 0;
    this.squash = 0;
    this.hitFlash = 0;
    this.sweetAngle = 0;

    this.batAnim = { active: false, t: 0, dirX: 1, dirY: 0 };
    this.streamers = [];
    this.shards = [];
    this.bonusOrbs = [];
    this.revealT = 0;

    this._initMaterials();
    this._buildPinata();
    this._build2027Reveal();

    this.bat = createPartyBat(this.t.bat, this.m.goldCap);
    this.root.add(this.bat);
  }

  _initMaterials() {
    const t = this.t;
    this.m = {
      body: new THREE.MeshPhysicalMaterial({
        map: t.fringe.map,
        bumpMap: t.fringe.bumpMap,
        bumpScale: 0.032,
        roughness: 0.34,
        clearcoat: 0.54,
        clearcoatRoughness: 0.24,
        emissive: '#ffaa18',
        emissiveIntensity: 0.0,
        envMapIntensity: 0.94,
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
        metalness: 0.86,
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
        emissiveIntensity: 0.40,
        envMapIntensity: 1.5,
      }),
      coral2027: new THREE.MeshPhysicalMaterial({
        color: '#ff5278',
        metalness: 0.55,
        roughness: 0.14,
        clearcoat: 1.0,
        emissive: '#9a143c',
        emissiveIntensity: 0.44,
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
      crackGlow: new THREE.MeshBasicMaterial({ color: '#fff5aa', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }),
      sweetRing: new THREE.MeshBasicMaterial({ color: '#ffe44d', transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      orbLucky: new THREE.MeshPhysicalMaterial({ map: t.orbLucky, roughness: 0.16, clearcoat: 1.0, emissive: '#ff4838', emissiveIntensity: 0.38, envMapIntensity: 1.25 }),
      orbFever: new THREE.MeshPhysicalMaterial({ map: t.orbFever, roughness: 0.12, metalness: 0.45, clearcoat: 1.0, emissive: '#ffaa14', emissiveIntensity: 0.52, envMapIntensity: 1.45 }),
      orbPopper: new THREE.MeshPhysicalMaterial({ map: t.orbPopper, roughness: 0.16, clearcoat: 1.0, emissive: '#14a6d8', emissiveIntensity: 0.42, envMapIntensity: 1.3 }),
    };
  }

  _buildPinata() {
    this.ropeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1, 10), this.m.rope);
    this.root.add(this.ropeMesh);

    this.pivot = new THREE.Group();
    this.root.add(this.pivot);

    this.bodyGroup = new THREE.Group();
    this.pivot.add(this.bodyGroup);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.94, 32, 24), this.m.body);
    core.castShadow = true;
    this.bodyGroup.add(core);
    this.hitMesh = core;

    // Jagged Luminous Golden Fracture Crack Seams splitting across the 2026 shell!
    const crackCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.52, 0.32),
      new THREE.Vector3(-0.35, 0.25, 0.88),
      new THREE.Vector3(0.12, 0.38, 0.92),
      new THREE.Vector3(0.42, -0.10, 0.88),
      new THREE.Vector3(0.80, -0.44, 0.35),
    ]);
    const crackCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, -0.68, 0.48),
      new THREE.Vector3(-0.14, -0.22, 0.94),
      new THREE.Vector3(0.28, 0.18, 0.92),
      new THREE.Vector3(0.68, 0.58, 0.44),
    ]);
    this.crackA = new THREE.Mesh(new THREE.TubeGeometry(crackCurveA, 18, 0.034, 6, false), this.m.crackGlow);
    this.crackB = new THREE.Mesh(new THREE.TubeGeometry(crackCurveB, 18, 0.030, 6, false), this.m.crackGlow);
    this.crackRing = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.026, 8, 32), this.m.crackGlow);
    this.bodyGroup.add(this.crackA, this.crackB, this.crackRing);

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

    hornDirs.forEach((dir, idx) => {
      dir.normalize();
      const hg = new THREE.Group();
      hg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      hg.position.copy(dir).multiplyScalar(0.76);

      const cone = new THREE.Mesh(hornGeo, this.m.horn);
      cone.position.y = 0.42;
      cone.castShadow = true;
      hg.add(cone);

      const cap = new THREE.Mesh(capGeo, this.m.goldCap);
      cap.position.y = 0.84;
      hg.add(cap);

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

    this.badgeMesh = new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), this.m.badge);
    this.badgeMesh.position.set(0, 0.04, 0.96);
    this.bodyGroup.add(this.badgeMesh);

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
    this.batAnim.active = false;
    this.bat.visible = false;

    this.pivot.visible = true;
    this.ropeMesh.visible = true;
    this.badgeMesh.rotation.z = 0;
    this.sculpture2027.visible = false;
    this.sculpture2027.scale.setScalar(0.001);
    this.m.body.emissiveIntensity = 0;
    this.m.horn.emissiveIntensity = 0;
    this.m.crackGlow.opacity = 0;

    for (const s of this.shards) this.root.remove(s.mesh);
    this.shards = [];
    for (const o of this.bonusOrbs) this.root.remove(o.group);
    this.bonusOrbs = [];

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

  // Trigger visible 3D Fiesta Party Bat swing right across the piñata along the user's swipe direction!
  swingBat(dirX = 1, dirY = 0) {
    this.batAnim = { active: true, t: 0, dirX: dirX >= 0 ? 1 : -1, dirY };
    this.bat.visible = true;
  }

  // Spawn one of 3 distinct mid-air sliceable bonus drops: 'lucky' | 'fever' | 'popper'!
  spawnBonusOrb(kind = 'lucky') {
    if (this.shattered || this.bonusOrbs.length >= 2) return;
    const g = new THREE.Group();
    const mat = kind === 'fever' ? this.m.orbFever : (kind === 'popper' ? this.m.orbPopper : this.m.orbLucky);
    const geo = kind === 'fever' ? new THREE.OctahedronGeometry(0.40, 1) : new THREE.SphereGeometry(0.36, 20, 16);
    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);

    const haloCol = kind === 'fever' ? '#ffe852' : (kind === 'popper' ? '#38f4e8' : '#ff687c');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.t.glow, color: haloCol, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    halo.scale.setScalar(1.42);
    g.add(halo);

    const side = Math.random() < 0.5 ? -1 : 1;
    const start = this.getWorldCenter().add(new THREE.Vector3(side * 0.45, 0.25, 0.85));
    g.position.copy(start);
    this.root.add(g);

    const orb = {
      kind,
      group: g,
      mesh,
      vel: new THREE.Vector3(side * (1.15 + Math.random() * 0.85), 2.85 + Math.random() * 0.75, 0.72),
      life: 0,
      ttl: 3.3,
    };
    mesh.userData.bonusOrb = orb;
    this.bonusOrbs.push(orb);
  }

  popBonusOrb(orb) {
    const idx = this.bonusOrbs.indexOf(orb);
    if (idx === -1) return null;
    const pos = orb.group.position.clone();
    this.root.remove(orb.group);
    this.bonusOrbs.splice(idx, 1);
    return { pos, kind: orb.kind };
  }

  getBonusOrbMeshes() {
    return this.bonusOrbs.map((o) => o.mesh);
  }

  applySlashImpact(swipeDirX, swipeDirY, isCrit = false, damageDelta = 0.065) {
    if (this.shattered) return;
    this.swingBat(swipeDirX, swipeDirY);
    const power = isCrit ? 6.4 : 4.3;
    this.vel.x = THREE.MathUtils.clamp(this.vel.x + swipeDirX * power, -7.8, 7.8);
    this.vel.y = THREE.MathUtils.clamp(this.vel.y + (Math.random() - 0.5) * 2.4 - swipeDirY * 1.5, -5.0, 5.0);
    this.spinVel = THREE.MathUtils.clamp(this.spinVel + swipeDirX * (isCrit ? 11.5 : 7.2), -14, 14);
    this.squash = isCrit ? 1.0 : 0.72;
    this.hitFlash = 1.0;
    this.damage = Math.min(1.0, this.damage + damageDelta);
    // Playfully knock the "BYE-BYE 2026" badge crooked as damage accumulates!
    this.badgeMesh.rotation.z = THREE.MathUtils.clamp(this.badgeMesh.rotation.z + swipeDirX * 0.055, -0.34, 0.34);
  }

  shatterInto2027() {
    if (this.shattered) return;
    this.shattered = true;
    const center = this.getWorldCenter();
    this.pivot.visible = false;
    this.ropeMesh.visible = false;
    this.bat.visible = false;
    this.batAnim.active = false;

    for (const o of this.bonusOrbs) this.root.remove(o.group);
    this.bonusOrbs = [];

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

    this.terrace.candyPool.burst(center, 72, 6.9);
    this.terrace.confetti.burst(center, 160, 6.8);
    this.terrace.spawnShockwave(center, '#ffe458', 5.4);

    this.sculpture2027.visible = true;
    this.sculpture2027.position.set(0, 1.52, 0.25);
    this.revealT = 0;
  }

  _syncPendulumTransform() {
    const px = Math.sin(this.ang.x) * ROPE_LEN;
    const pz = Math.sin(this.ang.y) * ROPE_LEN * 0.65;
    const py = ANCHOR_Y - Math.cos(this.ang.x) * Math.cos(this.ang.y * 0.65) * ROPE_LEN;
    this.pivot.position.set(px, py, pz);
    this.pivot.rotation.set(this.ang.y * 0.8, this.spinY, this.ang.x * 0.95);

    const topPos = new THREE.Vector3(px, py + 0.78, pz);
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

    // Fast juicy 3D Party Bat Swing Animation!
    if (this.batAnim.active) {
      this.batAnim.t += dt * 5.2;
      const k = this.batAnim.t;
      if (k >= 1) {
        this.batAnim.active = false;
        this.bat.visible = false;
      } else {
        const s = this.batAnim.dirX;
        const c = this.getWorldCenter();
        const arc = -1.35 + k * 2.7;
        this.bat.position.set(c.x - s * 1.35, c.y - 0.65, c.z + 1.45);
        this.bat.rotation.set(0.32, s * (-arc * 0.7), s * (-0.85 + arc * 0.85));
        const sc = k > 0.72 ? (1 - k) / 0.28 : 1.0;
        this.bat.scale.setScalar(Math.max(0.01, sc));
      }
    }

    if (this.shattered) {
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

      this.revealT = Math.min(1, this.revealT + dt * 1.45);
      const back = 1 + 2.2 * Math.pow(this.revealT - 1, 3) + 1.2 * Math.pow(this.revealT - 1, 2);
      const sc = Math.max(0.001, Math.min(1.12, back) * 0.72);
      this.sculpture2027.scale.setScalar(sc);
      this.sculpture2027.position.y = 1.52 + Math.sin(t * 2.4) * 0.12;
      this.sculpture2027.rotation.y = Math.sin(t * 1.2) * 0.15;
      if (this.sculpture2027.userData.haloGroup) {
        this.sculpture2027.userData.haloGroup.rotation.z += dt * 0.55;
      }
      return;
    }

    // 2D Spherical Pendulum Physics
    const kGrav = 15.5;
    this.vel.x += (-kGrav * Math.sin(this.ang.x) + Math.sin(t * 1.7) * 0.28) * dt;
    this.vel.y += (-kGrav * Math.sin(this.ang.y)) * dt;
    this.vel.multiplyScalar(Math.exp(-2.1 * dt));
    this.ang.addScaledVector(this.vel, dt);
    this.ang.x = THREE.MathUtils.clamp(this.ang.x, -0.78, 0.78);
    this.ang.y = THREE.MathUtils.clamp(this.ang.y, -0.45, 0.45);

    this.spinVel += (-11.5 * this.spinY) * dt;
    this.spinVel *= Math.exp(-3.4 * dt);
    this.spinY += this.spinVel * dt;

    this.squash = Math.max(0, this.squash - dt * 5.8);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 6.0);
    const sq = Math.sin(this.squash * Math.PI);
    const throb = this.damage > 0.70 ? Math.sin(t * 14) * 0.032 : 0;
    const baseS = 0.86 + throb;
    this.bodyGroup.scale.set(baseS * (1 + sq * 0.24), baseS * Math.max(0.76, 1 - sq * 0.22), baseS * (1 + sq * 0.24));

    const glowAmt = Math.pow(this.damage, 1.45) * 1.55 + this.hitFlash * 0.95;
    this.m.body.emissiveIntensity = glowAmt * 0.45;
    this.m.horn.emissiveIntensity = glowAmt * 0.42;
    this.m.crackGlow.opacity = Math.min(0.98, Math.max(0, (this.damage - 0.16) * 1.32));
    this.crackRing.rotation.z += dt * (0.4 + this.damage * 2.4);

    // Continuous shimmering gold dust leaking out of cracks once damage > 30%!
    if (this.damage > 0.30 && Math.random() < dt * (14 + this.damage * 34)) {
      const p = this.getWorldCenter().add(new THREE.Vector3((Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.3, 0.45));
      this.terrace.sparkPool.spawn(p, new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.7 + Math.random(), 0.5), {
        ttl: 0.38, grav: -2.2, size0: 0.26, size1: 0.03, color: '#ffe458', alpha: 0.96,
      });
    }

    this.sweetAngle += dt * (2.1 + this.damage * 1.1);
    this.sweetGroup.position.set(Math.cos(this.sweetAngle) * 0.78, Math.sin(this.sweetAngle) * 0.62, 1.06);
    this.sweetGroup.scale.setScalar(0.92 + Math.sin(t * 9) * 0.12);

    for (const s of this.streamers) {
      s.mesh.rotation.z = Math.sin(t * 7.5 + s.ph) * 0.22 - this.vel.x * 0.12;
      s.mesh.rotation.x = Math.cos(t * 6.0 + s.ph) * 0.16;
    }

    for (let i = this.bonusOrbs.length - 1; i >= 0; i--) {
      const o = this.bonusOrbs[i];
      o.life += dt;
      o.vel.y -= 3.1 * dt;
      o.group.position.addScaledVector(o.vel, dt);
      if (o.group.position.x < -2.05) { o.group.position.x = -2.05; o.vel.x = Math.abs(o.vel.x) * 0.82; }
      if (o.group.position.x > 2.05) { o.group.position.x = 2.05; o.vel.x = -Math.abs(o.vel.x) * 0.82; }
      if (o.group.position.y < -0.55) { o.group.position.y = -0.55; o.vel.y = Math.abs(o.vel.y) * 0.65; }
      o.mesh.rotation.y += dt * 4.2;
      o.mesh.rotation.x += dt * 1.5;
      const sc = o.life > o.ttl - 0.35 ? Math.max(0.01, (o.ttl - o.life) / 0.35) : 1 + Math.sin(t * 10) * 0.09;
      o.group.scale.setScalar(sc);
      if (o.life >= o.ttl) {
        this.root.remove(o.group);
        this.bonusOrbs.splice(i, 1);
      }
    }

    this._syncPendulumTransform();
  }
}
