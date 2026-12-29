import * as THREE from '../vendor/three.module.min.js';

export const FLOOR_Y = -2.35;
export const ANCHOR_Y = 4.25;

class SpritePool {
  constructor(parent, count, texture, additive = false) {
    this.items = [];
    this.cursor = 0;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      parent.add(s);
      this.items.push({ s, vel: new THREE.Vector3(), life: 0, ttl: 1, grav: -8, size0: 0.28, size1: 0.04, alpha: 1, active: false });
    }
  }

  spawn(pos, vel, { ttl = 0.72, grav = -8, size0 = 0.30, size1 = 0.04, color = '#ffffff', alpha = 1 } = {}) {
    const it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    it.active = true;
    it.s.visible = true;
    it.s.position.copy(pos);
    it.vel.copy(vel);
    it.life = 0;
    it.ttl = ttl;
    it.grav = grav;
    it.size0 = size0;
    it.size1 = size1;
    it.alpha = alpha;
    it.s.material.color.set(color);
    it.s.material.opacity = alpha;
    it.s.scale.setScalar(size0);
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.active) continue;
      it.life += dt;
      if (it.life >= it.ttl) { it.active = false; it.s.visible = false; continue; }
      const k = it.life / it.ttl;
      it.vel.y += it.grav * dt;
      it.s.position.addScaledVector(it.vel, dt);
      it.s.scale.setScalar(it.size0 + (it.size1 - it.size0) * k);
      it.s.material.opacity = it.alpha * (1 - k * k);
    }
  }
}

// 110 Real Tumbling 3D Metallic Gold Lucky Coins & Glossy Candies bouncing across the terrace!
class CandyCoinPool {
  constructor(parent, count = 110) {
    // Gleaming octagonal gold coins & plump candy capsules via InstancedMesh
    const coinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.055, 14);
    const coinMat = new THREE.MeshPhysicalMaterial({ color: '#ffd838', metalness: 0.75, roughness: 0.18, clearcoat: 0.9, envMapIntensity: 1.3 });
    this.coins = new THREE.InstancedMesh(coinGeo, coinMat, count);
    this.coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coins.frustumCulled = false;

    const candyGeo = new THREE.CapsuleGeometry(0.095, 0.14, 6, 12);
    const candyMat = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1.0, envMapIntensity: 1.0 });
    this.candies = new THREE.InstancedMesh(candyGeo, candyMat, count);
    this.candies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.candies.frustumCulled = false;

    const palette = ['#ff4268', '#24dfd0', '#ffaa22', '#4a98ff', '#d856ff', '#ff7842', '#52e078'];
    const col = new THREE.Color();
    this.coinData = [];
    this.candyData = [];
    this.dummy = new THREE.Object3D();
    this.cCur = 0;
    this.kCur = 0;

    for (let i = 0; i < count; i++) {
      col.set(palette[i % palette.length]);
      this.candies.setColorAt(i, col);
      this.coinData.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, active: false });
      this.candyData.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, active: false });
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.coins.setMatrixAt(i, this.dummy.matrix);
      this.candies.setMatrixAt(i, this.dummy.matrix);
    }
    this.candies.instanceColor.needsUpdate = true;
    parent.add(this.coins, this.candies);
  }

  burst(origin, count = 16, power = 4.6, dirBias = null) {
    for (let i = 0; i < count; i++) {
      const isCoin = i % 2 === 0;
      const arr = isCoin ? this.coinData : this.candyData;
      const idx = isCoin ? (this.cCur = (this.cCur + 1) % arr.length) : (this.kCur = (this.kCur + 1) % arr.length);
      const d = arr[idx];
      d.active = true;
      d.life = 0;
      d.p.copy(origin);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.85) * power;
      const bx = dirBias ? dirBias.x * 2.2 : 0;
      d.v.set(Math.cos(a) * sp + bx, 2.2 + Math.random() * power * 0.9, Math.sin(a) * sp * 0.75 + 0.8);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.rv.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    }
  }

  _stepArr(arr, mesh, dt) {
    let any = false;
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i];
      if (!d.active) continue;
      any = true;
      d.life += dt;
      d.v.y -= 15.5 * dt;
      d.p.addScaledVector(d.v, dt);
      d.r.x += d.rv.x * dt;
      d.r.y += d.rv.y * dt;
      if (d.p.y < FLOOR_Y + 0.14 && d.v.y < 0) {
        d.p.y = FLOOR_Y + 0.14;
        d.v.y = -d.v.y * 0.48;
        d.v.x *= 0.78;
        d.v.z *= 0.78;
        d.rv.multiplyScalar(0.80);
      }
      const s = d.life > 3.0 ? Math.max(0, 1 - (d.life - 3.0) / 0.5) : 1;
      if (s <= 0.01) { d.active = false; this.dummy.scale.setScalar(0); }
      else { this.dummy.position.copy(d.p); this.dummy.rotation.copy(d.r); this.dummy.scale.setScalar(s); }
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any) mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    this._stepArr(this.coinData, this.coins, dt);
    this._stepArr(this.candyData, this.candies, dt);
  }
}

