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

class CandyCoinPool {
  constructor(parent, count = 120) {
    const coinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.055, 14);
    const coinMat = new THREE.MeshPhysicalMaterial({ color: '#ffd838', metalness: 0.78, roughness: 0.16, clearcoat: 0.95, envMapIntensity: 1.35 });
    this.coins = new THREE.InstancedMesh(coinGeo, coinMat, count);
    this.coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coins.frustumCulled = false;

    const candyGeo = new THREE.CapsuleGeometry(0.095, 0.14, 6, 12);
    const candyMat = new THREE.MeshPhysicalMaterial({ roughness: 0.14, clearcoat: 1.0, envMapIntensity: 1.05 });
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

  burst(origin, count = 18, power = 4.8, dirBias = null) {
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
      const s = d.life > 3.2 ? Math.max(0, 1 - (d.life - 3.2) / 0.5) : 1;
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
  constructor(parent, count = 320) {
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

  burst(origin, count = 52, power = 5.2) {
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
    this.phase = 0;
    this.targetPhase = 0;
    this.fountainsActive = false;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.clouds = [];
    this.lanterns = [];
    this.balloons = [];
    this.bulbs = [];
    this.pennants = [];
    this.shockwaves = [];
    this.skylineWins = [];

    this._initMaterials();
    this._buildSkyAndHarborSkyline();
    this._buildTerraceArchAndDecor();

    this.sparkPool = new SpritePool(this.root, 460, tex.spark, true);
    this.candyPool = new CandyCoinPool(this.root, 120);
    this.confetti = new ConfettiPool(this.root, 320);
  }

  _initMaterials() {
    this.m = {
      floor: new THREE.MeshStandardMaterial({ map: this.t.floor, roughness: 0.60, envMapIntensity: 0.30 }),
      whiteMatte: new THREE.MeshStandardMaterial({ color: '#fffbf4', roughness: 0.42, envMapIntensity: 0.38 }),
      goldTrim: new THREE.MeshPhysicalMaterial({ color: '#f8c848', metalness: 0.86, roughness: 0.18, envMapIntensity: 1.38 }),
      woodBeam: new THREE.MeshStandardMaterial({ color: '#e6b882', roughness: 0.48, envMapIntensity: 0.36 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#e0f6ff', transparent: true, opacity: 0.22, roughness: 0.08, clearcoat: 1.0 }),
      bulbGlow: new THREE.MeshBasicMaterial({ color: '#fff2b0' }),
      wire: new THREE.MeshBasicMaterial({ color: '#3b4a5e' }),
      lanternBody: new THREE.MeshBasicMaterial({ color: '#ffca5c' }),
      cityBody: new THREE.MeshStandardMaterial({ color: '#647ea8', roughness: 0.82 }),
      cityWin: new THREE.MeshBasicMaterial({ color: '#ffe484', transparent: true, opacity: 0.25 }),
      ferrisRing: new THREE.MeshBasicMaterial({ color: '#ffd464', transparent: true, opacity: 0.38 }),
    };
  }

  _buildSkyAndHarborSkyline() {
    this.scene.environment = this.t.env;

    // 1. Dynamic 3-Stage New Year Sky Dome (Warm Golden Sunset -> Coral Twilight -> Deep Luminous Royal-Sapphire!)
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

          vec3 hor0 = vec3(0.98, 0.56, 0.28);
          vec3 mid0 = vec3(0.11, 0.44, 0.88);
          vec3 top0 = vec3(0.03, 0.19, 0.64);

          vec3 hor1 = vec3(0.82, 0.22, 0.36);
          vec3 mid1 = vec3(0.12, 0.14, 0.52);
          vec3 top1 = vec3(0.035, 0.07, 0.32);

          vec3 hor2 = vec3(0.11, 0.065, 0.28);
          vec3 mid2 = vec3(0.022, 0.045, 0.21);
          vec3 top2 = vec3(0.008, 0.018, 0.11);

          vec3 hor = mix(mix(hor0, hor1, p1), hor2, p2);
          vec3 mid = mix(mix(mid0, mid1, p1), mid2, p2);
          vec3 top = mix(mix(top0, top1, p1), top2, p2);

          vec3 col = mix(hor * 0.85, hor, smoothstep(0.42, 0.50, h));
          col = mix(col, mid, smoothstep(0.50, 0.70, h));
          col = mix(col, top, smoothstep(0.70, 0.95, h));

          vec3 sunDir = normalize(vec3(0.35, 0.18, -0.92));
          float s = max(0.0, dot(vP, sunDir));
          col += vec3(1.0, 0.82, 0.46) * pow(s, 7.0) * 0.48 * (1.0 - p2 * 0.78);

          if (uPhase > 0.30 && vP.y > 0.05) {
            vec2 grid = floor(vP.xz / max(0.18, vP.y) * 28.0);
            float rnd = hash(grid);
            if (rnd > 0.968) {
              float tw = 0.55 + 0.45 * sin(uTime * 4.5 + rnd * 80.0);
              col += vec3(1.0, 0.95, 0.80) * tw * smoothstep(0.30, 0.92, uPhase) * 1.15;
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(74, 32, 20), this.skyMat));

    // 2. Sparkling Harbor Water reflecting Sunset Gold -> Midnight City Lights & Fireworks!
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
          vec3 nightCol = mix(vec3(0.025, 0.08, 0.28), vec3(0.10, 0.14, 0.44), smoothstep(-0.5, 0.85, w));
          vec3 col = mix(dayCol, nightCol, uPhase);
          float glint = pow(max(0.0, w * 0.5 + 0.5), 5.2);
          col += mix(vec3(1.0, 0.90, 0.68), vec3(1.0, 0.78, 0.42), uPhase) * glint * 0.72;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const harbor = new THREE.Mesh(new THREE.PlaneGeometry(92, 42), this.waterMat);
    harbor.rotation.x = -Math.PI / 2;
    harbor.position.set(0, FLOOR_Y - 0.65, -24);
    this.root.add(harbor);

    // 3. Waterfront New Year City Skyline Silhouette + Glowing Illuminated Turning Ferris Wheel!
    const cityGroup = new THREE.Group();
    cityGroup.position.set(0, FLOOR_Y - 0.55, -29);
    const towers = [
      [-6.8, 2.2, 1.6], [-4.8, 3.1, 1.4], [-3.2, 1.9, 1.3],
      [-1.4, 2.5, 1.2], [1.6, 2.4, 1.3], [3.5, 3.4, 1.5], [5.4, 2.6, 1.4], [7.2, 2.0, 1.6],
    ];
    towers.forEach(([bx, bh, bw]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.2), this.m.cityBody);
      b.position.set(bx, bh * 0.5, 0);
      cityGroup.add(b);
      for (let wy = 0.45; wy < bh - 0.35; wy += 0.48) {
        for (let wx = -bw * 0.28; wx <= bw * 0.28; wx += bw * 0.28) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.22), this.m.cityWin);
          w.position.set(bx + wx, wy, 0.62);
          cityGroup.add(w);
        }
      }
    });

