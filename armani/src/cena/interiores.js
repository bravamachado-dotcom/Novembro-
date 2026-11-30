import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { pbr, simples } from './materiais.js';

// Ambientes internos (hall, garagem, apartamento) com pontos de visita no piso.
// O fundo de cada janela é a cena externa renderizada do ponto real do prédio.

const PEDIREITO = 2.9;

function caixa(g, w, h, d, mat, x, y, z, sombra = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m;
}

// Sala fechada com uma abertura (janela) na parede z = 0, voltada para -z.
function sala(g, W, D, H, matPiso, matParede, janela = true) {
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, D), matPiso);
  piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, D / 2); piso.receiveShadow = true; g.add(piso);
  caixa(g, W, 0.2, D, simples(0xf8f6f2, { roughness: 0.95 }), 0, H + 0.1, D / 2);
  caixa(g, 0.2, H, D, matParede, -W / 2 - 0.1, H / 2, D / 2);
  caixa(g, 0.2, H, D, matParede, W / 2 + 0.1, H / 2, D / 2);
  caixa(g, W + 0.4, H, 0.2, matParede, 0, H / 2, D + 0.1);
  if (!janela) { caixa(g, W + 0.4, H, 0.2, matParede, 0, H / 2, -0.1); return; }
  // Caixilhos e vidro de piso a teto.
  const perfil = simples(0x2b2f33, { roughness: 0.5, metalness: 0.6 });
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / Math.round(W / 2.2)) caixa(g, 0.06, H, 0.12, perfil, x, H / 2, 0);
  caixa(g, W, 0.08, 0.14, perfil, 0, H - 0.04, 0);
  caixa(g, W, 0.08, 0.14, perfil, 0, 0.04, 0);
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0 }));
  vidro.position.set(0, H / 2, 0); vidro.rotation.y = Math.PI; g.add(vidro);
}

function sofa(g, w, x, z, rot, cor = 0xe9e4da) {
  const s = new THREE.Group(); const m = simples(cor, { roughness: 1 });
  caixa(s, w, 0.42, 0.95, m, 0, 0.21, 0); caixa(s, w, 0.45, 0.22, m, 0, 0.62, 0.37);
  caixa(s, 0.22, 0.6, 0.95, m, -w / 2 + 0.11, 0.3, 0); caixa(s, 0.22, 0.6, 0.95, m, w / 2 - 0.11, 0.3, 0);
  for (let i = 0; i < Math.round(w / 0.8); i++) caixa(s, 0.7, 0.14, 0.7, simples(0xf4f1ea, { roughness: 1 }), -w / 2 + 0.55 + i * 0.8, 0.49, -0.05);
  s.position.set(x, 0, z); s.rotation.y = rot; g.add(s); return s;
}

function mesa(g, w, d, h, x, z, mat) {
  const t = new THREE.Group();
  caixa(t, w, 0.05, d, mat, 0, h, 0);
  const pe = simples(0x2b2622, { metalness: 0.4, roughness: 0.5 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caixa(t, 0.05, h, 0.05, pe, a * (w / 2 - 0.1), h / 2, b * (d / 2 - 0.1));
  t.position.set(x, 0, z); g.add(t); return t;
}

function cadeira(g, x, z, rot) {
  const c = new THREE.Group(); const m = simples(0xd8d2c6, { roughness: 1 });
  caixa(c, 0.48, 0.08, 0.48, m, 0, 0.46, 0); caixa(c, 0.48, 0.42, 0.07, m, 0, 0.7, 0.21);
  const pe = simples(0x5a4030);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caixa(c, 0.04, 0.46, 0.04, pe, a * 0.2, 0.23, b * 0.2);
  c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);
}

function planta(g, x, z, h = 1.4) {
  caixa(g, 0.5, 0.5, 0.5, simples(0xc9c1b4), x, 0.25, z);
  const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), simples(0x4c7a3c));
  f.scale.set(1, h, 1); f.position.set(x, 0.5 + h * 0.5, z); f.castShadow = true; g.add(f);
}