class ConfettiPool {
  constructor(parent, count = 300) {
    const geo = new THREE.BoxGeometry(0.125, 0.016, 0.08);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.30, metalness: 0.18 });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.data = [];
    this.cursor = 0;
    this.dummy = new THREE.Object3D();
    const palette = ['#ff4268', '#ffd844', '#24dfd0', '#489cff', '#ff8c38', '#ffffff', '#d868ff'];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      col.set(palette[i % palette.length]);
      this.mesh.setColorAt(i, col);
      this.data.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, active: false });
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceColor.needsUpdate = true;
    parent.add(this.mesh);
  }

  burst(origin, count = 48, power = 5.2) {
    for (let i = 0; i < count; i++) {
      const d = this.data[this.cursor];
      this.cursor = (this.cursor + 1) % this.data.length;
      d.active = true;
      d.life = 0;
      d.p.copy(origin);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.85) * power;
      d.v.set(Math.cos(a) * sp, 2.4 + Math.random() * power * 1.15, Math.sin(a) * sp);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.rv.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    }
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < this.data.length; i++) {
      const d = this.data[i];
      if (!d.active) continue;
      any = true;
      d.life += dt;
      d.v.y -= 6.2 * dt;
      d.v.x *= Math.exp(-0.9 * dt);
      d.v.z *= Math.exp(-0.9 * dt);
      d.p.addScaledVector(d.v, dt);
      d.r.x += d.rv.x * dt;
      d.r.y += d.rv.y * dt;
      const s = d.life > 2.1 ? Math.max(0, 1 - (d.life - 2.1) / 0.55) : 1;
      if (s <= 0.01 || d.p.y < FLOOR_Y - 0.4) { d.active = false; this.dummy.scale.setScalar(0); }
      else { this.dummy.position.copy(d.p); this.dummy.rotation.copy(d.r); this.dummy.scale.setScalar(s); }
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any || this._wasAny) this.mesh.instanceMatrix.needsUpdate = true;
    this._wasAny = any;
  }
}

// 5x5 Pixel-Dot Font Coords for GIANT "2027" Aerial Firework Burst in the New Year Sky!
const DIGIT_MAP = {
  '2': [[0,4],[1,4],[2,4],[3,4],[3,3],[3,2],[2,2],[1,2],[0,2],[0,1],[0,0],[1,0],[2,0],[3,0]],
  '0': [[0,4],[1,4],[2,4],[3,4],[0,3],[3,3],[0,2],[3,2],[0,1],[3,1],[0,0],[1,0],[2,0],[3,0]],
  '7': [[0,4],[1,4],[2,4],[3,4],[3,3],[2,2],[1,1],[1,0]],
};

export class CelebrationTerrace {
  constructor(scene, tex) {
    this.scene = scene;
    this.t = tex;
    this.time = 0;
    this.phase = 0;      // Smoothly morphs 0 (Golden Sunset 2026) -> 0.5 (Rosy Twilight) -> 1.0 (Luminous Sapphire 2027!)
    this.targetPhase = 0;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.clouds = [];
    this.lanterns = [];
    this.balloons = [];
    this.bulbs = [];
    this.pennants = [];
    this.shockwaves = [];

    this._initMaterials();
    this._buildSkyAndHarbor();
    this._buildTerraceArchAndDecor();

    this.sparkPool = new SpritePool(this.root, 380, tex.spark, true);
    this.candyPool = new CandyCoinPool(this.root, 110);
    this.confetti = new ConfettiPool(this.root, 300);
  }