    // Iconic Waterfront Illuminated Celebration Ferris Wheel rotating gently on the right coast!
    this.ferrisGroup = new THREE.Group();
    this.ferrisGroup.position.set(4.5, 3.4, -0.5);
    const fRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 8, 36), this.m.ferrisRing);
    this.ferrisGroup.add(fRing);
    const fInner = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.035, 6, 28), this.m.ferrisRing);
    this.ferrisGroup.add(fInner);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.1, 4), this.m.ferrisRing);
      spoke.rotation.z = a;
      this.ferrisGroup.add(spoke);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), this.m.cityWin);
      pod.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0);
      this.ferrisGroup.add(pod);
    }
    cityGroup.add(this.ferrisGroup);
    // Ferris wheel A-frame stand
    const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 6), this.m.cityBody);
    standL.position.set(3.8, 1.7, -0.5);
    standL.rotation.z = -0.22;
    const standR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 6), this.m.cityBody);
    standR.position.set(5.2, 1.7, -0.5);
    standR.rotation.z = 0.22;
    cityGroup.add(standL, standR);

    this.root.add(cityGroup);

    // 4. Soft Glowing Clouds drifting across the sunset sky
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

    // 5. Warm Festive Lighting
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

    this.rimLight = new THREE.DirectionalLight('#86d4ff', 0.84);
    this.rimLight.position.set(-6.5, 4.5, -4.5);
    this.scene.add(this.rimLight);

    this.partyGlow = new THREE.PointLight('#ffd278', 1.2, 16);
    this.partyGlow.position.set(0, 2.2, 3.6);
    this.scene.add(this.partyGlow);
  }

  _buildTerraceArchAndDecor() {
    const m = this.m;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 14), m.floor);
    floor.position.set(0, FLOOR_Y - 0.2, 0.5);
    floor.receiveShadow = true;
    this.root.add(floor);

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

    // Twin Gold Fountain Sparkler Nozzles mounted on the left & right terrace railing!
    [-2.05, 2.05].forEach((nx) => {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.34, 12), m.goldTrim);
      noz.position.set(nx, FLOOR_Y + 2.04, -5.7);
      this.root.add(noz);
    });

    // Sculpted Celebration Arch Pillars + Overhead Piñata Crossbeam (`y = ANCHOR_Y`)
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

    const lanGeo = new THREE.CylinderGeometry(0.22, 0.15, 0.34, 12);
    for (let i = 0; i < 24; i++) {
      const lg = new THREE.Group();
      lg.add(new THREE.Mesh(lanGeo, m.lanternBody));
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

  setFountains(flag) {
    this.fountainsActive = flag;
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
    this.candyPool.burst(pos, isCrit ? 24 : 11, isCrit ? 5.8 : 4.2, dirBias);
    this.confetti.burst(pos, isCrit ? 56 : 22, isCrit ? 5.4 : 3.8);
    this.spawnShockwave(pos, isCrit ? '#ffe04d' : '#ff6c92', isCrit ? 3.4 : 1.9);
    const cnt = isCrit ? 28 : 13;
    for (let i = 0; i < cnt; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.8 + Math.random() * 3.6;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * sp, 1.5 + Math.random() * 3.0, Math.sin(a) * sp), {
        ttl: 0.56, grav: -7, size0: isCrit ? 0.38 : 0.24, size1: 0.03, color: i % 2 ? '#ffffff' : (isCrit ? '#ffe04d' : '#ff8a48'), alpha: 1,
      });
    }
  }

  // Multi-Style 3D Sky Fireworks (0=Chrysanthemum, 1=Golden Willow, 2=Double Ring!)
  spawnFirework(x = 0, y = 4.2, z = -10.5, style = -1) {
    const pos = new THREE.Vector3(x, y, z);
    const cols = ['#ff4868', '#ffe04a', '#36f0e6', '#ff8e38', '#d86eff', '#ffffff'];
    const mainCol = cols[Math.floor(Math.random() * cols.length)];
    const st = style >= 0 ? style : Math.floor(Math.random() * 3);

    if (st === 2) {
      // Crisp Festive Double Concentric Halo Ring Firework!
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * 4.2, Math.sin(a) * 4.2 + 0.6, (Math.random() - 0.5) * 0.6), {
          ttl: 0.95, grav: -2.8, size0: 0.44, size1: 0.04, color: mainCol, alpha: 1,
        });
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * 2.2, Math.sin(a) * 2.2 + 0.6, 0), {
          ttl: 0.80, grav: -2.6, size0: 0.38, size1: 0.04, color: '#ffffff', alpha: 1,
        });
      }
    } else if (st === 1) {
      // Shimmering Golden Willow Cascade!
      for (let i = 0; i < 42; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const sp = 2.4 + Math.random() * 3.4;
        this.sparkPool.spawn(pos, new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp + 1.8, Math.sin(ph) * Math.sin(th) * sp), {
          ttl: 1.25 + Math.random() * 0.35, grav: -5.4, size0: 0.40, size1: 0.05, color: i % 3 === 0 ? '#ffffff' : '#ffe254', alpha: 1,
        });
      }
    } else {
      for (let i = 0; i < 38; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const sp = 3.2 + Math.random() * 3.8;
        this.sparkPool.spawn(pos, new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp + 1.2, Math.sin(ph) * Math.sin(th) * sp), {
          ttl: 0.92 + Math.random() * 0.36, grav: -4.2, size0: 0.46, size1: 0.05, color: i % 3 === 0 ? '#ffffff' : mainCol, alpha: 1,
        });
      }
    }
    this.spawnShockwave(pos, mainCol, 4.8);
  }

  spawn2027SkyFirework() {
    const text = '2027';
    const colors = ['#ffe44d', '#ff5478', '#38f4e8', '#ffe44d'];
    const z = -11.5;
    const baseY = 3.6;
    const step = 0.40;
    const charW = 5.1 * step;
    const startX = -((text.length - 1) * charW) * 0.5 - 1.5 * step;

    for (let ci = 0; ci < text.length; ci++) {
      const pts = DIGIT_MAP[text[ci]];
      const ox = startX + ci * charW;
      const col = colors[ci];
      for (const [px, py] of pts) {
        const pos = new THREE.Vector3(ox + px * step, baseY + py * step, z);
        this.sparkPool.spawn(pos, new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.25 + Math.random() * 0.3, 0), {
          ttl: 2.2 + Math.random() * 0.45,
          grav: -0.50,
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

    this.sun.intensity = 1.75 - this.phase * 0.55;
    this.partyGlow.intensity = 1.15 + this.phase * 1.45;

    // Illuminate distant waterfront skyline & Ferris wheel warmly as evening turns to midnight!
    this.m.cityBody.color.setRGB(0.46 - this.phase * 0.34, 0.54 - this.phase * 0.40, 0.72 - this.phase * 0.38);
    this.m.cityWin.opacity = 0.20 + this.phase * 0.80;
    this.m.ferrisRing.opacity = 0.32 + this.phase * 0.68;
    this.ferrisGroup.rotation.z += dt * 0.22;

    // Continuous shimmering Golden Cold-Sparkler Fountains from the railing during 2027 Finale!
    if (this.fountainsActive && Math.random() < dt * 48) {
      [-2.05, 2.05].forEach((nx) => {
        this.sparkPool.spawn(
          new THREE.Vector3(nx, FLOOR_Y + 2.22, -5.7),
          new THREE.Vector3((Math.random() - 0.5) * 1.2, 4.6 + Math.random() * 2.4, (Math.random() - 0.5) * 0.8),
          { ttl: 0.78, grav: -7.5, size0: 0.34, size1: 0.04, color: Math.random() < 0.4 ? '#ffffff' : '#ffe252', alpha: 0.96 }
        );
      });
    }

    for (const c of this.clouds) {
      c.g.position.x = c.x0 + Math.sin(t * 0.14 + c.ph) * 1.4;
      c.mat.color.setRGB(1.0 - this.phase * 0.50, 0.96 - this.phase * 0.52, 0.94 - this.phase * 0.24);
    }
    for (const b of this.bulbs) b.halo.scale.setScalar(0.52 + this.phase * 0.28 + Math.sin(t * 4.4 + b.ph) * 0.08);
    for (const p of this.pennants) p.mesh.rotation.z = Math.sin(t * 3.0 + p.ph) * 0.12;
    for (const bl of this.balloons) bl.g.position.y = bl.y0 + Math.sin(t * 2.1 + bl.ph) * 0.14;

    const lanVis = Math.max(0.15, Math.min(1, (this.phase - 0.05) * 1.35));
    for (const l of this.lanterns) {
      l.y += dt * l.sp * (0.5 + this.phase * 1.15);
      if (l.y > 8.5) l.y = -2.8;
      l.g.position.set(l.x0 + Math.sin(t * 0.9 + l.ph) * 0.45, l.y, l.g.position.z);
      l.g.scale.setScalar(0.55 + lanVis * 0.68);
      l.halo.material.opacity = 0.22 + lanVis * 0.66;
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