function carro(g, x, z, cor) {
  const c = new THREE.Group(); const m = simples(cor, { roughness: 0.3, metalness: 0.6 });
  caixa(c, 1.8, 0.7, 4.4, m, 0, 0.6, 0);
  caixa(c, 1.6, 0.55, 2.3, new THREE.MeshPhysicalMaterial({ color: 0x1d2328, roughness: 0.1, metalness: 0.5 }), 0, 1.2, 0.2);
  const roda = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 18); roda.rotateZ(Math.PI / 2);
  for (const [a, b] of [[-1, 1.4], [1, 1.4], [-1, -1.4], [1, -1.4]]) { const r = new THREE.Mesh(roda, simples(0x151515)); r.position.set(a * 0.85, 0.34, b); c.add(r); }
  c.position.set(x, 0, z); g.add(c);
}

function anelVisita() {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  const d = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshBasicMaterial({ color: 0x0a2540, transparent: true, opacity: 0.85, depthWrite: false }));
  a.rotation.x = d.rotation.x = -Math.PI / 2;
  g.add(a, d); g.position.y = 0.02;
  const alvo = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ visible: false }));
  alvo.rotation.x = -Math.PI / 2; g.add(alvo);
  return g;
}

export class Interiores {
  constructor(renderer, mundo) {
    this.renderer = renderer;
    this.mundo = mundo;
    this.cubo = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
    this.cubeCam = new THREE.CubeCamera(0.5, 6000, this.cubo);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.ambiente = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 8000);
    this.yaw = 0; this.pitch = 0;
    this.cena = null;
    this.pontos = [];
  }

  // Fotografa a cena externa a partir de um ponto real (vista daquele andar).
  capturarVista(ponto, esconder = []) {
    esconder.forEach((o) => (o.visible = false));
    this.cubeCam.position.copy(ponto);
    this.cubeCam.update(this.renderer, this.mundo.cena);
    esconder.forEach((o) => (o.visible = true));
    return this.cubo.texture;
  }

  novaCena(fundo, sol) {
    if (this.cena) this.cena.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    const c = new THREE.Scene();
    c.background = fundo || null;
    c.environment = this.ambiente; // luz neutra de interior; a vista fica só no fundo
    c.environmentIntensity = 0.55;
    c.add(new THREE.HemisphereLight(0xfff6ea, 0xb8a58c, 1.1));
    if (sol && sol.altitude > 0) {
      const luz = new THREE.DirectionalLight(0xfff0d8, 3.4 * THREE.MathUtils.smoothstep(sol.altitude, 0, 0.15));
      luz.position.copy(sol.dir).multiplyScalar(40); luz.castShadow = true;
      luz.shadow.mapSize.set(2048, 2048);
      Object.assign(luz.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 120 });
      luz.shadow.bias = -0.0005;
      c.add(luz, luz.target);
    }
    this.cena = c; this.pontos = [];
    return c;
  }

  adicionarPonto(g, nome, x, z, olharYaw) {
    const p = anelVisita(); p.position.x = x; p.position.z = z;
    p.userData = { nome, alvo: new THREE.Vector3(x, 1.6, z), yaw: olharYaw };
    g.add(p); this.pontos.push(p);
    return p;
  }

  irPara(i, instantaneo = false) {
    const p = this.pontos[i]; if (!p) return;
    const destino = p.getWorldPosition(new THREE.Vector3()); destino.y = 1.6;
    const yaw = p.userData.yaw + (p.parent?.rotation.y || 0);
    if (instantaneo) { this.camera.position.copy(destino); this.yaw = yaw; this.pitch = 0; return; }
    this.anim = { de: this.camera.position.clone(), para: destino, y0: this.yaw, y1: yaw, t: 0 };
    this.atual = i;
  }

  // Apartamento mobiliado, com a janela voltada para a fachada real da unidade.
  apartamento(u, fundo, normal, sol) {
    const c = this.novaCena(fundo, sol);
    const g = new THREE.Group(); c.add(g);
    g.rotation.y = Math.atan2(-normal.x, -normal.z);
    const W = u.areaApto > 200 ? 12 : u.areaApto > 100 ? 10 : 7, D = u.areaApto > 100 ? 9 : 7;
    sala(g, W, D, PEDIREITO, pbr('piso', { repeat: [W / 2, D / 2], color: 0xf2e6d6 }), pbr('parede', { repeat: [3, 1], color: 0xffffff, normalScale: 0.4 }));
    // Terraço com jardineira e guarda-corpo de vidro.
    const terr = new THREE.Mesh(new THREE.PlaneGeometry(W + 1, 2.8), pbr('concreto', { repeat: [W / 2, 1], color: 0xe6dfd3 }));
    terr.rotation.x = -Math.PI / 2; terr.position.set(0, -0.02, -1.4); terr.receiveShadow = true; g.add(terr);
    caixa(g, W + 1, 0.55, 0.6, pbr('grama', { repeat: [6, 0.3], color: 0x6f8f4a }), 0, 0.27, -2.6);
    caixa(g, W + 1, 1.05, 0.03, new THREE.MeshPhysicalMaterial({ color: 0xd5ecf2, transparent: true, opacity: 0.22, roughness: 0 }), 0, 0.75, -2.25, false);
    // Estar: sofá de frente para a vista, tapete, mesa de centro, poltrona.
    const tapete = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), simples(0xcfc6b6, { roughness: 1 }));
    tapete.rotation.x = -Math.PI / 2; tapete.position.set(-W / 2 + 3, 0.01, 3); tapete.receiveShadow = true; g.add(tapete);
    sofa(g, 2.8, -W / 2 + 3, 4.1, 0);
    mesa(g, 1.1, 0.7, 0.38, -W / 2 + 3, 2.9, pbr('madeira', { color: 0xb07a52 }));
    sofa(g, 0.9, -W / 2 + 1.1, 2.6, Math.PI / 2, 0xbfae95);
    planta(g, -W / 2 + 0.5, 6.5, 1.1);
    // Jantar.
    if (W >= 10) {
      mesa(g, 2.2, 1.0, 0.75, 1.2, 3.4, pbr('madeira', { color: 0xc28b5c }));
      for (const dx of [-0.7, 0, 0.7]) { cadeira(g, 1.2 + dx, 2.7, Math.PI); cadeira(g, 1.2 + dx, 4.1, 0); }
      const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 0.35, 24, 1, true), simples(0xf1ebe1, { side: THREE.DoubleSide }));
      pend.position.set(1.2, 2.2, 3.4); g.add(pend);
      const lp = new THREE.PointLight(0xffd9a8, 4, 6); lp.position.set(1.2, 2.0, 3.4); g.add(lp);
    }
    // Cozinha integrada na parede do fundo.
    const madeira = pbr('madeira', { repeat: [2, 1], color: 0xc69a70 });
    caixa(g, 3.6, 0.9, 0.62, madeira, W / 2 - 2.2, 0.45, D - 0.32);
    caixa(g, 3.6, 0.04, 0.64, pbr('marmore', { color: 0xffffff }), W / 2 - 2.2, 0.92, D - 0.32);
    caixa(g, 3.6, 0.8, 0.36, madeira, W / 2 - 2.2, 2.0, D - 0.2);
    caixa(g, 2.4, 0.9, 0.9, pbr('marmore', { color: 0xffffff }), W / 2 - 2.2, 0.45, D - 2.1);
    // Porta para as suítes.
    caixa(g, 0.9, 2.2, 0.06, madeira, -W / 2 + 1.2, 1.1, D - 0.02);
    // Luz de teto quente (aparece mais à noite).
    const teto = new THREE.PointLight(0xffe2bd, sol && sol.altitude > 0 ? 1.5 : 10, 14); teto.position.set(0, 2.7, D / 2); g.add(teto);

    this.adicionarPonto(g, 'Sala', W >= 10 ? -0.6 : 0.6, 5.6, 0.25);
    this.adicionarPonto(g, 'Terraço', 0, -1.3, 0);
    if (W >= 10) this.adicionarPonto(g, 'Jantar', 2.6, 6.2, 0.5);
    this.adicionarPonto(g, 'Cozinha', W / 2 - 2.2, D - 3.4, Math.PI);
    this.irPara(0, true);
    return c;
  }

  hall(fundo, normal, sol) {
    const c = this.novaCena(fundo, sol);
    const g = new THREE.Group(); c.add(g);
    g.rotation.y = Math.atan2(-normal.x, -normal.z);
    const W = 16, D = 11, H = 4.4;
    sala(g, W, D, H, pbr('marmore', { repeat: [4, 3], color: 0xf3efe8 }), pbr('fachada', { repeat: [4, 1], color: 0xece6dc }));
    const ripa = pbr('madeira', { repeat: [1, 3], color: 0xb98a5e });
    for (let x = -W / 2 + 0.3; x < W / 2; x += 0.24) caixa(g, 0.1, H, 0.1, ripa, x, H / 2, D - 0.1);
    caixa(g, 3.6, 1.1, 0.8, pbr('marmore', { color: 0xffffff }), 3.5, 0.55, D - 2.6);
    caixa(g, 3.8, 0.06, 1.0, ripa, 3.5, 1.13, D - 2.6);
    sofa(g, 2.6, -3.5, 4.5, Math.PI, 0xe5dfd3); sofa(g, 2.6, -3.5, 1.6, 0, 0xe5dfd3);
    mesa(g, 1.4, 0.8, 0.38, -3.5, 3.05, pbr('madeira', { color: 0x7a5236 }));
    planta(g, -7, 1, 1.8); planta(g, 7, 1, 1.8); planta(g, -7, D - 1.2, 1.5);
    for (const x of [-4, 0, 4]) { const l = new THREE.PointLight(0xffdcae, 6, 10); l.position.set(x, H - 0.4, D / 2); g.add(l); }
    // Elevadores no fundo.
    for (const x of [-1.4, 1.4]) caixa(g, 1.5, 2.6, 0.08, simples(0x8b8f93, { metalness: 0.9, roughness: 0.25 }), x - 3, 1.3, D - 0.18);
    this.adicionarPonto(g, 'Entrada', 0, 1.4, Math.PI);
    this.adicionarPonto(g, 'Estar', -3.5, 6.4, 0);
    this.adicionarPonto(g, 'Recepção', 3.5, 6.6, Math.PI);
    this.irPara(0, true);
    return c;
  }

  garagem(sol) {
    const c = this.novaCena(null, null);
    c.background = new THREE.Color(0x15181b);
    const g = new THREE.Group(); c.add(g);
    const W = 34, D = 18, H = 3;
    sala(g, W, D, H, pbr('garagem', { repeat: [8, 4], color: 0xd6d2ca }), simples(0xdcd8d0, { roughness: 0.95 }), false);
    const pilar = pbr('concreto', { repeat: [1, 1], color: 0xc9c4ba });
    const faixa = new THREE.MeshBasicMaterial({ color: 0xf1f1ea });
    for (let i = 0; i < 12; i++) {
      const x = -W / 2 + 1.6 + i * 2.7;
      for (const z of [2.6, D - 2.6]) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 5), faixa); f.rotation.x = -Math.PI / 2; f.position.set(x - 1.35, 0.01, z); g.add(f);
        if ((i * 7 + z) % 3 < 2) carro(g, x, z, [0x2c3e50, 0xe8e8e8, 0x6b7a8a, 0x1b1b1b, 0x8a1f1f][i % 5]);
      }
      if (i % 3 === 0) for (const z of [5.6, D - 5.6]) caixa(g, 0.6, H, 0.6, pilar, x - 1.35, H / 2, z);
    }
    for (let x = -W / 2 + 3; x < W / 2; x += 6) {
      caixa(g, 1.4, 0.05, 0.14, new THREE.MeshBasicMaterial({ color: 0xffffff }), x, H - 0.03, D / 2, false);
      const l = new THREE.PointLight(0xf3f6ff, 8, 12); l.position.set(x, H - 0.3, D / 2); g.add(l);
    }
    c.add(new THREE.AmbientLight(0xffffff, 0.9));
    c.environmentIntensity = 0.8;
    this.adicionarPonto(g, 'Rampa', -W / 2 + 3, D / 2, -Math.PI / 2);
    this.adicionarPonto(g, 'Vagas', 0, D / 2, -Math.PI / 2);
    this.adicionarPonto(g, 'Elevadores', W / 2 - 3, D / 2, Math.PI / 2);
    this.irPara(0, true);
    return c;
  }

  atualizar(dt) {
    if (this.anim) {
      const a = this.anim; a.t = Math.min(1, a.t + dt * 1.2);
      const k = a.t * a.t * (3 - 2 * a.t);
      this.camera.position.lerpVectors(a.de, a.para, k);
      let dy = ((a.y1 - a.y0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.yaw = a.y0 + dy * k;
      if (a.t >= 1) this.anim = null;
    }
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  pontoClicado(ray) {
    const hits = ray.intersectObjects(this.pontos, true);
    if (!hits.length) return -1;
    let o = hits[0].object; while (o && !this.pontos.includes(o)) o = o.parent;
    return this.pontos.indexOf(o);
  }
}