  _initMaterials() {
    this.m = {
      floor: new THREE.MeshStandardMaterial({ map: this.t.floor, roughness: 0.62, envMapIntensity: 0.30 }),
      whiteMatte: new THREE.MeshStandardMaterial({ color: '#fffbf4', roughness: 0.42, envMapIntensity: 0.38 }),
      goldTrim: new THREE.MeshPhysicalMaterial({ color: '#f8c848', metalness: 0.85, roughness: 0.18, envMapIntensity: 1.35 }),
      woodBeam: new THREE.MeshStandardMaterial({ color: '#e6b882', roughness: 0.48, envMapIntensity: 0.36 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#e0f6ff', transparent: true, opacity: 0.22, roughness: 0.08, clearcoat: 1.0 }),
      bulbGlow: new THREE.MeshBasicMaterial({ color: '#fff2b0' }),
      wire: new THREE.MeshBasicMaterial({ color: '#3b4a5e' }),
      lanternBody: new THREE.MeshBasicMaterial({ color: '#ffca5c' }),
    };
  }

  _buildSkyAndHarbor() {
    this.scene.environment = this.t.env;

    // 1. Dynamic 3-Stage New Year's Eve Celebration Sky Dome (Golden Sunset -> Coral Twilight -> Luminous Jewel Sapphire!)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uPhase: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uPhase;
        uniform float uTime;
        varying vec3 vP;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

        void main() {
          float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
          float p1 = clamp(uPhase * 2.0, 0.0, 1.0);
          float p2 = clamp((uPhase - 0.5) * 2.0, 0.0, 1.0);

          // Stage 0: Bright Warm Golden-Hour Sunset ("BYE 2026")
          vec3 hor0 = vec3(0.98, 0.56, 0.28);
          vec3 mid0 = vec3(0.11, 0.44, 0.88);
          vec3 top0 = vec3(0.03, 0.19, 0.64);

          // Stage 1: Radiant Rosy-Coral Celebration Twilight ("COUNTDOWN!")
          vec3 hor1 = vec3(0.84, 0.24, 0.36);
          vec3 mid1 = vec3(0.14, 0.16, 0.56);
          vec3 top1 = vec3(0.04, 0.08, 0.36);

          // Stage 2: Rich Luminous Royal-Sapphire New Year Sky ("HELLO 2027!")
          vec3 hor2 = vec3(0.16, 0.10, 0.36);
          vec3 mid2 = vec3(0.035, 0.068, 0.29);
          vec3 top2 = vec3(0.012, 0.028, 0.16);

          vec3 hor = mix(mix(hor0, hor1, p1), hor2, p2);
          vec3 mid = mix(mix(mid0, mid1, p1), mid2, p2);
          vec3 top = mix(mix(top0, top1, p1), top2, p2);

          vec3 col = mix(hor * 0.85, hor, smoothstep(0.42, 0.50, h));
          col = mix(col, mid, smoothstep(0.50, 0.70, h));
          col = mix(col, top, smoothstep(0.70, 0.95, h));

          // Golden horizon sun-glow fades softly into twinkling festive stars at midnight!
          vec3 sunDir = normalize(vec3(0.35, 0.18, -0.92));
          float s = max(0.0, dot(vP, sunDir));
          col += vec3(1.0, 0.82, 0.46) * pow(s, 7.0) * 0.48 * (1.0 - p2 * 0.75);

          if (uPhase > 0.35 && vP.y > 0.06) {
            vec2 grid = floor(vP.xz / max(0.18, vP.y) * 28.0);
            float rnd = hash(grid);
            if (rnd > 0.972) {
              float tw = 0.55 + 0.45 * sin(uTime * 4.5 + rnd * 80.0);
              col += vec3(1.0, 0.95, 0.78) * tw * smoothstep(0.35, 0.95, uPhase) * 0.95;
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(72, 32, 20), this.skyMat));

    // 2. Sparkling Harbor Water reflecting golden sunset -> midnight fireworks & lanterns!
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPhase: { value: 0 } },
      vertexShader: 'varying vec3 vPos; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `
        uniform float uTime;
        uniform float uPhase;
        varying vec3 vPos;
        void main() {
          vec2 p = vPos.xz * 0.36;
          float w1 = sin(p.x * 2.2 + uTime * 1.4 + sin(p.y * 1.5 - uTime * 0.7));
          float w2 = cos(p.y * 2.6 - uTime * 1.1 + cos(p.x * 1.8 + uTime * 0.5));
          float w = (w1 + w2) * 0.5;
          vec3 dayCol = mix(vec3(0.06, 0.42, 0.72), vec3(0.14, 0.68, 0.84), smoothstep(-0.5, 0.85, w));
          vec3 nightCol = mix(vec3(0.04, 0.14, 0.42), vec3(0.18, 0.24, 0.62), smoothstep(-0.5, 0.85, w));
          vec3 col = mix(dayCol, nightCol, uPhase);
          float glint = pow(max(0.0, w * 0.5 + 0.5), 5.5);
          col += mix(vec3(1.0, 0.90, 0.68), vec3(1.0, 0.76, 0.42), uPhase) * glint * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const harbor = new THREE.Mesh(new THREE.PlaneGeometry(92, 42), this.waterMat);
    harbor.rotation.x = -Math.PI / 2;
    harbor.position.set(0, FLOOR_Y - 0.65, -24);
    this.root.add(harbor);

    // 3. Soft Glowing Clouds drifting across the sunset sky
    [[-4.2, 4.4, -22, 0.95], [4.4, 5.0, -24, 1.05], [0.2, 5.9, -26, 0.92]].forEach(([x, y, z, s], idx) => {
      const cg = new THREE.Group();
      cg.position.set(x, y, z);
      cg.scale.setScalar(s);
      const cMat = new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.9, envMapIntensity: 0.25 });
      [[0, 0, 0, 1.2], [-1.0, -0.2, 0.1, 0.85], [1.05, -0.18, 0.05, 0.92]].forEach(([px, py, pz, pr]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 10), cMat);
        puff.position.set(px, py, pz);
        puff.scale.set(1.25, 0.72, 0.85);
        cg.add(puff);
      });
      this.root.add(cg);
      this.clouds.push({ g: cg, x0: x, ph: idx * 1.4, mat: cMat });
    });

