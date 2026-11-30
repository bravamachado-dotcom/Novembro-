import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { pbr, simples } from './materiais.js';

// Altura do terreno: praia a oeste, terreno plano da Torre I, subida para a
// Torre II e o morro depois da SC-401 (ver corte esquemático).
export function alturaTerreno(x, z) {
  let h = 0;
  if (x < -70) h = -0.4 - (-70 - x) * 0.12;
  else if (x > 8) h = Math.min(5, (x - 8) * 0.22);
  if (x > 104) {
    const k = x - 104;
    h += Math.min(k * 0.2, 150) * (0.75 + 0.25 * Math.sin(z * 0.006 + 1.3)) + Math.sin(z * 0.031 + x * 0.02) * Math.min(k, 60) * 0.06;
  }
  return Math.max(h, -6);
}

export function criarMundo(renderer) {
  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0xcfdce6, 900, 4200);

  // Céu HDRI do Poly Haven: ilumina os materiais e aparece ao fundo.
  const pmrem = new THREE.PMREMGenerator(renderer);
  new RGBELoader().load(import.meta.env.BASE_URL + 'assets/ceu.hdr', (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    cena.background = hdr;
    cena.environment = pmrem.fromEquirectangular(hdr).texture;
  });

  // Sol real: luz direcional com sombras sobre o terreno.
  const sol = new THREE.DirectionalLight(0xfff1dc, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 1, far: 900 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
  sol.target.position.set(10, 0, 0);
  cena.add(sol, sol.target);
  const ceu = new THREE.HemisphereLight(0xcfe3f5, 0x5a6b3c, 0.5);
  cena.add(ceu);

  // Terreno com grama e morro.
  const geo = new THREE.PlaneGeometry(1400, 1400, 220, 220);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, alturaTerreno(pos.getX(i) + 250, pos.getZ(i)));
  geo.translate(250, 0, 0);
  geo.computeVertexNormals();
  const terreno = new THREE.Mesh(geo, pbr('grama', { repeat: [140, 140], color: 0x8fae6a }));
  terreno.receiveShadow = true;
  cena.add(terreno);

  // Faixa de areia da Praia de Santo Antônio de Lisboa.
  const areia = new THREE.Mesh(new THREE.PlaneGeometry(16, 1400), pbr('areia', { repeat: [2, 120], color: 0xe8dcc3 }));
  areia.rotation.x = -Math.PI / 2;
  areia.position.set(-78, -0.85, 0);
  areia.receiveShadow = true;
  cena.add(areia);

  // Mar da baía Norte.
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000),
    new THREE.MeshPhysicalMaterial({ color: 0x1d4458, roughness: 0.12, metalness: 0.2, envMapIntensity: 0.8, clearcoat: 0.6 }));
  mar.rotation.x = -Math.PI / 2; mar.position.set(-4590, -1.2, 0);
  cena.add(mar);

  // Continente e ilhas no horizonte, do outro lado da baía.
  const matIlha = simples(0x5f7d63, { roughness: 1 });
  [[-2600, -600, 900, 90], [-3400, 900, 1600, 140], [-1500, 1300, 300, 45], [-1900, -1500, 500, 60], [-3800, -1800, 1400, 120]].forEach(([x, z, r, h]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matIlha);
    m.scale.set(r, h, r * 0.6); m.position.set(x, -1.5, z); cena.add(m);
  });

  // Ruas: Estrada Caminho dos Açores (oeste) e SC-401 (leste).
  const asfalto = pbr('concreto', { repeat: [1, 80], color: 0x55585c });
  const rua = (x, w, y) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, 1400), asfalto); r.rotation.x = -Math.PI / 2; r.position.set(x, y, 0); r.receiveShadow = true; cena.add(r); };
  rua(-64, 8, 0.05); rua(100, 22, alturaTerreno(100, 0) + 0.05);
  // Piso do terreno entre as torres.
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(140, 46), pbr('concreto', { repeat: [14, 5], color: 0xe2dccf }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(6, 0.04, 0); piso.receiveShadow = true; cena.add(piso);

  // Árvores da mata atlântica em instâncias.
  const tronco = new THREE.CylinderGeometry(0.25, 0.4, 1, 6); tronco.translate(0, 0.5, 0);
  const copa = new THREE.IcosahedronGeometry(1, 1);
  const pontos = [];
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    const x = 112 + rnd() * 560, z = -680 + rnd() * 1360;
    pontos.push([x, z, 6 + rnd() * 7]);
  }
  for (let i = 0; i < 260; i++) {
    const x = -60 + rnd() * 160, z = (rnd() < 0.5 ? -1 : 1) * (26 + rnd() * 200);
    if (Math.abs(x - 100) < 14 || Math.abs(x + 64) < 6) continue;
    pontos.push([x, z, 4 + rnd() * 5]);
  }
  for (let i = 0; i < 40; i++) pontos.push([-58 + rnd() * 10, -300 + rnd() * 600, 5 + rnd() * 4]);
  const it = new THREE.InstancedMesh(tronco, simples(0x5a4632), pontos.length);
  const ic = new THREE.InstancedMesh(copa, simples(0x47683a, { roughness: 1 }), pontos.length);
  const m4 = new THREE.Matrix4(), cor = new THREE.Color();
  pontos.forEach(([x, z, h], i) => {
    const y = alturaTerreno(x, z);
    m4.makeScale(1, h * 0.5, 1).setPosition(x, y, z); it.setMatrixAt(i, m4);
    m4.makeScale(h * 0.55, h * 0.45, h * 0.55).setPosition(x, y + h * 0.75, z); ic.setMatrixAt(i, m4);
    ic.setColorAt(i, cor.setHSL(0.22 + rnd() * 0.08, 0.3 + rnd() * 0.25, 0.2 + rnd() * 0.12));
  });
  ic.castShadow = it.castShadow = true;
  cena.add(it, ic);

  // Veleiros ancorados na baía.
  const casco = simples(0xf4f4f2, { roughness: 0.4 });
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Group();
    const c = new THREE.Mesh(new THREE.BoxGeometry(7, 1, 2.4), casco); c.position.y = -0.7;
    const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 10), casco); mastro.position.y = 4;
    b.add(c, mastro);
    b.position.set(-150 - rnd() * 700, 0, -400 + rnd() * 800); b.rotation.y = rnd() * 6;
    cena.add(b);
  }

  // Ajusta luz e céu conforme o sol (noite escurece tudo).
  function aplicarSol({ dir, altitude }) {
    const dia = THREE.MathUtils.smoothstep(altitude, -0.05, 0.25);
    sol.position.copy(dir).multiplyScalar(400).add(sol.target.position);
    sol.intensity = 3.2 * THREE.MathUtils.smoothstep(altitude, 0, 0.12);
    sol.color.setHSL(0.09, 0.9, 0.55 + 0.4 * dia);
    ceu.intensity = 0.15 + 0.45 * dia;
    cena.backgroundIntensity = 0.12 + 0.88 * dia;
    cena.environmentIntensity = 0.15 + 0.85 * dia;
    cena.fog.color.setHSL(0.58, 0.25, 0.15 + 0.7 * dia);
  }

  return { cena, sol, aplicarSol, terreno, pmrem };
}
