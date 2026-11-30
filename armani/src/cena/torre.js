import * as THREE from 'three';
import { UNIDADES, FAIXAS, faixaDe, FASE } from '../dados/unidades.js';
import { pbr, simples, vidroUnidade } from './materiais.js';

// Eixos: x = leste (mar), z = sul, y = altura em metros.
// Torre única de 82 pavimentos, com fachada principal voltada para o mar.
export const PE = 3.45;        // piso a piso
export const TERREO = 7.5;     // porte-cochère e hall com pé-direito alto
const LAJE = 0.45;
export const LX = 24;          // profundidade (leste-oeste)
export const LZ = 30;          // largura da fachada do mar (norte-sul)

export const NORMAIS = {
  norte: new THREE.Vector3(0, 0, -1), sul: new THREE.Vector3(0, 0, 1),
  leste: new THREE.Vector3(1, 0, 0), oeste: new THREE.Vector3(-1, 0, 0),
};

export const yAndar = (n) => TERREO + (n - 1) * PE;
export const ALTURA = yAndar(83);

export function construirTorre(cena) {
  const torre = new THREE.Group(); torre.name = 'torre';
  const unidades = {};
  const obstaculos = [];
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

  const matLaje = pbr('fachada', { repeat: [6, 0.2], color: 0x9a8a78 });
  const matMadeira = pbr('ripado', { repeat: [4, 1], color: 0xd9a274, roughness: 0.75, rotation: Math.PI / 2 });
  const matPedra = pbr('pedra', { repeat: [8, 1], color: 0xe9e1d3, normalScale: 0.3 });
  const matVidro = new THREE.MeshPhysicalMaterial({ color: 0x34393d, roughness: 0.06, metalness: 0.3, envMapIntensity: 1.4, clearcoat: 0.8 });
  const matVidroDuplex = new THREE.MeshPhysicalMaterial({ color: 0x5c6469, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.5, clearcoat: 0.8 });
  const matGuarda = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.22, roughness: 0.05 });
  const folhas = [];

  const caixa = (w, h, d, mat, x, y, z, g = torre, sombra = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m;
  };
  const plantas = (y, x0, x1, z0, z1, n) => { for (let i = 0; i < n; i++) folhas.push([x0 + rnd() * (x1 - x0), y, z0 + rnd() * (z1 - z0), 0.5 + rnd() * 0.7]); };

  // Embasamento: térreo envidraçado com porte-cochère e pódio em pedra clara.
  caixa(LX + 30, 0.6, LZ + 26, matPedra, -4, 0.3, 0);
  caixa(LX - 2, TERREO - 0.6, LZ - 4, matVidroDuplex, 0, TERREO / 2, 0);
  caixa(LX + 14, 0.7, LZ + 12, matLaje, 2, TERREO - 0.2, 0); // marquise
  for (const z of [-LZ / 2 - 3, LZ / 2 + 3]) for (const x of [-LX / 2, 0, LX / 2 + 5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, TERREO, 16), matLaje);
    p.position.set(x, TERREO / 2, z); p.castShadow = true; torre.add(p);
  }

  for (let n = 1; n <= 82; n++) {
    const f = faixaDe(n), y = yAndar(n);
    const h = PE - LAJE;
    // Lajes em balanço; nas penthouses os terraços variam de andar para andar.
    const bal = f.tipo === 'pent' ? 1.2 + rnd() * 2.4 : f.tipo === 'base' ? 3 : 1.5;
    const balL = f.tipo === 'pent' ? 0.6 + rnd() * 3 : bal + 0.6; // lado do mar
    if (f.tipo !== 'topo' || n === 78) {
      const lw = LX + bal + balL, ld = LZ + bal * 2;
      obstaculos.push(caixa(lw, LAJE, ld, matLaje, (balL - bal) / 2, y, 0));
      caixa(LZ + bal * 2 - 1, 1.05, 0.04, matGuarda, LX / 2 + balL - 0.4, y + 0.75, 0, torre, false).rotation.y = Math.PI / 2;
    }
    if (f.tipo === 'topo') continue;

    const yb = y + LAJE / 2;
    if (n >= FASE.de && n <= FASE.ate) {
      // Unidades à venda: final 01 ao norte, final 02 ao sul. Volume de vidro clicável.
      for (const final of [1, 2]) {
        const id = `${n}0${final}`;
        const prof = LZ / 2 - 0.15, z = final === 1 ? -LZ / 4 - 0.05 : LZ / 4 + 0.05;
        const m = new THREE.Mesh(new THREE.BoxGeometry(LX, h, prof), vidroUnidade(LX, h));
        m.position.set(0, yb + h / 2, z); m.castShadow = true; m.receiveShadow = true;
        m.userData = { id, larg: LX, alt: h, prof };
        torre.add(m); unidades[id] = m; obstaculos.push(m);
      }
      caixa(LX + 0.2, h, 0.6, matMadeira, 0, yb + h / 2, 0); // divisa entre as duas unidades
    } else {
      const duplex = f.tipo === 'duplex' && (n - f.de) % 2 === 0;
      const mat = f.tipo === 'duplex' || f.tipo === 'beach' ? matVidroDuplex : matVidro;
      const recuo = f.tipo === 'pent' ? rnd() * 1.5 : 0;
      obstaculos.push(caixa(LX - recuo, h, LZ - recuo, mat, -recuo / 2, yb + h / 2, 0));
      if (duplex) plantas(y + 0.6, LX / 2, LX / 2 + 2, -LZ / 2, LZ / 2, 16);
    }
    // Painéis de madeira nas laterais, como na imagem oficial.
    if (n % 3 !== 0 || f.tipo === 'fase') for (const zs of [-1, 1]) caixa(LX * 0.5, h, 0.3, matMadeira, -LX * 0.2, yb + h / 2, zs * (LZ / 2 + 0.1));
    // Jardineiras espalhadas pela fachada.
    const chance = f.tipo === 'beach' ? 1 : f.tipo === 'pent' ? 0.6 : 0.22;
    if (rnd() < chance) plantas(y + 0.5, LX / 2 + 0.4, LX / 2 + 1.6, -LZ / 2 + rnd() * LZ * 0.6, LZ / 2, 3 + Math.floor(rnd() * 6));
  }
  // Coroamento em madeira (78º ao 82º), como no topo da imagem.
  const yTopo = yAndar(78) + LAJE / 2, hTopo = yAndar(83) - yTopo;
  obstaculos.push(caixa(LX + 1, hTopo, LZ + 1, matMadeira, 0, yTopo + hTopo / 2, 0));
  caixa(LX + 3, 0.8, LZ + 3, matLaje, 0, yAndar(83), 0);
  plantas(yAndar(4) + 0.6, LX / 2, LX / 2 + 3, -LZ / 2, LZ / 2, 40);

  // Vegetação em instâncias (leve para celular).
  const inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), simples(0x4e7a36, { roughness: 0.95 }), folhas.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
  folhas.forEach(([x, y, z, k], i) => {
    q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, 0));
    mtx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(k * 1.1, k * 0.8, k));
    inst.setMatrixAt(i, mtx); inst.setColorAt(i, new THREE.Color().setHSL(0.26 + rnd() * 0.06, 0.4, 0.22 + rnd() * 0.12));
  });
  inst.castShadow = true; torre.add(inst);

  cena.add(torre);
  return { torre, unidades, obstaculos };
}

export const fachadaPrincipal = () => 'leste';

export function pontoFachada(mesh, fachada, afastar = 0.6) {
  const n = NORMAIS[fachada];
  const { larg, prof } = mesh.userData;
  const p = mesh.position.clone();
  p.x += n.x * (larg / 2 + afastar);
  p.z += n.z * (prof / 2 + afastar);
  return p;
}

export const alturaPiso = (mesh) => mesh.position.y - mesh.userData.alt / 2;

export { UNIDADES, FAIXAS };