    // 4. Warm Festive Lighting (keeps 3D Piñata & 2027 Balloons brightly lit even during midnight fireworks!)
    this.hemi = new THREE.HemisphereLight('#ffdcb8', '#98a6d4', 0.86);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff0cc', 1.75);
    this.sun.position.set(5.5, 10.5, 7.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -5.5;
    this.sun.shadow.camera.right = 5.5;
    this.sun.shadow.camera.top = 7.0;
    this.sun.shadow.camera.bottom = -4.5;
    this.sun.shadow.bias = -0.00045;
    this.scene.add(this.sun);

    this.rimLight = new THREE.DirectionalLight('#86d4ff', 0.82);
    this.rimLight.position.set(-6.5, 4.5, -4.5);
    this.scene.add(this.rimLight);

    this.partyGlow = new THREE.PointLight('#ffd278', 1.2, 16);
    this.partyGlow.position.set(0, 2.2, 3.6);
    this.scene.add(this.partyGlow);
  }

  _buildTerraceArchAndDecor() {
    const m = this.m;

    // Warm Sunlit Mosaic Terrace Floor (`FLOOR_Y = -2.35`)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 14), m.floor);
    floor.position.set(0, FLOOR_Y - 0.2, 0.5);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Crisp White Architectural Patio Railing + Glass Balustrade overlooking the bay!
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.14, 0.18), m.whiteMatte);
    railTop.position.set(0, FLOOR_Y + 1.85, -5.8);
    this.root.add(railTop);
    const railGlass = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.75), m.glass);
    railGlass.position.set(0, FLOOR_Y + 0.92, -5.8);
    this.root.add(railGlass);
    [-6.0, -3.0, 0, 3.0, 6.0].forEach((rx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), m.whiteMatte);
      post.position.set(rx, FLOOR_Y + 0.92, -5.8);
      this.root.add(post);
    });

    // Twin Sculpted Festive Celebration Arch Pillars + Overhead Piñata Crossbeam (`y = ANCHOR_Y`)!
    [-2.55, 2.55].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 6.9, 16), m.whiteMatte);
      col.position.set(px, FLOOR_Y + 3.45, 0);
      col.castShadow = true;
      this.root.add(col);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.05, 10, 20), m.goldTrim);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(px, ANCHOR_Y - 0.05, 0);
      this.root.add(collar);
    });

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.6, 16), m.woodBeam);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, ANCHOR_Y, 0);
    this.root.add(beam);

    const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 20), m.goldTrim);
    anchorRing.position.set(0, ANCHOR_Y - 0.14, 0);
    this.root.add(anchorRing);

    // Alternating Glowing Warm Café Bulbs & Colorful Triangle Fiesta Pennants spanning the arch!
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.55, ANCHOR_Y - 0.05, -0.4),
      new THREE.Vector3(-1.3, ANCHOR_Y - 0.55, -0.4),
      new THREE.Vector3(0.0, ANCHOR_Y - 0.68, -0.4),
      new THREE.Vector3(1.3, ANCHOR_Y - 0.55, -0.4),
      new THREE.Vector3(2.55, ANCHOR_Y - 0.05, -0.4),
    ]);
    this.root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 6, false), m.wire));

    const flagGeo = new THREE.ConeGeometry(0.16, 0.30, 3);
    const flagCols = ['#ff4468', '#ffd238', '#22d4c8', '#4898ff', '#ff8636'];
    for (let i = 1; i <= 11; i++) {
      const pt = curve.getPoint(i / 12);
      if (i % 2 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), m.bulbGlow);
        bulb.position.copy(pt).add(new THREE.Vector3(0, -0.12, 0));
        this.root.add(bulb);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: this.t.glow, color: '#ffe078', transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        halo.position.copy(bulb.position);
        halo.scale.setScalar(0.55);
        this.root.add(halo);
        this.bulbs.push({ halo, ph: i * 0.9 });
      } else {
        const fm = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: flagCols[Math.floor(i / 2) % flagCols.length], roughness: 0.45 }));
        fm.rotation.x = Math.PI;
        fm.scale.set(1, 1, 0.16);
        fm.position.copy(pt).add(new THREE.Vector3(0, -0.16, 0.02));
        this.root.add(fm);
        this.pennants.push({ mesh: fm, ph: i * 0.7 });
      }
    }

    // Glossy Floating Celebration Helium Balloons framing left & right terrace corners!
    const bGeo = new THREE.SphereGeometry(0.46, 20, 16);
    const bSpecs = [
      [-2.55, -0.4, -2.6, '#ff486c'],
      [-2.15, 0.32, -3.1, '#ffd438'],
      [2.55, -0.32, -2.6, '#26dcd2'],
      [2.15, 0.38, -3.1, '#ff7a36'],
    ];
    bSpecs.forEach(([bx, by, bz, col], idx) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      const bMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.14, metalness: 0.18, clearcoat: 1.0, envMapIntensity: 1.2 });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      bMesh.scale.set(0.92, 1.12, 0.92);
      bg.add(bMesh);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 8), bMat);
      knot.position.y = -0.54;
      bg.add(knot);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.2, 6), m.wire);
      str.position.y = -1.65;
      bg.add(str);
      this.root.add(bg);
      this.balloons.push({ g: bg, y0: by, ph: idx * 1.5 });
    });

    // 22 Warm Glowing Floating New Year Paper Sky-Lanterns rising smoothly over the harbor!
    const lanGeo = new THREE.CylinderGeometry(0.22, 0.15, 0.34, 12);
    for (let i = 0; i < 22; i++) {
      const lg = new THREE.Group();
      const body = new THREE.Mesh(lanGeo, m.lanternBody);
      lg.add(body);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.t.glow, color: '#ffae42', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      halo.scale.setScalar(1.2);
      lg.add(halo);
      const lx = (Math.random() - 0.5) * 18;
      const ly = -3.0 + Math.random() * 10;
      const lz = -9.5 - Math.random() * 14;
      lg.position.set(lx, ly, lz);
      this.root.add(lg);
      this.lanterns.push({ g: lg, halo, x0: lx, y: ly, sp: 0.38 + Math.random() * 0.42, ph: Math.random() * 6 });
    }
  }

  setCelebrationPhase(p) {
    this.targetPhase = Math.max(0, Math.min(1, p));
  }

  spawnShockwave(pos, color = '#ffe04d', maxR = 2.8) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.46, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    mesh.position.copy(pos);
    this.root.add(mesh);
    this.shockwaves.push({ mesh, t: 0, maxR });
  }

  spawnHitBurst(pos, isCrit = false, dirBias = null) {
    this.candyPool.burst(pos, isCrit ? 22 : 10, isCrit ? 5.6 : 4.2, dirBias);
    this.confetti.burst(pos, isCrit ? 52 : 20, isCrit ? 5.2 : 3.8);
    this.spawnShockwave(pos, isCrit ? '#ffe04d' : '#ff6c92', isCrit ? 3.2 : 1.9);
    const cnt = isCrit ? 26 : 12;
    for (let i = 0; i < cnt; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.8 + Math.random() * 3.4;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * sp, 1.5 + Math.random() * 3.0, Math.sin(a) * sp), {
        ttl: 0.55, grav: -7, size0: isCrit ? 0.36 : 0.24, size1: 0.03, color: i % 2 ? '#ffffff' : (isCrit ? '#ffe04d' : '#ff8a48'), alpha: 1,
      });
    }
  }

  spawnFirework(x = 0, y = 4.2, z = -10.5) {
    const pos = new THREE.Vector3(x, y, z);
    const cols = ['#ff4868', '#ffe04a', '#36f0e6', '#ff8e38', '#d86eff', '#ffffff'];
    const mainCol = cols[Math.floor(Math.random() * cols.length)];
    for (let i = 0; i < 38; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const sp = 3.2 + Math.random() * 3.8;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp + 1.2, Math.sin(ph) * Math.sin(th) * sp), {
        ttl: 0.92 + Math.random() * 0.36, grav: -4.2, size0: 0.46, size1: 0.05, color: i % 3 === 0 ? '#ffffff' : mainCol, alpha: 1,
      });
    }
    this.spawnShockwave(pos, mainCol, 4.6);
  }

  // GIANT GLOWING "2027" CONSTELLATION FIREWORK IN THE NEW YEAR SKY!!
  spawn2027SkyFirework() {
    const text = '2027';
    const colors = ['#ffe44d', '#ff5478', '#38f4e8', '#ffe44d'];
    const z = -11.5;
    const baseY = 3.4;
    const step = 0.42;
    const charW = 5.2 * step;
    const startX = -((text.length - 1) * charW) * 0.5 - 1.5 * step;

    for (let ci = 0; ci < text.length; ci++) {
      const pts = DIGIT_MAP[text[ci]];
      const ox = startX + ci * charW;
      const col = colors[ci];
      for (const [px, py] of pts) {
        const pos = new THREE.Vector3(ox + px * step, baseY + py * step, z);
        this.sparkPool.spawn(pos, new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.25 + Math.random() * 0.3, 0), {
          ttl: 2.1 + Math.random() * 0.45,
          grav: -0.55,
          size0: 0.58,
          size1: 0.14,
          color: col,
          alpha: 1,
        });
      }
    }
    this.spawnShockwave(new THREE.Vector3(0, baseY + 0.9, z), '#ffe44d', 6.2);
  }

  update(dt, camera = null) {
    this.time += dt;
    const t = this.time;

    this.phase += (this.targetPhase - this.phase) * Math.min(1, dt * 2.2);
    this.skyMat.uniforms.uPhase.value = this.phase;
    this.skyMat.uniforms.uTime.value = t;
    this.waterMat.uniforms.uTime.value = t;
    this.waterMat.uniforms.uPhase.value = this.phase;

    // Bright warm lighting stays luminous & celebratory throughout the sunset -> midnight shift!
    this.sun.intensity = 1.75 - this.phase * 0.50;
    this.partyGlow.intensity = 1.15 + this.phase * 1.35;

    for (const c of this.clouds) {
      c.g.position.x = c.x0 + Math.sin(t * 0.14 + c.ph) * 1.4;
      c.mat.color.setRGB(1.0 - this.phase * 0.42, 0.96 - this.phase * 0.44, 0.94 - this.phase * 0.20);
    }
    for (const b of this.bulbs) b.halo.scale.setScalar(0.52 + this.phase * 0.24 + Math.sin(t * 4.4 + b.ph) * 0.08);
    for (const p of this.pennants) p.mesh.rotation.z = Math.sin(t * 3.0 + p.ph) * 0.12;
    for (const bl of this.balloons) bl.g.position.y = bl.y0 + Math.sin(t * 2.1 + bl.ph) * 0.14;

    // Sky lanterns float gracefully upward as midnight approaches!
    const lanVis = Math.max(0.15, Math.min(1, (this.phase - 0.05) * 1.35));
    for (const l of this.lanterns) {
      l.y += dt * l.sp * (0.5 + this.phase * 1.1);
      if (l.y > 8.5) l.y = -2.8;
      l.g.position.set(l.x0 + Math.sin(t * 0.9 + l.ph) * 0.45, l.y, l.g.position.z);
      l.g.scale.setScalar(0.55 + lanVis * 0.65);
      l.halo.material.opacity = 0.22 + lanVis * 0.60;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.t += dt * 2.5;
      if (sw.t >= 1) { this.root.remove(sw.mesh); this.shockwaves.splice(i, 1); continue; }
      sw.mesh.scale.setScalar(1 + sw.t * sw.maxR * 2.2);
      sw.mesh.material.opacity = (1 - sw.t) * 0.92;
      if (camera) sw.mesh.lookAt(camera.position);
    }

    this.sparkPool.update(dt);
    this.candyPool.update(dt);
    this.confetti.update(dt);
  }
}
