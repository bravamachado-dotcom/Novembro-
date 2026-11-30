import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { pbr, simples } from './materiais.js';

// Barra Sul, Balneário Camboriú: a torre fica na quadra da Av. Atlântica, com a
// praia e o mar a leste, a cidade densa a oeste e ao norte e os morros da
// Interpraias ao sul. Os prédios vizinhos são volumes ilustrativos, para a
// sombra e a vista ficarem próximas da realidade.
export const PRAIA_X = 46; // início da areia

export function criarMundo(renderer) {
  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0xcfdce6, 1400, 7000);

  // Céu HDRI do Poly Haven: ilumina os materiais e aparece ao fundo.
  const pmrem = new THREE.PMREMGenerator(renderer);
  new RGBELoader().load(import.meta.env.BASE_URL + 'ceu.hdr', (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    cena.background = hdr;
    cena.environment = pmrem.fromEquirectangular(hdr).texture;
  });

  // Sol real com sombras longas da torre sobre a praia e a cidade.
  const sol = new THREE.DirectionalLight(0xfff1dc, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(4096, 4096);
  Object.assign(sol.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 1, far: 2200 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.08;
  sol.target.position.set(0, 60, 0);
  cena.add(sol, sol.target);
  const ceu = new THREE.HemisphereLight(0xcfe3f5, 0x6a6458, 0.5);
  cena.add(ceu);

  // Chão da cidade.
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), pbr('concreto', { repeat: [200, 200], color: 0xb9b3a8 }));
  chao.rotation.x = -Math.PI / 2; chao.position.set(-1500 + PRAIA_X, 0, 0); chao.receiveShadow = true; cena.add(chao);
  const terreno = chao;

  // Av. Atlântica e calçadão.
  const faixa = (x, w, mat, y = 0.04) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3000), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, 0); m.receiveShadow = true; cena.add(m); };
  faixa(30, 14, pbr('concreto', { repeat: [1, 200], color: 0x4f5357 }), 0.06);
  faixa(41, 8, pbr('marmore', { repeat: [1, 300], color: 0xe9e3d8 }), 0.06);
  // Praia Central e o mar.
  faixa(PRAIA_X + 30, 60, pbr('areia', { repeat: [6, 300], color: 0xeadcc0 }), 0.02);
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000),
    new THREE.MeshPhysicalMaterial({ color: 0x1f5a70, roughness: 0.12, metalness: 0.2, envMapIntensity: 0.8, clearcoat: 0.6 }));
  mar.rotation.x = -Math.PI / 2; mar.position.set(PRAIA_X + 60 + 6000, -0.4, 0); cena.add(mar);

  // Morros da Interpraias ao sul e o morro do outro lado do rio (ilustrativos).
  const matMorro = simples(0x3d5638, { roughness: 1 });
  [[300, 1100, 700, 190], [-500, 1300, 900, 240], [900, 1500, 500, 140], [-1700, -200, 600, 160]].forEach(([x, z, r, h]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), matMorro);
    m.scale.set(r, h, r * 0.7); m.position.set(x, -2, z); m.receiveShadow = true; cena.add(m);
  });

  // Prédios vizinhos (volumes ilustrativos). Ao norte ficam as torres mais altas da cidade.
  const obstaculos = [];
  let s = 23; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tons = [0xe8e4dc, 0xd9d4ca, 0xc9cfd4, 0xf1efe9, 0xbfc6cc, 0xd8cbb5];
  const matsP = tons.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.05 }));
  const matAlto = new THREE.MeshPhysicalMaterial({ color: 0x2f4152, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.3 });
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const predio = (x, z, w, d, h, mat) => {
    const m = new THREE.Mesh(geo, mat); m.scale.set(w, h, d); m.position.set(x, 0, z);
    m.castShadow = true; m.receiveShadow = true; cena.add(m);
    if (Math.hypot(x, z) < 700) obstaculos.push(m); // só os próximos entram no teste de sombra
    return m;
  };
  predio(-6, -230, 34, 34, 280, matAlto); predio(-2, -300, 30, 30, 262, matAlto); // torres altas ao norte
  predio(-90, -140, 30, 26, 190, matAlto); predio(-10, 210, 28, 26, 150, matsP[2]);
  for (let i = 0; i < 420; i++) {
    const x = PRAIA_X - 30 - rnd() * 1200, z = -1400 + rnd() * 2400;
    if (Math.abs(z) < 48 && x > -50) continue; // lote da torre
    if (z > 700 && x > -600) continue; // morro ao sul
    const perto = Math.max(0, 1 - Math.hypot(x, z) / 1400);
    const beiraMar = x > -40 ? 1.6 : 1;
    const h = (18 + rnd() * 70 + rnd() * rnd() * 140 * perto) * beiraMar;
    predio(x, z, 16 + rnd() * 18, 16 + rnd() * 18, h, matsP[Math.floor(rnd() * matsP.length)]);
  }

  // Coqueiros e árvores do calçadão.
  const tronco = new THREE.CylinderGeometry(0.2, 0.3, 1, 6); tronco.translate(0, 0.5, 0);
  const copa = new THREE.IcosahedronGeometry(1, 1);
  const pts = [];
  for (let z = -1400; z < 1400; z += 14) pts.push([43 + rnd() * 2, z + rnd() * 6, 7 + rnd() * 3]);
  const it = new THREE.InstancedMesh(tronco, simples(0x7a644a), pts.length);
  const ic = new THREE.InstancedMesh(copa, simples(0x4f7a3a, { roughness: 1 }), pts.length);
  const m4 = new THREE.Matrix4();
  pts.forEach(([x, z, h], i) => {
    m4.makeScale(1, h, 1).setPosition(x, 0, z); it.setMatrixAt(i, m4);
    m4.makeScale(2.4, 1.2, 2.4).setPosition(x, h, z); ic.setMatrixAt(i, m4);
  });
  it.castShadow = ic.castShadow = true; cena.add(it, ic);

  // Barcos ao largo.
  const casco = simples(0xf4f4f2, { roughness: 0.4 });
  for (let i = 0; i < 18; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(10, 1.4, 3.4), casco);
    b.position.set(PRAIA_X + 200 + rnd() * 1400, 0.2, -900 + rnd() * 1800); b.rotation.y = rnd() * 6; cena.add(b);
  }

  function aplicarSol({ dir, altitude }) {
    const dia = THREE.MathUtils.smoothstep(altitude, -0.05, 0.25);
    sol.position.copy(dir).multiplyScalar(1000).add(sol.target.position);
    sol.intensity = 3.2 * THREE.MathUtils.smoothstep(altitude, 0, 0.12);
    sol.color.setHSL(0.09, 0.9, 0.55 + 0.4 * dia);
    ceu.intensity = 0.15 + 0.45 * dia;
    cena.backgroundIntensity = 0.12 + 0.88 * dia;
    cena.environmentIntensity = 0.15 + 0.85 * dia;
    cena.fog.color.setHSL(0.58, 0.25, 0.15 + 0.7 * dia);
  }

  return { cena, sol, aplicarSol, terreno, obstaculos, pmrem };
}
