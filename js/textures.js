import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Warm Golden-Hour-to-Festive-Twilight HDR Studio Environment Map (Bright Specular Pops!)
export function createFestiveEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(24, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      void main() {
        float y = vP.y * 0.5 + 0.5;
        vec3 bot = vec3(0.95, 0.78, 0.68);
        vec3 hor = vec3(1.00, 0.76, 0.58);
        vec3 top = vec3(0.26, 0.58, 0.98);
        vec3 col = mix(bot, hor, smoothstep(0.30, 0.52, y));
        col = mix(col, top, smoothstep(0.52, 0.92, y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.8, 4.1, 2.8) }));
  sun.position.set(10, 13, 8);
  envScene.add(sun);

  const rim = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.6, 3.8) }));
  rim.position.set(-12, 7, -6);
  envScene.add(rim);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

// Scalloped Festive Crepe-Paper Piñata Fringe Texture + Tactile Bump Map!
function createPinataFringeTex() {
  const W = 512, H = 512;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const bc = makeCanvas(W, H);
  const bg = bc.getContext('2d');
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, W, H);

  const bands = ['#ff4268', '#ffbe24', '#22d4c8', '#4692ff', '#ff7a32', '#fff4d4', '#d856ff', '#ff4268'];
  const rows = 14;
  const rowH = H / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const col = bands[r % bands.length];
    g.fillStyle = col;
    g.fillRect(0, y0, W, rowH + 2);

    // Subtle metallic confetti sparkle strip every 3rd band
    if (r % 3 === 1) {
      g.fillStyle = 'rgba(255, 250, 210, 0.25)';
      g.fillRect(0, y0, W, rowH * 0.45);
    }

    // Crisp scalloped fringe cuts along the bottom of every crepe paper row!
    const cuts = 32;
    const step = W / cuts;
    for (let i = 0; i < cuts; i++) {
      const x = i * step;
      g.fillStyle = 'rgba(24, 16, 42, 0.16)';
      g.beginPath();
      g.arc(x + step * 0.5, y0 + rowH, step * 0.48, Math.PI, Math.PI * 2);
      g.fill();

      g.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x + step * 0.5, y0 + rowH * 0.42);
      g.lineTo(x + step * 0.5, y0 + rowH);
      g.stroke();

      bg.fillStyle = '#c8c8c8';
      bg.fillRect(x + 2, y0 + 2, step - 4, rowH * 0.65);
      bg.fillStyle = '#484848';
      bg.fillRect(x, y0 + rowH - 5, step, 5);
    }
  }

  return { map: toTex(c), bumpMap: toTex(bc, 1, 1, false) };
}

// Striped Metallic Star-Horn Cone Texture!
function createHornTex() {
  const W = 256, H = 256;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const cols = ['#ffbe28', '#ff486c', '#26dcd2', '#ff8a28', '#fff5dc'];
  const rows = 8;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = cols[r % cols.length];
    g.fillRect(0, r * rh, W, rh + 1);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, r * rh, W, 5);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, r * rh + rh - 4, W, 4);
  }
  return toTex(c);
}

// Crisp Glossy "2026" Medallion Emblem pinned on front of the Piñata!
function createBadgeTex(text = '2026', bgTop = '#fff8df', bgBot = '#ffd248', stroke = '#ff4464') {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);

  // Scalloped rosette seal background
  const cx = S / 2, cy = S / 2;
  g.fillStyle = stroke;
  g.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = i % 2 === 0 ? 236 : 210;
    if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();

  const rad = g.createLinearGradient(0, 40, 0, S - 40);
  rad.addColorStop(0, bgTop);
  rad.addColorStop(1, bgBot);
  g.fillStyle = rad;
  g.beginPath();
  g.arc(cx, cy, 188, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#ffffff';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(cx, cy, 172, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = '#ff4464';
  g.font = '900 44px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText('BYE-BYE', cx, cy - 52);

  g.fillStyle = '#182c48';
  g.font = '900 116px "Trebuchet MS", sans-serif';
  g.fillText(text, cx, cy + 54);

  g.fillStyle = '#e8880c';
  g.font = '900 32px "Trebuchet MS", sans-serif';
  g.fillText('★ SMASH ME! ★', cx, cy + 114);

  return toTex(c);
}

// Bright Sunlit Mosaic Terrace Floor Texture
function createTerraceFloorTex() {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#f8ebd6';
  g.fillRect(0, 0, S, S);
  const step = 128;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const shade = 240 + Math.floor(hash(x * 7 + y * 13) * 12);
      g.fillStyle = `rgb(${shade}, ${shade - 12}, ${shade - 28})`;
      g.fillRect(x + 3, y + 3, step - 6, step - 6);
    }
  }
  // Festive golden starburst compass inlay in center
  g.strokeStyle = 'rgba(236, 174, 48, 0.35)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(S / 2, S / 2, 180, 0, Math.PI * 2);
  g.stroke();
  return toTex(c, 3, 3, true);
}

// Lucky Red Envelope / Gold Coin Bonus Orb Texture
function createLuckyOrbTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#ff5c6c');
  grad.addColorStop(1, '#d81636');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  g.fillStyle = '#ffe052';
  g.fillRect(0, 108, S, 40);
  g.fillStyle = '#182c48';
  g.font = '900 28px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText('★ 2027 ★', 64, 138);
  g.fillText('★ 2027 ★', 192, 138);
  return toTex(c);
}

function createRadialTex(stops) {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  stops.forEach(([o, col]) => rad.addColorStop(o, col));
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  return toTex(c);
}

function createSparkTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 28);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.32, 'rgba(255,244,180,0.72)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(32, 2); g.lineTo(36, 28); g.lineTo(62, 32); g.lineTo(36, 36);
  g.lineTo(32, 62); g.lineTo(28, 36); g.lineTo(2, 32); g.lineTo(28, 28);
  g.closePath();
  g.fill();
  return toTex(c);
}

export function createNewYearTextures(renderer) {
  return {
    env: createFestiveEnvMap(renderer),
    fringe: createPinataFringeTex(),
    horn: createHornTex(),
    badge2026: createBadgeTex('2026'),
    floor: createTerraceFloorTex(),
    luckyOrb: createLuckyOrbTex(),
    glow: createRadialTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,238,175,0.62)'], [1, 'rgba(255,255,255,0)']]),
    spark: createSparkTex(),
  };
}
